import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  createConversation,
  fetchConversationMessages,
  getChatError,
  sendConversationMessage,
} from "../../services/aiChatService";
import { getProductDetail, getProductImageUrl } from "../../services/productService";
import "./ChatWidget.css";

const STORAGE_KEY = "bloomify.ai.conversation";
const SHOP_CONTACT_URL = (import.meta.env.VITE_SHOP_CONTACT_URL || "").trim();
const GREETING = {
  id: "greeting",
  role: "ASSISTANT",
  content:
    "Xin chào! Mình là Bloomify AI 🌷 Mình có thể trò chuyện và giúp bạn bắt đầu chọn hoa. Bạn đang tìm hoa cho dịp nào?",
};

const SUGGESTIONS = [
  "Hoa tặng người yêu",
  "Hoa sinh nhật",
  "Hoa tặng mẹ",
  "Chọn hoa theo phong cách",
];

const makeMessageId = () =>
  globalThis.crypto?.randomUUID?.() || `msg-${Date.now()}-${Math.random().toString(36).slice(2)}`;

function ContactShopAction() {
  if (!SHOP_CONTACT_URL) {
    return (
      <p className="bloomify-ai-contact-note">
        Shop chưa cấu hình đường dẫn liên hệ. Vui lòng thử lại sau.
      </p>
    );
  }

  return (
    <a
      className="bloomify-ai-contact-link"
      href={SHOP_CONTACT_URL}
      target="_blank"
      rel="noreferrer"
    >
      Liên hệ shop
    </a>
  );
}

function RecommendedProducts({ productIds = [] }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(productIds.length > 0);
  const productIdsKey = productIds.join("|");

  useEffect(() => {
    const ids = productIdsKey ? productIdsKey.split("|") : [];
    if (!ids.length) {
      setProducts([]);
      setLoading(false);
      return undefined;
    }

    let active = true;
    setLoading(true);
    Promise.all(ids.map((id) => getProductDetail(id).catch(() => null)))
      .then((results) => {
        if (active) setProducts(results.filter(Boolean));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [productIdsKey]);

  if (!productIdsKey) return null;
  if (loading) return <p className="bloomify-ai-product-loading" role="status">Đang tải ảnh hoa gợi ý…</p>;
  if (!products.length) return null;

  return (
    <div className="bloomify-ai-product-list" aria-label="Sản phẩm Bloomify AI gợi ý">
      {products.map((product) => (
        <Link className="bloomify-ai-product" to={`/products/${product._id}`} key={product._id}>
          {product.image ? (
            <img src={getProductImageUrl(product.image)} alt="" loading="lazy" />
          ) : (
            <span className="bloomify-ai-product-placeholder" aria-hidden="true" />
          )}
          <span className="bloomify-ai-product-copy">
            <strong>{product.name}</strong>
            <small>{Number(product.price).toLocaleString("vi-VN")} đ</small>
          </span>
          <span className="bloomify-ai-product-arrow" aria-hidden="true">↗</span>
        </Link>
      ))}
    </div>
  );
}

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [conversationId, setConversationId] = useState("");
  const [messages, setMessages] = useState([GREETING]);
  const [draft, setDraft] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [retryRequest, setRetryRequest] = useState(null);
  const panelRef = useRef(null);
  const inputRef = useRef(null);
  const endRef = useRef(null);
  const toggleRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    let cancelled = false;

    const openConversation = async () => {
      setIsLoading(true);
      setLoadError("");
      try {
        let id = window.sessionStorage.getItem(STORAGE_KEY) || "";
        if (id) {
          try {
            const history = await fetchConversationMessages(id);
            if (cancelled) return;
            setConversationId(id);
            setMessages([GREETING, ...history]);
            return;
          } catch {
            window.sessionStorage.removeItem(STORAGE_KEY);
            id = "";
          }
        }
        const conversation = await createConversation();
        if (cancelled) return;
        id = conversation.id;
        window.sessionStorage.setItem(STORAGE_KEY, id);
        setConversationId(id);
        setMessages([GREETING]);
      } catch {
        if (!cancelled) {
          setLoadError("Chưa mở được cuộc trò chuyện. Kiểm tra kết nối rồi thử lại.");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    openConversation();
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 120);
    return () => {
      cancelled = true;
      window.clearTimeout(focusTimer);
    };
  }, [isOpen]);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: "smooth", block: "end" });
  }, [messages, isLoading, isSending]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const runRequest = async (request, optimisticMessage) => {
    if (!conversationId || isSending) return;
    setIsSending(true);
    setRetryRequest(null);
    setMessages((current) => {
      const withoutOldError = current.filter((message) => !message.isError);
      return optimisticMessage && !withoutOldError.some((item) => item.id === optimisticMessage.id)
        ? [...withoutOldError, optimisticMessage]
        : withoutOldError;
    });

    try {
      const result = await sendConversationMessage(conversationId, request);
      setMessages((current) => [
        ...current.filter((message) => message.id !== optimisticMessage?.id && !message.isError),
        result.userMessage,
        result.assistantMessage,
      ]);
    } catch (error) {
      const parsed = getChatError(error);
      const quota = ["FREE_QUOTA_EXHAUSTED", "FREE_TIER_UNAVAILABLE"].includes(parsed.code);
      setRetryRequest(quota ? null : request);
      setMessages((current) => [
        ...current.filter((message) => !message.isError),
        ...(optimisticMessage && !current.some((item) => item.id === optimisticMessage.id)
          ? [optimisticMessage]
          : []),
        {
          id: `error-${request.clientMessageId}`,
          role: "ASSISTANT",
          content: parsed.message,
          isError: true,
          showContact: quota,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const submit = async (event) => {
    event?.preventDefault?.();
    const content = draft.trim();
    if (!content || isSending || isLoading) return;
    setDraft("");
    const request = { content, clientMessageId: makeMessageId() };
    const optimisticMessage = { id: request.clientMessageId, role: "USER", content };
    await runRequest(request, optimisticMessage);
  };

  const retry = async () => {
    if (!retryRequest || isSending) return;
    const optimisticMessage = {
      id: retryRequest.clientMessageId,
      role: "USER",
      content: retryRequest.content,
    };
    await runRequest(retryRequest, optimisticMessage);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) submit(event);
  };

  return (
    <div className="bloomify-ai-widget">
      {isOpen ? (
        <section
          ref={panelRef}
          id="bloomify-ai-panel"
          className="bloomify-ai-panel"
          role="dialog"
          aria-modal="false"
          aria-labelledby="bloomify-ai-title"
        >
          <header className="bloomify-ai-header">
            <div className="bloomify-ai-brand-mark" aria-hidden="true">✿</div>
            <div className="bloomify-ai-heading">
              <h2 id="bloomify-ai-title">Bloomify AI</h2>
              <span><i aria-hidden="true" /> Trợ lý hoa</span>
            </div>
            <button
              className="bloomify-ai-close"
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Đóng Bloomify AI"
            >
              ×
            </button>
          </header>

          <div className="bloomify-ai-transcript" role="log" aria-live="polite" aria-relevant="additions text">
            {messages.map((message) => (
              <div
                className={`bloomify-ai-message bloomify-ai-message--${message.role.toLowerCase()}${message.isError ? " is-error" : ""}`}
                key={message.id}
              >
                <p>{message.content}</p>
                <RecommendedProducts productIds={message.recommendationProductIds} />
                {message.showContact ? <ContactShopAction /> : null}
                {message.isError && retryRequest ? (
                  <button className="bloomify-ai-retry" type="button" onClick={retry} disabled={isSending}>
                    Thử lại
                  </button>
                ) : null}
              </div>
            ))}

            {messages.length === 1 && !isLoading && !loadError ? (
              <div className="bloomify-ai-suggestions" aria-label="Gợi ý câu hỏi">
                {SUGGESTIONS.map((suggestion) => (
                  <button key={suggestion} type="button" onClick={() => setDraft(suggestion)}>
                    {suggestion}
                  </button>
                ))}
              </div>
            ) : null}

            {isLoading || isSending ? (
              <p className="bloomify-ai-status" role="status">
                <span className="bloomify-ai-dots" aria-hidden="true"><i /><i /><i /></span>
                {isLoading ? "Đang mở cuộc trò chuyện…" : "Bloomify AI đang trả lời…"}
              </p>
            ) : null}
            {loadError ? (
              <div className="bloomify-ai-load-error" role="alert">
                <p>{loadError}</p>
                <button type="button" onClick={() => setIsOpen(false)}>Đóng và thử lại</button>
              </div>
            ) : null}
            <div ref={endRef} />
          </div>

          <form className="bloomify-ai-form" onSubmit={submit}>
            <label className="sr-only" htmlFor="bloomify-ai-input">Tin nhắn gửi Bloomify AI</label>
            <textarea
              ref={inputRef}
              id="bloomify-ai-input"
              rows="1"
              maxLength="1500"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Bạn đang tìm bó hoa như thế nào?"
              disabled={isLoading || isSending || Boolean(loadError)}
            />
            <button
              className="bloomify-ai-send"
              type="submit"
              disabled={!draft.trim() || isLoading || isSending || Boolean(loadError)}
              aria-label="Gửi tin nhắn"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5 21 3l-6.5 18-3.2-7.3L3 11.5Z" /><path d="m11.3 13.7 4.4-4.4" /></svg>
            </button>
          </form>
          <p className="bloomify-ai-privacy-note">
            Không gửi tên, email, số điện thoại, địa chỉ hoặc thông tin thanh toán.
          </p>
        </section>
      ) : null}

      <button
        ref={toggleRef}
        className={`bloomify-ai-toggle${isOpen ? " is-open" : ""}`}
        type="button"
        aria-expanded={isOpen}
        aria-controls="bloomify-ai-panel"
        aria-label={isOpen ? "Đóng Bloomify AI" : "Mở Bloomify AI — tư vấn hoa"}
        onClick={() => setIsOpen((current) => !current)}
      >
        {isOpen ? <span aria-hidden="true">×</span> : <><span className="bloomify-ai-toggle-flower" aria-hidden="true">✿</span><span>Tư vấn hoa</span></>}
      </button>
    </div>
  );
}
