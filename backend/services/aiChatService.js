const mongoose = require("mongoose");
const { randomUUID } = require("node:crypto");
const Conversation = require("../models/Conversation");
const ChatMessage = require("../models/ChatMessage");
const { containsPersonalInformation } = require("../utils/aiPrivacy");
const { getAiLimits, reserveAiBudget } = require("./aiUsageService");
const { getLlmProvider } = require("./llmProvider");
const { LlmProviderError } = require("./providers/geminiFreeProvider");
const {
    formatCatalogContext,
    getAiProductRecommendations,
    parseCatalogRequest
} = require("./aiCatalogService");

const IDLE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_CONTEXT_MESSAGES = 10;
const SYSTEM_INSTRUCTION = [
    "Bạn là Bloomify AI, trợ lý trò chuyện thân thiện của cửa hàng hoa Bloomify.",
    "Trả lời bằng tiếng Việt, ngắn gọn, lịch sự và hữu ích.",
    "Khi tin nhắn có yêu cầu tìm/gợi ý sản phẩm theo dịp hoặc ngân sách, hãy sử dụng kết quả catalog được đính kèm trong chỉ dẫn hệ thống của lượt hiện tại.",
    "Chỉ nêu tên, giá và danh mục có trong kết quả catalog; không tự bịa sản phẩm, giá, tồn kho hoặc chính sách. Danh sách catalog chỉ xác nhận sản phẩm đang được niêm yết, không xác nhận số lượng tồn kho thực tế.",
    "Nếu chỉ dẫn hệ thống báo không có sản phẩm khớp, hãy nói rõ chưa tìm thấy mẫu phù hợp và hỏi khách có muốn đổi dịp hoặc ngân sách. Nếu catalog không truy cập được, hãy nói chưa tra cứu được lúc này; không khẳng định là không có mẫu.",
    "Không khẳng định đã đặt hàng, tạo yêu cầu hoặc gửi tin cho shop.",
    "Không yêu cầu khách gửi tên, email, số điện thoại, địa chỉ, thông tin thanh toán, mật khẩu hoặc mã xác thực.",
    "Với yêu cầu đặt hoa riêng, hướng dẫn khách dùng chức năng đặt hoa theo yêu cầu trên website."
].join("\n");

class AiChatError extends Error {
    constructor(statusCode, code, message) {
        super(message);
        this.name = "AiChatError";
        this.statusCode = statusCode;
        this.code = code;
    }
}

const validationError = (message) => new AiChatError(400, "VALIDATION_ERROR", message);
const notFoundError = () => new AiChatError(404, "NOT_FOUND", "Không tìm thấy hội thoại.");
const quotaError = () => new AiChatError(
    429,
    "FREE_QUOTA_EXHAUSTED",
    "Bloomify AI đã dùng hết hạn mức miễn phí hiện tại. Bạn có thể liên hệ shop để được hỗ trợ."
);

const serializeConversation = (conversation) => ({
    id: String(conversation._id),
    status: conversation.status,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
    lastMessageAt: conversation.lastMessageAt
});

const serializeMessage = (message) => ({
    id: String(message._id),
    role: message.role,
    content: message.content,
    recommendationProductIds: (message.recommendationProductIds || []).map(String),
    createdAt: message.createdAt
});

const getPagination = (query) => {
    const pageValue = query.page === undefined ? "1" : String(query.page);
    const limitValue = query.limit === undefined ? "20" : String(query.limit);
    if (!/^[1-9]\d*$/.test(pageValue) || !/^[1-9]\d*$/.test(limitValue)) {
        throw validationError("Số trang hoặc kích thước trang không hợp lệ.");
    }
    const page = Math.min(Number(pageValue), 100000);
    const limit = Math.min(Number(limitValue), 50);
    return { page, limit, skip: (page - 1) * limit };
};

const createConversation = async (guestSessionHash) => {
    const now = new Date();
    const conversation = await Conversation.create({
        guestSessionHash,
        status: "ACTIVE",
        lastMessageAt: now,
        expiresAt: new Date(now.getTime() + IDLE_TTL_MS)
    });
    return serializeConversation(conversation);
};

const listConversations = async (guestSessionHash, query) => {
    const { page, limit, skip } = getPagination(query);
    const filter = { guestSessionHash, status: "ACTIVE", expiresAt: { $gt: new Date() } };
    const [conversations, total] = await Promise.all([
        Conversation.find(filter).sort({ lastMessageAt: -1, _id: -1 }).skip(skip).limit(limit).lean(),
        Conversation.countDocuments(filter)
    ]);
    return {
        conversations: conversations.map(serializeConversation),
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
    };
};

const getOwnedConversation = (conversationId, guestSessionHash) => {
    if (!mongoose.isValidObjectId(conversationId)) return Promise.resolve(null);
    return Conversation.findOne({
        _id: conversationId,
        guestSessionHash,
        status: "ACTIVE",
        expiresAt: { $gt: new Date() }
    });
};

const listMessages = async (conversationId, guestSessionHash, query) => {
    const conversation = await getOwnedConversation(conversationId, guestSessionHash);
    if (!conversation) throw notFoundError();
    const { page, limit, skip } = getPagination(query);
    const filter = { conversation: conversation._id, expiresAt: { $gt: new Date() } };
    const [messages, total] = await Promise.all([
        ChatMessage.find(filter).sort({ sequence: 1 }).skip(skip).limit(limit).lean(),
        ChatMessage.countDocuments(filter)
    ]);
    return {
        messages: messages.map(serializeMessage),
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
    };
};

const validateMessage = (body) => {
    const content = typeof body?.content === "string" ? body.content.trim() : "";
    const clientMessageId = typeof body?.clientMessageId === "string"
        ? body.clientMessageId.trim()
        : "";
    const limits = getAiLimits();
    if (!content) throw validationError("Hãy nhập nội dung trước khi gửi.");
    if (content.length > limits.messageCharacters) {
        throw validationError(`Tin nhắn tối đa ${limits.messageCharacters} ký tự.`);
    }
    if (!/^[A-Za-z0-9:_-]{8,80}$/.test(clientMessageId)) {
        throw validationError("Mã tin nhắn không hợp lệ. Vui lòng thử gửi lại.");
    }
    if (containsPersonalInformation(content)) {
        throw new AiChatError(
            400,
            "PII_NOT_ALLOWED",
            "Để bảo vệ thông tin của bạn, Bloomify AI không nhận tên, email, số điện thoại, địa chỉ hoặc thông tin thanh toán. Vui lòng bỏ các thông tin đó rồi gửi lại."
        );
    }
    return { content, clientMessageId, limits };
};

const truncateContext = (messages, maxCharacters) => {
    const selected = [];
    let totalCharacters = 0;
    for (const message of [...messages].reverse()) {
        if (selected.length >= MAX_CONTEXT_MESSAGES) break;
        if (containsPersonalInformation(message.content)) continue;
        const remaining = maxCharacters - totalCharacters;
        if (remaining <= 0) break;
        const content = message.content.length > remaining
            ? message.content.slice(-remaining)
            : message.content;
        selected.unshift({ role: message.role, content });
        totalCharacters += content.length;
    }
    return selected;
};

const sendMessage = async ({ conversationId, guestSessionHash, body }) => {
    let diagnosticStage = "validate_message";
    const { content, clientMessageId, limits } = validateMessage(body);
    diagnosticStage = "load_conversation";
    const existingConversation = await getOwnedConversation(conversationId, guestSessionHash)
        .catch((error) => {
            error.aiStage = diagnosticStage;
            throw error;
        });
    if (!existingConversation) throw notFoundError();

    diagnosticStage = "lookup_idempotency";
    const previousUserMessage = await ChatMessage.findOne({
        conversation: existingConversation._id,
        clientMessageId
    }).lean().catch((error) => {
        error.aiStage = diagnosticStage;
        throw error;
    });
    if (previousUserMessage) {
        const existingReply = await ChatMessage.findOne({
            conversation: existingConversation._id,
            replyTo: previousUserMessage._id,
            role: "ASSISTANT"
        }).lean();
        if (existingReply) {
            return {
                userMessage: serializeMessage(previousUserMessage),
                assistantMessage: serializeMessage(existingReply),
                conversation: serializeConversation(existingConversation),
                replayed: true
            };
        }
        throw new AiChatError(409, "MESSAGE_ALREADY_PROCESSED", "Tin nhắn này đang được xử lý. Vui lòng đợi rồi tải lại hội thoại.");
    }

    const lockToken = randomUUID();
    const now = new Date();
    diagnosticStage = "acquire_conversation_lock";
    const lockedConversation = await Conversation.findOneAndUpdate(
        {
            _id: existingConversation._id,
            guestSessionHash,
            status: "ACTIVE",
            $or: [
                { generationLockUntil: null },
                { generationLockUntil: { $exists: false } },
                { generationLockUntil: { $lte: now } }
            ]
        },
        {
            $set: {
                generationLockToken: lockToken,
                generationLockUntil: new Date(now.getTime() + 30000)
            }
        },
        { returnDocument: "after" }
    ).select("+generationLockToken +guestSessionHash").catch((error) => {
        error.aiStage = diagnosticStage;
        throw error;
    });

    if (!lockedConversation) {
        const stillOwned = await getOwnedConversation(conversationId, guestSessionHash);
        if (!stillOwned) throw notFoundError();
        throw new AiChatError(409, "CONVERSATION_BUSY", "Đang trả lời tin nhắn trước đó. Vui lòng đợi một chút.");
    }

    diagnosticStage = "load_context";
    try {
        const previousMessages = await ChatMessage.find({
            conversation: lockedConversation._id,
            expiresAt: { $gt: new Date() }
        }).sort({ sequence: -1 }).limit(MAX_CONTEXT_MESSAGES).lean();
        const context = truncateContext(previousMessages, limits.contextCharacters - content.length);
        const providerMessages = [...context, { role: "USER", content }];
        let systemInstruction = SYSTEM_INSTRUCTION;
        let recommendationProductIds = [];
        const catalogRequest = parseCatalogRequest(content);
        if (catalogRequest) {
            diagnosticStage = "catalog_lookup";
            try {
                const products = await getAiProductRecommendations(catalogRequest);
                recommendationProductIds = products.map((product) => product.id);
                systemInstruction = `${SYSTEM_INSTRUCTION}\n\n${formatCatalogContext({ request: catalogRequest, products })}`;
            } catch (_error) {
                systemInstruction = `${SYSTEM_INSTRUCTION}\n\nKhông truy cập được catalog ở lượt này. Nói rõ chưa thể kiểm tra sản phẩm và giá hiện tại; không tự đưa ra mẫu hoặc mức giá.`;
                console.error("AI product catalog lookup failed");
            }
        }
        // UTF-8 byte count is a conservative token upper bound for the text
        // payload; character count materially underestimates Vietnamese input.
        const estimatedTokens = Buffer.byteLength(
            `${systemInstruction}${providerMessages.map((item) => item.content).join("")}`,
            "utf8"
        ) + limits.outputTokens;

        diagnosticStage = "reserve_quota";
        const budget = await reserveAiBudget(estimatedTokens);
        if (!budget.allowed) throw quotaError();

        diagnosticStage = "provider_request";
        const providerResult = await getLlmProvider().generate({
            systemInstruction,
            messages: providerMessages,
            maxOutputTokens: limits.outputTokens,
            timeoutMs: 15000
        });
        if (providerResult.functionCalls.length > 0 || !providerResult.text) {
            throw new LlmProviderError("AI_UNAVAILABLE", "Trợ lý chưa thể xử lý câu hỏi này.", 503);
        }
        const assistantContent = providerResult.text.slice(0, limits.outputTokens * 8);
        const safeAssistantContent = containsPersonalInformation(assistantContent)
            ? "Mình chưa thể đưa ra câu trả lời an toàn cho nội dung này. Vui lòng liên hệ shop để được hỗ trợ."
            : assistantContent;

        const expiresAt = new Date(Date.now() + IDLE_TTL_MS);
        diagnosticStage = "start_transaction";
        const dbSession = await mongoose.startSession();
        let savedUserMessage;
        let savedAssistantMessage;
        let updatedConversation;
        try {
            diagnosticStage = "persist_transaction";
            await dbSession.withTransaction(async () => {
                diagnosticStage = "transaction_read_conversation";
                const current = await Conversation.findOne({
                    _id: lockedConversation._id,
                    guestSessionHash,
                    generationLockToken: lockToken
                }).session(dbSession);
                if (!current) throw notFoundError();

                const userSequence = current.messageCount + 1;
                diagnosticStage = "transaction_create_messages";
                const documents = await ChatMessage.create([
                    {
                        conversation: current._id,
                        sequence: userSequence,
                        role: "USER",
                        content,
                        clientMessageId,
                        expiresAt
                    },
                    {
                        conversation: current._id,
                        sequence: userSequence + 1,
                        role: "ASSISTANT",
                        content: safeAssistantContent,
                        recommendationProductIds,
                        replyTo: null,
                        expiresAt
                    }
                ], { session: dbSession, ordered: true });
                diagnosticStage = "transaction_link_reply";
                documents[1].replyTo = documents[0]._id;
                await documents[1].save({ session: dbSession });

                diagnosticStage = "transaction_update_conversation";
                updatedConversation = await Conversation.findOneAndUpdate(
                    { _id: current._id, guestSessionHash, generationLockToken: lockToken },
                    {
                        $inc: { messageCount: 2 },
                        $set: {
                            lastMessageAt: new Date(),
                            expiresAt,
                            generationLockToken: null,
                            generationLockUntil: null
                        }
                    },
                    { returnDocument: "after", session: dbSession }
                ).select("+guestSessionHash");
                savedUserMessage = documents[0];
                savedAssistantMessage = documents[1];
            });
            diagnosticStage = "transaction_commit";
        } finally {
            await dbSession.endSession();
        }

        return {
            userMessage: serializeMessage(savedUserMessage),
            assistantMessage: serializeMessage(savedAssistantMessage),
            conversation: serializeConversation(updatedConversation),
            usage: providerResult.usage,
            replayed: false
        };
    } catch (error) {
        if (error && typeof error === "object" && !error.aiStage) {
            error.aiStage = diagnosticStage;
        }
        throw error;
    } finally {
        await Conversation.updateOne(
            { _id: lockedConversation._id, generationLockToken: lockToken },
            { $set: { generationLockToken: null, generationLockUntil: null } }
        ).catch((error) => {
            error.aiStage = "release_conversation_lock";
            throw error;
        });
    }
};

module.exports = {
    AiChatError,
    createConversation,
    listConversations,
    listMessages,
    sendMessage,
    validateMessage,
    truncateContext,
    IDLE_TTL_MS
};
