# Kế hoạch triển khai: Bloomify AI — Chat cơ bản (`feat-ai-chat`)

**Trạng thái:** Được duyệt để triển khai theo quyết định người dùng ngày 2026-12-13.  
**Phase:** 1 — Chatbot UI và AI chat cơ bản  
**Spec:** [spec.md](./spec.md)  
**Bối cảnh:** [Audit](../../../../docs/BLOOMIFY_AI_AUDIT.md), [Architecture](../../../../docs/BLOOMIFY_AI_ARCHITECTURE.md), [Implementation plan](../../../../docs/BLOOMIFY_AI_IMPLEMENTATION_PLAN.md)

## 1. Tóm tắt

Tạo chat widget trong layout mua sắm hiện có, endpoint backend cho hội thoại, persistence Mongoose, và adapter LLM chỉ chạy phía server. Phase 1 chỉ chat tổng quát, không gọi tools mua bán và không tạo dữ liệu giả khi provider lỗi. Kế hoạch này đã được người dùng duyệt trước khi triển khai.

## 2. Hiện trạng liên quan đã xác minh

- `frontend/src/App.jsx` đã có catalog layout, routing và provider cho customer auth/cart/Admin.
- Customer session là JWT cookie `HttpOnly` qua `backend/middlewares/authMiddleware.js` và `frontend/src/services/authService.js`.
- Admin có Bearer JWT qua `/api/v1/*` và `frontend/src/services/apiClient.js`; không dùng client này cho customer chat.
- Backend có Mongoose, middleware, controllers, services, routes; `server.js` mount `/api/*` và `/api/v1/*`.
- `frontend/src/App.css`, `frontend/src/index.css`, `DESIGN.md` là nền cho phong cách UI.
- Manifest hiện chưa có LLM provider SDK; provider chưa được chọn.

## 3. Quyết định thiết kế đề xuất

1. Tạo customer-facing widget dùng React, CSS hiện có; mount bên trong `CatalogLayout`. Ẩn ở Admin, login/register, account-only pages và checkout.
2. Dùng guest chat không cần account. Backend cấp random HttpOnly guest session cookie, lưu digest và kiểm tra ownership; không liên kết history với tài khoản. Session/transcript TTL 30 ngày không hoạt động.
3. Chọn namespace `/api/ai/*` cùng customer routes hiện dùng. Không dùng `/api/v1` Admin Bearer contract.
4. Lưu `Conversation` và `ChatMessage` bằng Mongoose, message collection tách riêng, page/context có giới hạn. Không nhúng transcript không giới hạn trong một document.
5. Provider: Gemini Developer API Free Tier, model `gemini-3.5-flash-lite` cố định, dùng direct API key auth và adapter interface provider-neutral. Docs hiện tại xác nhận model có Function Calling; catalog/order tools sẽ được thêm trong các phase tương ứng, vẫn chỉ do backend thực thi.
6. Khi provider chưa cấu hình/lỗi/quota hết hoặc project không đủ Free Tier, endpoint trả lỗi an toàn. UI hiển thị thông báo quota và liên hệ shop; không retry tự động, không đổi sang paid provider/model.
7. Áp dụng global limits bền vững trong MongoDB theo minute/day (không chỉ theo IP), per-session/IP burst limit, message/context length, estimated token budget cho prompt + output reserve, max output tokens, provider timeout. Ước lượng bằng byte UTF-8 để tránh đánh giá thấp nội dung tiếng Việt; không dựa vào Google quota làm lớp duy nhất.
8. Không ghi nội dung chat, prompt, secrets hoặc credential vào log. Log mã lỗi correlation và trạng thái/latency không nhạy cảm.

## 4. API contract (triển khai)

Response shape cần giữ nhất quán trong slice: thành công `{ success: true, data, error: null, meta }`; lỗi `{ success: false, data: null, error: { code, message }, meta: null }`.

### `POST /api/ai/conversations`

- Auth: guest session cookie do backend cấp; rate limited.
- Request: `{}`.
- Response `201`: `{ success, data: { conversation: { id, status, createdAt, updatedAt } }, error: null, meta: null }`.

### `POST /api/ai/conversations/:conversationId/messages`

- Auth/owner: như trên; `clientMessageId` là khóa idempotency để retry không nhân đôi.
- Request: `{ content: string, clientMessageId?: string }`.
- Response `200`: `{ success, data: { userMessage, assistantMessage, conversation }, error: null, meta: { usage?: safeUsage } }`.
- Backend xác thực content, owner, quota, context và timeout. Không nhận role, system prompt, provider, token, giá hoặc dữ liệu thương mại từ client.

### `GET /api/ai/conversations?limit=&cursor=`

- Trả danh sách conversation của owner hiện hành, giới hạn page size.

### `GET /api/ai/conversations/:conversationId/messages?limit=&cursor=`

- Trả message page theo owner và conversation, sắp xếp ổn định theo sequence/time.

Status/errors: `400 VALIDATION_ERROR`/`PII_NOT_ALLOWED`, `401 UNAUTHENTICATED`, `404 NOT_FOUND` (bao gồm non-owner để không lộ tồn tại), `409 MESSAGE_ALREADY_PROCESSED`, `429 RATE_LIMITED`/`FREE_QUOTA_EXHAUSTED`, `503 AI_UNAVAILABLE`/`FREE_TIER_UNAVAILABLE`, `504 AI_TIMEOUT`.

App-level caps mặc định: tối đa 2 outbound generations/minute toàn hệ thống; 20 generations/UTC day toàn hệ thống; estimated 12,000 input tokens/minute; 384 output tokens/response; message tối đa 1,500 ký tự; context tối đa 8,000 ký tự; một lượt/phút/session. Giới hạn thấp hơn được cấu hình qua env; không cho env tăng vượt các hard ceiling trong code. Các số này là guardrail của app, không khẳng định thay thế quota/eligibility của Google.

## 5. Data model đề xuất

### Conversation

- `user`: nullable `User` reference khi Customer đã xác thực.
- `guestSessionHash`: required digest của guest capability; không lưu bearer capability dạng rõ.
- `status`: `ACTIVE` / `ARCHIVED` (hoặc enum tối giản được duyệt).
- `lastMessageAt`, timestamps.
- Compound indexes theo owner và `lastMessageAt`; guest digest có index phù hợp.
- Không lưu email/phone/address hoặc toàn bộ transcript trong conversation document.

### ChatMessage

- `conversation`: required ref.
- `sequence`: monotonic integer đảm bảo ordering (cần chọn transaction/counter strategy khi plan được duyệt).
- `role`: enum server-side `USER` / `ASSISTANT`.
- `content`: validated bounded string.
- `clientMessageId`: optional per conversation idempotency key nếu được duyệt.
- `createdAt` timestamps; compound unique/index `(conversation, sequence)` và `(conversation, createdAt)`.
- Không lưu raw provider response/prompt, secret, token, password, hoặc payment data.

### Retention

30 ngày không hoạt động cho Conversation/session/message; TTL indexes hoặc `expiresAt` cleanup đều được kiểm tra, không lưu vĩnh viễn.

## 6. File dự kiến

```text
backend/
  models/Conversation.js
  models/ChatMessage.js
  services/aiChatService.js
  services/llmProvider.js                 # provider-neutral interface
  services/providers/geminiFreeProvider.js # Gemini AI Studio Developer API only
  models/AiUsageCounter.js                 # app-level global quotas
  middleware/aiGuestSessionMiddleware.js
  middleware/aiRateLimitMiddleware.js
  controllers/aiChatController.js
  routes/aiRoutes.js
  middleware/aiRateLimitMiddleware.js     # or existing middleware pattern if one exists
  config/env.js                           # validate provider/limits after selection
  server.js                               # mount /api/ai
  .env.example                            # GEMINI_API_KEY placeholder only
frontend/src/
  components/ai/ChatWidget.jsx
  components/ai/ChatWidget.css
  services/aiChatService.js
  App.jsx                                 # mount in CatalogLayout
  App.css                                 # only if shared tokens need small addition
```

Use native `fetch` to the Gemini Developer API so no paid/Vertex transport or provider SDK default can be selected accidentally. Keep provider contract isolated behind `llmProvider.js`. Model ID is a code constant; never accept it from request or env. Backend env example contains an empty `GEMINI_API_KEY` placeholder only.

## 7. Security, privacy, and failure behavior

- Never return API key, auth cookie/JWT, internal system prompt, or provider raw errors to browser.
- Guest identity from unguessable server-issued HttpOnly cookie; never authorize by `userId`/`conversationId` request body alone. Do not forward customer account profile.
- Detect/block email, phone, payment-card/account patterns and explicit address/name details before persistence/provider. Provider receives only sanitized chat text. Custom order PII in later phases is sent directly to backend and excluded from LLM context.
- Sanitize/limit input; model output is text, rendered as text (no unsanitized HTML/Markdown execution).
- Do not include unrelated profile fields in provider context. Define transcript retention/deletion before production persistence.
- Apply durable global minute/day/token limits plus per-session/IP burst limits and provider timeout; cap context/messages and one in-flight generation per conversation.
- Provider errors map quota exhaustion and Free Tier project ineligibility to a friendly `FREE_QUOTA_EXHAUSTED`/`FREE_TIER_UNAVAILABLE` response and shop contact action. No automatic retries/provider/model fallback. Commerce routes/data are not called in Phase 1.
- Free Tier accounts/projects can be ineligible or have changing quotas. Backend cannot inspect whether an API key's associated project has billing attached; operator setup must use and verify an unbilled Free Tier project.
- Consider CSRF/origin requirements for cookie-auth mutations; `verifyOrigin` already protects write methods under `/api`.

## 8. Verification plan

After plan approval and implementation, run only approved checks from repository packages: targeted backend `node --test` files, frontend Vitest tests for widget/service, `npm run lint`, and production build. Add HTTP integration checks for owner isolation, cookie/guest auth, limits, provider timeout/fallback, and no duplicate message on retry. No live provider call or live database migration is required for unit/UI tests. Any provider-specific smoke test must use an explicitly configured development credential and must not expose it in logs.

## 9. Resolved decisions / release gates

- Gemini Free Tier `gemini-3.5-flash-lite`; no billing, no external paid fallback.
- Guests are allowed, history remains separate from accounts, and expires after 30 idle days.
- Do not forward PII; reject likely PII input before provider call. Free-tier prompts are processed under Google's free-tier data-use terms; this limitation is documented.
- Before deployment: verify the selected AI Studio project shows Free Tier/no linked billing, model availability, current quotas, and API key scope/restrictions.

## 10. Constitution / SDD checks

- Preserves React/Vite, Express/CommonJS, MongoDB/Mongoose; no dependency chosen yet.
- Customer/Admin auth boundaries remain separate.
- New endpoints/models/UI form one vertical slice and API contract is written above.
- Does not alter existing catalog, cart, checkout or order behavior.
- This plan was approved by the user before implementation.
