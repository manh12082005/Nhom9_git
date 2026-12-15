const { sendSuccess, sendError } = require("../utils/apiResponse");
const aiChatService = require("../services/aiChatService");
const { LlmProviderError } = require("../services/providers/geminiFreeProvider");

const handleError = (res, error) => {
    if (error instanceof aiChatService.AiChatError) {
        return sendError(res, error.statusCode, error.message, error.code);
    }
    if (error instanceof LlmProviderError) {
        if (error.code === "FREE_QUOTA_EXHAUSTED") res.set("Retry-After", "3600");
        // Provider response body and prompt are deliberately never logged.
        console.error("AI provider request failed:", error.code);
        return sendError(res, error.statusCode, error.message, error.code);
    }

    const safeErrorCode =
        typeof error?.code === "number" || /^[A-Z0-9_]+$/.test(String(error?.code || ""))
            ? error.code
            : "-";
    const cause = error?.cause || error?.originalError;
    const safeCauseCode =
        typeof cause?.code === "number" || /^[A-Z0-9_]+$/.test(String(cause?.code || ""))
            ? cause.code
            : "-";
    console.error(
        "AI chat request failed:",
        error?.name || "UnknownError",
        error?.aiStage || "request",
        safeErrorCode,
        cause?.name || "-",
        safeCauseCode
    );
    return sendError(res, 500, "Trợ lý AI gặp sự cố. Vui lòng thử lại sau hoặc liên hệ shop.", "INTERNAL_ERROR");
};

const createConversation = async (req, res) => {
    try {
        const conversation = await aiChatService.createConversation(req.aiGuestSessionHash);
        return sendSuccess(res, 201, { conversation });
    } catch (error) {
        return handleError(res, error);
    }
};

const listConversations = async (req, res) => {
    try {
        const data = await aiChatService.listConversations(req.aiGuestSessionHash, req.query);
        return sendSuccess(res, 200, data);
    } catch (error) {
        return handleError(res, error);
    }
};

const listMessages = async (req, res) => {
    try {
        const data = await aiChatService.listMessages(
            req.params.conversationId,
            req.aiGuestSessionHash,
            req.query
        );
        return sendSuccess(res, 200, data);
    } catch (error) {
        return handleError(res, error);
    }
};

const sendMessage = async (req, res) => {
    try {
        const data = await aiChatService.sendMessage({
            conversationId: req.params.conversationId,
            guestSessionHash: req.aiGuestSessionHash,
            body: req.body
        });
        return sendSuccess(res, 200, data);
    } catch (error) {
        return handleError(res, error);
    }
};

module.exports = { createConversation, listConversations, listMessages, sendMessage };
