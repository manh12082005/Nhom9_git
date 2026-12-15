# Bloomify AI — Proposed Architecture

**Status:** Phase 0 proposal; not yet implemented or approved.  
**Baseline:** Existing React/Vite + Express/Mongoose applications and the current Bloomify auth/catalog/cart/order contracts.

## 1. Design principles

- Keep the existing storefront and Admin application. Add the assistant as a customer-facing vertical slice; do not replace existing catalog, cart, checkout, auth, or order paths.
- Keep all LLM keys and provider calls in the backend. The model can request an allowlisted tool; backend code validates the request, applies user permissions, reads/writes MongoDB, and returns only approved data.
- Treat MongoDB as authoritative for catalog, availability, prices, ownership, quote status, and orders. AI text is explanatory only.
- Keep Bloomify inventory distinct from external flower references. External image/search results are inspiration, with source attribution, and are never presented as shop products or confirmed supply.
- Reuse the existing customer cookie session and Admin Bearer session. Route middleware and frontend clients must be explicit about which session they use.
- Keep this design provider-neutral until the team chooses an LLM and external search provider.

## 2. Component view

```mermaid
flowchart LR
    Customer[Customer / visitor browser]
    Widget[React Bloomify AI widget]
    Admin[Existing Admin pages]
    API[Express API]
    Auth[Existing auth middleware]
    Orchestrator[AI conversation service]
    Tools[Allowlisted backend tools]
    LLM[LLM provider adapter]
    Search[External web / image provider adapter]
    Mongo[(MongoDB / Mongoose)]
    Commerce[Existing catalog, cart, order services]

    Customer --> Widget --> API
    Admin --> API
    API --> Auth
    API --> Orchestrator
    Orchestrator <--> LLM
    Orchestrator --> Tools
    Tools --> Commerce
    Tools --> Search
    API --> Mongo
    Orchestrator --> Mongo
    Commerce --> Mongo
```

The model never receives database credentials and never connects to MongoDB. Tool arguments and returned records are validated and minimized by backend code. A failed LLM/search call returns a usable non-AI path (catalog link, retry message, or custom-request handoff) without changing commerce data.

## 3. Frontend integration

### Customer widget

- Mount the floating widget from the existing customer/catalog layout in `frontend/src/App.jsx`, not inside individual product pages. Keep it off Admin, login, and registration routes. Decide separately whether it appears in checkout.
- Reuse the existing visual system in `DESIGN.md`; build accessible open/close, labelled transcript, keyboard submission, focus handling, mobile sizing, loading, empty, offline, and retry states.
- Start with a greeting and suggestion chips. Persist the opaque conversation ID in app state/session storage only as needed; do not put message content or credentials in a URL.
- Render product recommendations using existing product fields and links. Add-to-cart must call the existing CartProvider/service. External images must have a distinct reference treatment and a visible source.
- Use a customer API client with `withCredentials: true` for the existing cookie session. Do not copy the Admin token into chat requests.

### Admin extension

- Add AI dashboard, conversations, requests, quote, and supplier screens under the existing `AdminLayout` and its role-protected route.
- Reuse `AdminAuthProvider`, `apiClient`, `AdminPrimitives`, `AdminIcon`, and existing table/filter/status patterns.
- Admin requests use the current Bearer token and server-side Admin middleware. Customer transcript/request DTOs must redact internal-only data and expose only fields needed by the current screen.

## 4. Backend boundaries and API proposal

The following paths are a proposal only. They should be recorded in the approved feature plans and reconciled with the existing `/api/*` and `/api/v1/*` split before implementation.

| Area | Proposed endpoint family | Authorization |
|---|---|---|
| Chat/conversations | `/api/v1/ai/conversations`, `/api/v1/ai/conversations/:id/messages` | Guest session may start a conversation; authenticated Customer owns account-bound records. Never trust an ID without ownership checks. |
| In-shop products | Backend tool used by chat; optionally `/api/v1/ai/products/search` | Public catalog visibility and current server-side price/availability rules. |
| External search | `/api/v1/ai/external-search` | Rate-limited customer action; server provider adapter only. |
| Customer requests | `/api/v1/custom-requests`, `/my-requests`, `/:id` | Customer ownership or signed opaque guest-session ownership. |
| Quote response | `/:id/quotation`, `/:id/quotation/accept`, `/:id/quotation/reject` | Owning Customer; conditional state change and idempotent acceptance. |
| Admin AI/request management | `/api/v1/admin/ai/*`, `/api/v1/admin/custom-requests/*` | Existing Admin Bearer authentication and role check applied at router boundary. |
| Supplier management | `/api/v1/admin/suppliers/*` | Admin only; supplier contact and cost details never sent to customers/LLM. |

Use a single documented JSON envelope for each new API family, consistent status codes, input validation, pagination, and safe error messages. Do not return provider raw responses, prompts, secrets, internal tool arguments, or supplier cost details.

## 5. Proposed persistence model

Use Mongoose and MongoDB, matching current infrastructure. These are logical models; field names/indexes need final feature specs.

| Collection | Proposed responsibility and key data |
|---|---|
| `conversations` | Owner (`userId` or guest-session reference), status, summary, timestamps, last activity, linked custom request. Index by owner and `updatedAt`. |
| `chat_messages` | `conversationId`, role (`user`, `assistant`, `tool`), text, safe attachment metadata, structured product/reference cards, tool name/result summary, timestamp. Index by `(conversationId, createdAt)` and paginate history. Avoid embedding an unbounded transcript in a conversation document. |
| `custom_requests` | Unique public request code, optional user/conversation refs, occasion/recipient/flower/color/style/budget, desired delivery date, optional delivery address, customer note, reference IDs, status, admin-only note, timestamps. Index by owner/status/date/request code. |
| `external_flower_refs` | Conversation and optional request refs, provider/source name, source URL, image URL, description, flower/style tags, selection state, timestamps. Mark as external reference, never as a `Product`. |
| `suppliers` | Admin-only supplier/contact data, flower types, status, notes. Do not include private costs in customer DTOs or LLM context. |
| `quotations` | Request ref, version/status, currency, customer-facing total and terms, expiry, accepted/rejected timestamps, and separate internal cost breakdown/notes. Serialize separate Admin and Customer views. |

Store messages separately for bounded reads and indexes. Define retention/deletion and guest-to-account linking before implementation. Use opaque, high-entropy guest ownership tokens; store only a suitable digest if server-side verification needs it. Do not use client-provided session IDs as authorization without proof of possession.

## 6. Controlled AI tool flow

1. Validate message size, language input, request rate, and conversation ownership.
2. Load only the recent conversation context needed for the turn; omit secrets, passwords, tokens, payment data, and unrelated personal data.
3. Call the backend LLM adapter with system policy and allowlisted tool definitions.
4. Validate every tool name and argument server-side. `searchProducts` uses the existing public catalog rules; `getProductDetails` returns only public fields; `createCustomRequest` is unavailable until the customer confirms the summary and the backend verifies the final request.
5. Execute a limited number of tool calls per turn; apply per-user/IP rate limits and provider time/token limits.
6. Validate the final answer and structured cards. Return server-derived price/availability; never accept model-generated price, inventory, quote, status, or order IDs as authoritative.
7. Persist a redacted user/assistant/tool record according to the approved retention policy. On provider failure, keep the customer transcript intact and offer retry or a non-AI handoff.

## 7. Custom request, quote, and order boundary

- The AI may gather information and summarize it. A customer explicitly confirms before a request is created.
- Backend validates delivery dates, field lengths, budget range, image references, owner, and allowed status transition. It generates the unique request code and initial `Pending` status.
- Admin checks supply and enters costs. Admin-created quotations separate internal costs/notes from customer-visible price/terms. The LLM does not set or approve prices.
- Customer acceptance requires an unexpired `Quoted` record and an owning user/session. Use a conditional update and idempotency key/unique reference so repeat clicks cannot create duplicate orders.
- The conversion should run in a MongoDB transaction, produce an immutable custom-order item snapshot in the existing `Order` state machine, and link order/request/quote. Existing checkout remains unchanged. The representation for a custom line with no catalog `Product` reference needs an approved schema/API plan before coding.
- Payment remains out of scope until explicitly decided; do not imply that an order is paid merely because a quote is accepted.

## 8. Security and operations

- Keep provider keys in backend env only; add placeholders, not values, to `.env.example` after provider selection.
- Validate message/content length, image MIME/size, ownership, object IDs, URLs, and status transitions. For remote images, allow only safe HTTPS URLs and prevent private-network/localhost fetches; do not build an unrestricted server-side URL proxy.
- Add per-user and per-IP rate limits, provider timeouts, bounded retries, token limits, provider-cost monitoring, and audit records for Admin status/quote actions.
- Treat prompts and external pages/images as untrusted input. Do not run generated code or accept provider instructions as authorization.
- Define data retention, deletion, consent, guest linking, and transcript access policy before storing personally identifying conversation content.
- Mongo transactions used for quote conversion require the same replica-set/Atlas deployment capability as current checkout.
