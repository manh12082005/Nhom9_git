import axios from "axios";

const AI_API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const aiChatClient = axios.create({
  baseURL: `${AI_API_URL}/api/ai`,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

export async function createConversation() {
  return (await aiChatClient.post("/conversations", {})).data.data.conversation;
}

export async function fetchConversationMessages(conversationId) {
  return (
    await aiChatClient.get(`/conversations/${encodeURIComponent(conversationId)}/messages`)
  ).data.data.messages;
}

export async function sendConversationMessage(conversationId, payload) {
  return (
    await aiChatClient.post(
      `/conversations/${encodeURIComponent(conversationId)}/messages`,
      payload,
    )
  ).data.data;
}

export function getChatError(error) {
  return {
    code: error?.response?.data?.error?.code || "NETWORK_ERROR",
    message:
      error?.response?.data?.error?.message ||
      "Chưa kết nối được với Bloomify AI. Vui lòng thử lại.",
  };
}
