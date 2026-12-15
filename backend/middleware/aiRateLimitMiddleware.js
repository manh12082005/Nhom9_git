const { getAiLimits } = require("../services/aiUsageService");
const { sendError } = require("../utils/apiResponse");

const recentRequests = new Map();
const SESSION_WINDOW_MS = 10 * 1000;

const aiRateLimitMiddleware = (req, res, next) => {
    const key = req.aiGuestSessionHash;
    if (!key) {
        return sendError(res, 401, "Phiên trò chuyện không hợp lệ. Vui lòng tải lại trang.", "UNAUTHENTICATED");
    }

    const now = Date.now();
    const previous = recentRequests.get(key);
    if (previous && now - previous < SESSION_WINDOW_MS) {
        return sendError(res, 429, "Bạn vừa gửi tin nhắn. Vui lòng đợi 10 giây rồi thử lại.", "RATE_LIMITED");
    }

    recentRequests.set(key, now);
    if (recentRequests.size > 5000) {
        for (const [sessionKey, time] of recentRequests) {
            if (now - time >= SESSION_WINDOW_MS) recentRequests.delete(sessionKey);
            if (recentRequests.size <= 4000) break;
        }
    }

    res.set("Retry-After", String(Math.ceil(SESSION_WINDOW_MS / 1000)));
    res.locals.aiLimits = getAiLimits();
    return next();
};

module.exports = { aiRateLimitMiddleware };
