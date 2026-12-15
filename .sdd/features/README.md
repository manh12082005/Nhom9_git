# Bloomify — Feature Specifications

Each `feat-*` folder contains one independently reviewable vertical feature specification. Source requirements are in [requirements.md](../requirements.md); this index records feature ownership and dependencies. Status labels distinguish verified implementation (`AS-BUILT`), target behavior (`TARGET`), and undecided behavior (`NEEDS CLARIFICATION`).

## Authentication

| Feature | Scope | Dependencies |
|---|---|---|
| [feat-auth-register](./auth/feat-auth-register/spec.md) | Customer registration | None |
| [feat-auth-session](./auth/feat-auth-session/spec.md) | Login, JWT session, logout | Registration contract |
| [feat-auth-access-control](./auth/feat-auth-access-control/spec.md) | Customer/Admin authorization | Session |
| [feat-auth-google](./auth/feat-auth-google/spec.md) | Customer Google Sign-Up / Sign-In & automatic account sync | Registration, session, access control |
| [feat-auth-otp](./auth/feat-auth-otp/spec.md) | Email OTP verification for registration and forgot-password reset | Registration, session, access control, Google auth |

## Catalog

| Feature | Scope | Dependencies |
|---|---|---|
| [feat-catalog-browsing](./catalog/feat-catalog-browsing/spec.md) | Public listing and product details | Product availability contract |
| [feat-catalog-search-filter-sort](./catalog/feat-catalog-search-filter-sort/spec.md) | Search, category filter, price sorting | Catalog browsing |

## Customer

| Feature | Scope | Dependencies |
|---|---|---|
| [feat-homepage](./customer/feat-customer-homepage/spec.md) | Customer homepage, search entry and product discovery | Catalog, Auth, Cart |
| [feat-customer-cart](./customer/feat-customer-cart/spec.md) | Cart and quantity rules | Auth session/access, catalog |
| [feat-customer-order](./customer/feat-customer-order/spec.md) | Checkout and own order history | Customer cart, auth |
| [feat-customer-profile](./customer/feat-customer-profile/spec.md) | Customer profile, password change & checkout prefill | Auth session/access/google |
| [feat-customer-custom-flower-order](./customer/feat-customer-CustomFlowerOrder/spec.md) | Custom flower requests and status tracking | Customer auth, Admin access, Product classification |

## Admin

| Feature | Scope | Dependencies |
|---|---|---|
| [feat-admin-category-management](./admin/feat-admin-category-management/spec.md) | Category lifecycle | Admin access |
| [feat-admin-product-management](./admin/feat-admin-product-management/spec.md) | Product CRUD and availability | Admin access, categories |
| [feat-admin-customer-management](./admin/feat-admin-customer-management/spec.md) | Customer lookup and account status | Admin access |
| [feat-admin-order-management](./admin/feat-admin-order-management/spec.md) | Order processing and cancellation | Admin access, customer orders |
| [feat-admin-dashboard](./admin/feat-admin-dashboard/spec.md) | Admin shortcuts and agreed metrics | Admin product/customer/order data |

## Decisions still open

- Auth session: token storage, lifetime, refresh, and CSRF policy.

## Accepted / deferred decisions (2026-12-15)

- **FR-17 — Accepted / Existing Behavior:** Admin cannot cancel `SHIPPING`; reconsider only after a separate decision. No shipping workflow changes are authorized by the current decision.
- **FR-18 revenue — Deferred:** Dashboard shows only the defined operational counts; no revenue calculation or revenue metric.
- **Customer privacy and Admin access — Accepted:** Admin API authorization is enforced server-side; Customer access is ownership-scoped; Admin Customer responses use the minimal allowlist in the Admin Customer spec and exclude credentials/secrets.
- **Order snapshot — Accepted / Existing Behavior:** Product name, price and quantity remain the values saved at checkout; catalog changes do not rewrite old orders.

No plans or task lists are included here; create them per feature after its specification is agreed.
