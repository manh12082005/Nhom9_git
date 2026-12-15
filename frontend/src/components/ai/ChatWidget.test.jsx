import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import ChatWidget from "./ChatWidget";
import { isChatWidgetVisible } from "./chatWidgetVisibility";
import {
  createConversation,
  fetchConversationMessages,
  sendConversationMessage,
} from "../../services/aiChatService";

vi.mock("../../services/aiChatService", () => ({
  createConversation: vi.fn(),
  fetchConversationMessages: vi.fn(),
  sendConversationMessage: vi.fn(),
  getChatError: vi.fn((error) => error.chatError || {
    code: "NETWORK_ERROR",
    message: "Không kết nối được.",
  }),
}));

describe("ChatWidget", () => {
  afterEach(cleanup);

  beforeEach(() => {
    window.sessionStorage.clear();
    vi.clearAllMocks();
    createConversation.mockResolvedValue({ id: "conversation-1" });
    fetchConversationMessages.mockResolvedValue([]);
  });

  it("is only enabled on storefront routes", () => {
    expect(isChatWidgetVisible("/")).toBe(true);
    expect(isChatWidgetVisible("/products/rose")).toBe(true);
    expect(isChatWidgetVisible("/checkout")).toBe(false);
    expect(isChatWidgetVisible("/orders/abc")).toBe(false);
    expect(isChatWidgetVisible("/account")).toBe(false);
  });

  it("creates a guest conversation and sends one message with a retry-safe client id", async () => {
    sendConversationMessage.mockResolvedValue({
      userMessage: { id: "user-1", role: "USER", content: "Hoa sinh nhật" },
      assistantMessage: { id: "assistant-1", role: "ASSISTANT", content: "Mình có thể gợi ý nhé." },
    });
    render(<ChatWidget />);

    fireEvent.click(screen.getByRole("button", { name: /tư vấn hoa/i }));
    const input = await screen.findByLabelText(/tin nhắn gửi bloomify ai/i);
    await waitFor(() => expect(createConversation).toHaveBeenCalledOnce());
    fireEvent.change(input, { target: { value: "Hoa sinh nhật" } });
    fireEvent.click(screen.getByRole("button", { name: /gửi tin nhắn/i }));

    await screen.findByText("Mình có thể gợi ý nhé.");
    expect(sendConversationMessage).toHaveBeenCalledOnce();
    const [conversationId, payload] = sendConversationMessage.mock.calls[0];
    expect(conversationId).toBe("conversation-1");
    expect(payload).toEqual(expect.objectContaining({ content: "Hoa sinh nhật" }));
    expect(payload.clientMessageId).toEqual(expect.any(String));
    expect(window.sessionStorage.getItem("bloomify.ai.conversation")).toBe("conversation-1");
  });

  it("shows a friendly quota response and never retries automatically", async () => {
    sendConversationMessage.mockRejectedValue({
      chatError: {
        code: "FREE_QUOTA_EXHAUSTED",
        message: "Bloomify AI đã dùng hết hạn mức miễn phí.",
      },
    });
    render(<ChatWidget />);
    fireEvent.click(screen.getByRole("button", { name: /tư vấn hoa/i }));
    const input = await screen.findByLabelText(/tin nhắn gửi bloomify ai/i);
    await waitFor(() => expect(createConversation).toHaveBeenCalledOnce());
    fireEvent.change(input, { target: { value: "Gợi ý hoa" } });
    fireEvent.click(screen.getByRole("button", { name: /gửi tin nhắn/i }));

    expect(await screen.findByText("Bloomify AI đã dùng hết hạn mức miễn phí.")).toBeInTheDocument();
    expect(await screen.findByText(/shop chưa cấu hình đường dẫn liên hệ/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /thử lại/i })).not.toBeInTheDocument();
    expect(sendConversationMessage).toHaveBeenCalledOnce();
  });

  it("closes with Escape and restores focus to the launcher", async () => {
    render(<ChatWidget />);
    const launcher = screen.getByRole("button", { name: /tư vấn hoa/i });
    fireEvent.click(launcher);
    await screen.findByRole("dialog", { name: "Bloomify AI" });
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(launcher).toHaveFocus();
  });

  it("keeps one in-flight request and retries with the same idempotency key", async () => {
    let completeRequest;
    sendConversationMessage
      .mockRejectedValueOnce({ chatError: { code: "NETWORK_ERROR", message: "Mất kết nối." } })
      .mockImplementationOnce(() => new Promise((resolve) => { completeRequest = resolve; }));
    render(<ChatWidget />);
    fireEvent.click(screen.getByRole("button", { name: /tư vấn hoa/i }));
    const input = await screen.findByLabelText(/tin nhắn gửi bloomify ai/i);
    await waitFor(() => expect(createConversation).toHaveBeenCalledOnce());
    fireEvent.change(input, { target: { value: "Gợi ý hoa" } });
    fireEvent.click(screen.getByRole("button", { name: /gửi tin nhắn/i }));
    fireEvent.click(await screen.findByRole("button", { name: /thử lại/i }));

    await waitFor(() => expect(sendConversationMessage).toHaveBeenCalledTimes(2));
    expect(sendConversationMessage.mock.calls[1][1].clientMessageId)
      .toBe(sendConversationMessage.mock.calls[0][1].clientMessageId);
    const sendButton = screen.getByRole("button", { name: /gửi tin nhắn/i });
    expect(sendButton).toBeDisabled();
    fireEvent.click(sendButton);
    expect(sendConversationMessage).toHaveBeenCalledTimes(2);
    completeRequest({
      userMessage: { id: "user-2", role: "USER", content: "Gợi ý hoa" },
      assistantMessage: { id: "assistant-2", role: "ASSISTANT", content: "Mời bạn xem catalog." },
    });
    await screen.findByText("Mời bạn xem catalog.");
  });
});
