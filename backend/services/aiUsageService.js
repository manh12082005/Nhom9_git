const AiUsageCounter = require("../models/AiUsageCounter");

const HARD_LIMITS = Object.freeze({
    requestsPerDay: 20,
    requestsPerMinute: 4,
    estimatedTokensPerMinute: 12000,
    outputTokens: 384,
    messageCharacters: 1500,
    contextCharacters: 8000,
    sessionRequestsPerMinute: 4
});

const readLowerLimit = (envName, hardMaximum) => {
    const configured = Number.parseInt(process.env[envName], 10);
    if (!Number.isSafeInteger(configured) || configured < 1) return hardMaximum;
    return Math.min(configured, hardMaximum);
};

const getAiLimits = () => ({
    ...HARD_LIMITS,
    requestsPerDay: readLowerLimit("AI_CHAT_MAX_REQUESTS_PER_DAY", HARD_LIMITS.requestsPerDay),
    requestsPerMinute: readLowerLimit("AI_CHAT_MAX_REQUESTS_PER_MINUTE", HARD_LIMITS.requestsPerMinute),
    estimatedTokensPerMinute: readLowerLimit(
        "AI_CHAT_MAX_TOKENS_PER_MINUTE",
        HARD_LIMITS.estimatedTokensPerMinute
    ),
    outputTokens: readLowerLimit("AI_CHAT_MAX_OUTPUT_TOKENS", HARD_LIMITS.outputTokens)
});

const pad = (value) => String(value).padStart(2, "0");

const getTimeBuckets = (now = new Date()) => {
    const day = `${now.getUTCFullYear()}-${pad(now.getUTCMonth() + 1)}-${pad(now.getUTCDate())}`;
    const minute = `${day}T${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}`;
    return {
        dayKey: `day:${day}`,
        minuteKey: `minute:${minute}`,
        nextDay: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)),
        nextMinute: new Date(Date.UTC(
            now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(),
            now.getUTCHours(), now.getUTCMinutes() + 1
        ))
    };
};

const reserveBucket = async ({ bucketKey, requestsLimit, tokensLimit, estimatedTokens, expiresAt }) => {
    try {
        const counter = await AiUsageCounter.findOneAndUpdate(
            {
                bucketKey,
                requests: { $lt: requestsLimit },
                estimatedTokens: { $lte: tokensLimit - estimatedTokens }
            },
            {
                $inc: { requests: 1, estimatedTokens },
                $setOnInsert: { bucketKey, expiresAt }
            },
            // The request/token fields are incremented below. Applying schema
            // defaults on insert would also $setOnInsert those same paths,
            // which conflicts with MongoDB's $inc during an upsert.
            { returnDocument: "after", upsert: true, setDefaultsOnInsert: false }
        ).lean();
        return counter ? "ok" : "limit";
    } catch (error) {
        // A limit-filtered upsert can collide with the unique bucket key when
        // another request fills the bucket at the same time. Fail closed.
        if (error?.code === 11000) return "limit";
        throw error;
    }
};

const releaseBucket = (bucketKey, estimatedTokens) => AiUsageCounter.updateOne(
    { bucketKey, requests: { $gt: 0 }, estimatedTokens: { $gte: estimatedTokens } },
    { $inc: { requests: -1, estimatedTokens: -estimatedTokens } }
);

const reserveAiBudget = async (estimatedTokens) => {
    const limits = getAiLimits();
    const buckets = getTimeBuckets();
    const daily = await reserveBucket({
        bucketKey: buckets.dayKey,
        requestsLimit: limits.requestsPerDay,
        tokensLimit: Number.MAX_SAFE_INTEGER,
        estimatedTokens,
        expiresAt: new Date(buckets.nextDay.getTime() + 7 * 24 * 60 * 60 * 1000)
    });
    if (daily !== "ok") return { allowed: false, reason: "daily" };

    const minute = await reserveBucket({
        bucketKey: buckets.minuteKey,
        requestsLimit: limits.requestsPerMinute,
        tokensLimit: limits.estimatedTokensPerMinute,
        estimatedTokens,
        expiresAt: new Date(buckets.nextMinute.getTime() + 60 * 60 * 1000)
    });
    if (minute !== "ok") {
        await releaseBucket(buckets.dayKey, estimatedTokens);
        return { allowed: false, reason: "minute" };
    }

    return { allowed: true, limits };
};

module.exports = {
    HARD_LIMITS,
    getAiLimits,
    getTimeBuckets,
    reserveAiBudget
};
