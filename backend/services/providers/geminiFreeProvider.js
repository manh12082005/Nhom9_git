const MODEL_ID = "gemini-3.5-flash-lite";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_ID}:generateContent`;

class LlmProviderError extends Error {
    constructor(code, message, statusCode = 503) {
        super(message);
        this.name = "LlmProviderError";
        this.code = code;
        this.statusCode = statusCode;
    }
}

const toGeminiRole = (role) => role === "ASSISTANT" ? "model" : "user";

class GeminiFreeProvider {
    async generate({ systemInstruction, messages, tools = [], maxOutputTokens, timeoutMs = 15000 }) {
        const apiKey = process.env.GEMINI_API_KEY?.trim();
        if (!apiKey) {
            throw new LlmProviderError(
                "AI_UNAVAILABLE",
                "Trợ lý AI hiện chưa được cấu hình.",
                503
            );
        }

        const payload = {
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: messages.map(({ role, content }) => ({
                role: toGeminiRole(role),
                parts: [{ text: content }]
            })),
            generationConfig: {
                maxOutputTokens,
                thinkingConfig: { thinkingLevel: "MINIMAL" }
            }
        };
        if (tools.length > 0) {
            payload.tools = [{ functionDeclarations: tools }];
        }

        let response;
        try {
            response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": apiKey
                },
                body: JSON.stringify(payload),
                signal: AbortSignal.timeout(timeoutMs)
            });
        } catch (error) {
            if (error?.name === "TimeoutError" || error?.name === "AbortError") {
                throw new LlmProviderError("AI_TIMEOUT", "Trợ lý phản hồi quá lâu.", 504);
            }
            throw new LlmProviderError("AI_UNAVAILABLE", "Trợ lý AI hiện không kết nối được.", 503);
        }

        if (!response.ok) {
            let providerCode = "AI_UNAVAILABLE";
            let publicMessage = "Trợ lý AI hiện tạm thời không khả dụng.";
            if (response.status === 429) {
                providerCode = "FREE_QUOTA_EXHAUSTED";
                publicMessage = "Hôm nay Bloomify AI đã dùng hết hạn mức miễn phí. Bạn có thể liên hệ shop để được hỗ trợ.";
            } else if (response.status === 403) {
                providerCode = "FREE_TIER_UNAVAILABLE";
                publicMessage = "Gemini Free Tier hiện chưa khả dụng cho Bloomify AI. Vui lòng liên hệ shop để được hỗ trợ.";
            } else if (response.status === 503 || response.status === 500) {
                publicMessage = "Trợ lý AI đang bận. Bạn có thể thử lại sau hoặc liên hệ shop.";
            }
            // Do not read/log provider response bodies: they can include project
            // metadata and are not needed for the customer-facing error.
            throw new LlmProviderError(providerCode, publicMessage, response.status === 429 ? 429 : 503);
        }

        let body;
        try {
            body = await response.json();
        } catch {
            throw new LlmProviderError("AI_UNAVAILABLE", "Trợ lý AI trả về phản hồi không hợp lệ.", 503);
        }

        const parts = body?.candidates?.[0]?.content?.parts || [];
        const text = parts.filter((part) => typeof part.text === "string")
            .map((part) => part.text)
            .join("")
            .trim();
        const functionCalls = parts
            .filter((part) => part.functionCall && typeof part.functionCall.name === "string")
            .map((part) => ({ name: part.functionCall.name, args: part.functionCall.args || {} }));

        if (!text && functionCalls.length === 0) {
            throw new LlmProviderError("AI_UNAVAILABLE", "Trợ lý AI chưa tạo được câu trả lời.", 503);
        }

        return {
            text,
            functionCalls,
            usage: {
                inputTokens: Number(body?.usageMetadata?.promptTokenCount) || null,
                outputTokens: Number(body?.usageMetadata?.candidatesTokenCount) || null,
                totalTokens: Number(body?.usageMetadata?.totalTokenCount) || null
            },
            model: MODEL_ID
        };
    }
}

module.exports = { GeminiFreeProvider, LlmProviderError, MODEL_ID };
