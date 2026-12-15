const test = require("node:test");
const assert = require("node:assert/strict");
const { containsPersonalInformation } = require("../utils/aiPrivacy");
const { validateMessage, AiChatError } = require("../services/aiChatService");
const aiChatService = require("../services/aiChatService");
const { truncateContext } = aiChatService;
const Conversation = require("../models/Conversation");
const ChatMessage = require("../models/ChatMessage");
const AiUsageCounter = require("../models/AiUsageCounter");
const { setLlmProviderForTests } = require("../services/llmProvider");
const { getAiLimits, reserveAiBudget } = require("../services/aiUsageService");
const { aiRateLimitMiddleware } = require("../middleware/aiRateLimitMiddleware");
const {
    GeminiFreeProvider,
    LlmProviderError,
    MODEL_ID
} = require("../services/providers/geminiFreeProvider");

test("AI safety check rejects common personal data and allows flower questions", () => {
    assert.equal(containsPersonalInformation("Hoa hồng màu hồng giá bao nhiêu?"), false);
    assert.equal(containsPersonalInformation("Gọi tôi theo số 0901234567"), true);
    assert.equal(containsPersonalInformation("email hoa@example.com"), true);
    assert.equal(containsPersonalInformation("Số thẻ 4111 1111 1111 1111"), true);
});

test("message validation rejects PII before the provider can be called", () => {
    assert.throws(
        () => validateMessage({ content: "Địa chỉ: 12 đường Hoa", clientMessageId: "message-123" }),
        (error) => error instanceof AiChatError && error.code === "PII_NOT_ALLOWED"
    );
    assert.equal(
        validateMessage({ content: "Tôi cần bó hoa sinh nhật", clientMessageId: "message-123" }).content,
        "Tôi cần bó hoa sinh nhật"
    );
});

test("prompt context is bounded and omits prior messages containing detected PII", () => {
    const context = truncateContext([
        { role: "USER", content: "Gửi hoa tới 0901234567" },
        { role: "ASSISTANT", content: "Mình có thể gợi ý hoa hồng." },
        { role: "USER", content: "Tôi muốn bó hoa nhỏ." }
    ], 40);
    assert.equal(context.length, 2);
    assert.equal(context.some((message) => message.content.includes("0901234567")), false);
    assert.ok(context.reduce((sum, message) => sum + message.content.length, 0) <= 40);
});

test("a guest cannot read another session's conversation", async (t) => {
    const originalFindOne = Conversation.findOne;
    const originalMessageFind = ChatMessage.find;
    Conversation.findOne = async () => null;
    ChatMessage.find = () => assert.fail("foreign transcript must not be queried");
    t.after(() => {
        Conversation.findOne = originalFindOne;
        ChatMessage.find = originalMessageFind;
    });

    await assert.rejects(
        aiChatService.listMessages("507f1f77bcf86cd799439011", "other-guest-hash", {}),
        (error) => error.code === "NOT_FOUND" && error.statusCode === 404
    );
});

test("a retry with the same client message id replays the saved reply without another provider call", async (t) => {
    const originalConversationFindOne = Conversation.findOne;
    const originalMessageFindOne = ChatMessage.findOne;
    const conversation = {
        _id: "507f1f77bcf86cd799439011",
        guestSessionHash: "guest-hash",
        status: "ACTIVE",
        expiresAt: new Date(Date.now() + 60_000)
    };
    const userMessage = { _id: "user-message", role: "USER", content: "Hoa sinh nhật" };
    const assistantMessage = { _id: "assistant-message", role: "ASSISTANT", content: "Mình gợi ý hoa nhé." };
    Conversation.findOne = async () => conversation;
    ChatMessage.findOne = (filter) => ({
        lean: async () => filter.clientMessageId ? userMessage : assistantMessage
    });
    setLlmProviderForTests({ generate: async () => assert.fail("retry must not call Gemini") });
    t.after(() => {
        Conversation.findOne = originalConversationFindOne;
        ChatMessage.findOne = originalMessageFindOne;
        setLlmProviderForTests(null);
    });

    const result = await aiChatService.sendMessage({
        conversationId: conversation._id,
        guestSessionHash: "guest-hash",
        body: { content: "Hoa sinh nhật", clientMessageId: "message-retry-1" }
    });
    assert.equal(result.replayed, true);
    assert.equal(result.assistantMessage.content, assistantMessage.content);
});

test("AI rate limits one generation per guest per minute and caps cannot be raised in env", (t) => {
    const keyName = "AI_CHAT_MAX_REQUESTS_PER_DAY";
    const originalValue = process.env[keyName];
    process.env[keyName] = "999999";
    t.after(() => {
        if (originalValue === undefined) delete process.env[keyName];
        else process.env[keyName] = originalValue;
    });
    assert.equal(getAiLimits().requestsPerDay, 20);

    const request = { aiGuestSessionHash: `test-${Date.now()}-${Math.random()}` };
    const response = {
        locals: {},
        headers: {},
        set(name, value) { this.headers[name] = value; },
        status(code) { this.statusCode = code; return this; },
        json(body) { this.body = body; return this; }
    };
    let passed = 0;
    aiRateLimitMiddleware(request, response, () => { passed += 1; });
    assert.equal(passed, 1);
    assert.equal(response.headers["Retry-After"], "60");
    aiRateLimitMiddleware(request, response, () => { passed += 1; });
    assert.equal(passed, 1);
    assert.equal(response.statusCode, 429);
    assert.equal(response.body.error.code, "RATE_LIMITED");
});

test("quota bucket upserts increment counters without conflicting defaults", async (t) => {
    const originalFindOneAndUpdate = AiUsageCounter.findOneAndUpdate;
    const updates = [];
    AiUsageCounter.findOneAndUpdate = (_filter, update, options) => {
        updates.push({ update, options });
        return { lean: async () => ({ bucketKey: "test" }) };
    };
    t.after(() => {
        AiUsageCounter.findOneAndUpdate = originalFindOneAndUpdate;
    });

    const result = await reserveAiBudget(200);
    assert.equal(result.allowed, true);
    assert.equal(updates.length, 2);
    for (const { update, options } of updates) {
        assert.equal(options.upsert, true);
        assert.equal(options.setDefaultsOnInsert, false);
        assert.deepEqual(Object.keys(update.$inc).sort(), ["estimatedTokens", "requests"]);
        assert.deepEqual(Object.keys(update.$setOnInsert).sort(), ["bucketKey", "expiresAt"]);
    }
});

test("Gemini provider pins the Free Tier model and never calls without a backend key", async (t) => {
    const originalKey = process.env.GEMINI_API_KEY;
    const originalFetch = global.fetch;
    t.after(() => {
        if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
        else process.env.GEMINI_API_KEY = originalKey;
        global.fetch = originalFetch;
    });

    delete process.env.GEMINI_API_KEY;
    global.fetch = async () => assert.fail("fetch must not be called without a key");
    const provider = new GeminiFreeProvider();
    await assert.rejects(
        provider.generate({ systemInstruction: "safe", messages: [], maxOutputTokens: 64 }),
        (error) => error instanceof LlmProviderError && error.code === "AI_UNAVAILABLE"
    );
    assert.equal(MODEL_ID, "gemini-3.5-flash-lite");
});

test("Gemini provider sends function declarations through the fixed Developer API endpoint", async (t) => {
    const originalKey = process.env.GEMINI_API_KEY;
    const originalFetch = global.fetch;
    t.after(() => {
        if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
        else process.env.GEMINI_API_KEY = originalKey;
        global.fetch = originalFetch;
    });

    process.env.GEMINI_API_KEY = "test-only-key";
    let request;
    global.fetch = async (url, options) => {
        request = { url, options, body: JSON.parse(options.body) };
        return {
            ok: true,
            json: async () => ({
                candidates: [{ content: { parts: [{ text: "Xin chào" }] } }],
                usageMetadata: { promptTokenCount: 5, candidatesTokenCount: 2, totalTokenCount: 7 }
            })
        };
    };

    const result = await new GeminiFreeProvider().generate({
        systemInstruction: "safe",
        messages: [{ role: "USER", content: "Gợi ý hoa" }],
        tools: [{ name: "lookup_catalog", parameters: { type: "OBJECT" } }],
        maxOutputTokens: 64
    });
    assert.match(request.url, /\/v1beta\/models\/gemini-3\.5-flash-lite:generateContent$/);
    assert.equal(request.options.headers["x-goog-api-key"], "test-only-key");
    assert.equal(request.body.tools[0].functionDeclarations[0].name, "lookup_catalog");
    assert.equal(result.text, "Xin chào");
    assert.equal(result.usage.totalTokens, 7);
});

test("Gemini quota and Free Tier errors are mapped without exposing provider details", async (t) => {
    const originalKey = process.env.GEMINI_API_KEY;
    const originalFetch = global.fetch;
    t.after(() => {
        if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
        else process.env.GEMINI_API_KEY = originalKey;
        global.fetch = originalFetch;
    });
    process.env.GEMINI_API_KEY = "test-only-key";

    for (const [status, expectedCode] of [[429, "FREE_QUOTA_EXHAUSTED"], [403, "FREE_TIER_UNAVAILABLE"]]) {
        global.fetch = async () => ({ ok: false, status, text: async () => "private provider details" });
        await assert.rejects(
            new GeminiFreeProvider().generate({ systemInstruction: "safe", messages: [], maxOutputTokens: 32 }),
            (error) => error.code === expectedCode && !error.message.includes("private provider details")
        );
    }
});

test("Gemini provider converts request timeout into a safe timeout error", async (t) => {
    const originalKey = process.env.GEMINI_API_KEY;
    const originalFetch = global.fetch;
    t.after(() => {
        if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
        else process.env.GEMINI_API_KEY = originalKey;
        global.fetch = originalFetch;
    });
    process.env.GEMINI_API_KEY = "test-only-key";
    global.fetch = async () => { throw new DOMException("secret detail", "TimeoutError"); };
    await assert.rejects(
        new GeminiFreeProvider().generate({ systemInstruction: "safe", messages: [], maxOutputTokens: 32 }),
        (error) => error.code === "AI_TIMEOUT" && !error.message.includes("secret detail")
    );
});
