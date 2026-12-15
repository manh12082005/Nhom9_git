# Bloomify AI — Source Audit

**Audit date:** 2026-12-13  
**Scope:** Phase 0 only. Repository source, manifests, existing product/engineering documentation, and feature plans were reviewed. No application code, database, migration, seed, or external AI/search service was changed or run.

## Executive summary

Bloomify is an existing React/Vite storefront with an Express/Mongoose backend. It already has customer registration and sessions, catalog search, cart, checkout, customer order history, Google sign-in, and an Admin area for categories, products, customers, orders, and dashboard metrics. There is no chatbot, conversation persistence, AI provider integration, external flower search, custom-order workflow, supplier management, or quotation workflow in the source tree.

The AI plan can reuse the existing product catalog, customer-facing product cards, cart/checkout, customer session, Admin shell, and Admin authorization. Before implementation, the feature plan must explicitly handle the repository's two auth/API styles and the duplicate product/category status representations. Custom-order quotation acceptance also needs a deliberate, idempotent bridge into the existing `Order` model; it must not bypass Admin approval or the existing order state machine.

## 1. Current architecture

| Area | Verified source state |
|---|---|
| Frontend | React 19, Vite, React Router DOM, Axios, Bootstrap. Source has storefront, account, and Admin pages under `frontend/src/pages/`; `App.jsx` wires catalog, product detail, cart, checkout, order history/detail, login/register, and Admin routes. |
| Backend | Node.js/CommonJS, Express 5, Mongoose. `backend/server.js` configures CORS, JSON parsing, origin checks, static `/uploads`, route mounts, and startup. Controllers and services are already present. |
| Persistence | MongoDB models exist for `User`, `Category`, `Product`, `Cart`, and `Order`. This audit reads schemas only; it did not connect to a live database or inspect collection contents. |
| Auth | Customer auth uses an `HttpOnly` JWT cookie on `/api/auth/*`. Admin auth uses a Bearer JWT issued by `/api/v1/auth/login`, held in `sessionStorage`; Admin routes reload the user and enforce Admin role server-side. |
| Current AI dependencies | No LLM, web-search, or image-search provider is configured in either package manifest or example env files. No AI, conversation, custom-request, supplier, quotation, or notification API/model is present. |

### Existing API surface relevant to Bloomify AI

- Public catalog: `GET /api/products`, `GET /api/products/:id`, `GET /api/categories`.
- Customer identity: `POST /api/auth/register`, `/login`, `/google`, `/logout`; `GET /api/auth/me`.
- Customer cart: `GET/POST/PATCH/DELETE /api/cart/*`, including price confirmation.
- Customer orders: `POST/GET /api/orders`, `GET /api/orders/:id`, cancellation; a separate Bearer-authenticated cancellation route also exists under `/api/v1/orders`.
- Admin: `/api/v1/admin/*` for categories, products, customers, orders, and dashboard. The router applies authentication and Admin authorization before its handlers.
- API response contracts are not uniform across the whole repository: newer Admin handlers use `{ success, data, error, meta }`; older customer/catalog handlers and auth responses use their own shapes. New AI routes need one documented contract per slice and matching frontend adapters.

## 2. Data model and business rules

- `User` supports `CUSTOMER`/`ADMIN`, customer status, password hashing, Google identity, and email verification. Do not send credentials or tokens to the LLM.
- `Product` has both legacy `status: Available/Unavailable` and newer `availability: AVAILABLE/UNAVAILABLE`, plus a `stock` field. Existing customer catalog/cart/order paths still read the legacy `status`; Admin availability writes keep both fields in sync. Product availability is a shop-managed state, not an inventory quantity; AI must not claim numeric stock.
- `Category.status` accepts both title-case and uppercase values. Admin handlers normalize at the API boundary; public catalog logic and migration scripts still depend on legacy values in places.
- `Cart` is customer-owned, quantity-limited to 1–20, stores reviewed price, and uses optimistic concurrency. Checkout rechecks product state and price.
- `Order` stores immutable item snapshots, delivery details, status, cancellation metadata, and an idempotency key. Checkout uses a MongoDB transaction; deployments must support transactions (for example, Atlas or a replica set). The code maps unsupported transaction topology to a service error.
- Migrations exist for customer status, product availability, and category status. This audit did not run them or verify whether a specific database has been backfilled.
- `backend/seed.js` deletes data in the collections it seeds and prints demo credentials. It is development-only and must never be run against an unconfirmed or production database. `seedSampleCatalog.js` has a separate empty-collection guard.

## 3. Reusable implementation points

| Need | Existing reuse point |
|---|---|
| Widget placement and routes | `CatalogLayout` in `frontend/src/App.jsx`; keep it out of Admin/login and decide explicitly whether to show it during checkout. |
| Product suggestions | `backend/services/productService.js`, public catalog endpoints, `ProductCard`, `ProductImage`, and product detail routes. Suggestions should return real catalog records only. |
| Add to cart | Existing `CartProvider` and cart service/API; product cards should call the established cart action rather than implement a second cart path. |
| Customer identity | Existing cookie-auth session provider and middleware; guest conversation identity needs a separate, non-authorizing session identifier. |
| Admin operations | Existing `/api/v1/admin` authorization, `AdminLayout`, `AdminAuthProvider`, Axios `apiClient`, table/form/status UI patterns. |
| Order handoff | Existing `Order` snapshot, idempotency and transition rules. Custom quote acceptance needs an explicit service operation and transaction; it must not fabricate a normal cart or bypass quote confirmation. |
| Uploaded files | `/uploads` is served statically and sample images exist, but there is no customer upload API or validation/storage pipeline in the audited routes. |

## 4. Gaps and implementation risks

### Must resolve in the feature spec/plan

1. **Customer/admin auth split:** customer features use cookie JWT while Admin uses Bearer JWT. Define which existing middleware and client each new route uses. Do not introduce a third session/token system.
2. **Canonical product/category status:** AI catalog tools must call the same visibility rules as the storefront. Preserve the current compatibility fields until a separately reviewed migration plan authorizes their retirement.
3. **Quote-to-order transaction:** define immutable quote terms, expiration, one-time acceptance, idempotency, and how a custom line is represented in `Order`. Existing checkout is cart-based and must remain intact.
4. **Visitor and data privacy:** choose how guest chats are identified, attached to an account, retained, and deleted. Collect only data needed for a custom request; exclude passwords, tokens, payment data, and unnecessary personal details from prompts and chat history.
5. **External search and images:** choose a provider, attribution fields, allowed domains/protocols, result limits, and an image-link validation policy. Clearly label external references as inspiration, never as Bloomify inventory or a confirmed supply/price.
6. **Uploads and notifications:** specify image type/size limits, storage and retention, plus how Admin/customer notifications are delivered. No upload pipeline or notification provider currently exists.
7. **Commercial decisions:** confirm LLM/search provider and budget, quote currency and pricing fields, quote expiry, supplier access, delivery-date semantics, and whether custom orders use the existing payment flow. The general requirements leave payment unspecified, while the AI plan mentions continuing an existing payment flow.

### Current repository conflicts to account for

- `README.md` and some `.sdd` handoff/context statements describe the frontend as a Vite starter or say cart/checkout controllers do not exist. Current source has those pages, services, routes, and controllers; use source as the implementation truth and refresh stale docs when appropriate.
- `/api/*` and `/api/v1/*` coexist, including multiple catalog/product routes and a duplicate customer-order cancellation route. New endpoints should follow an explicit namespace decision instead of adding another parallel contract.
- Existing feature task files show unfinished integration/accessibility checks for Admin and customer cart/order. Their existence means those slices should not be represented as fully accepted solely because the source files exist.

## 5. Phase 0 outcome

The existing application is a viable base for the requested AI feature. No code changes are required to complete this audit. The next step is to review the architecture and phase plan, decide the open product/provider/privacy questions, then create an approved feature spec/plan/tasks before Phase 1 implementation.

**Verification boundary:** source and documentation review only. No tests, builds, live database queries, migrations, seeds, or external provider calls were run in Phase 0.
