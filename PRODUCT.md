# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- Admins operate the flower shop through management pages on desktop and mobile. They manage categories, products, customer accounts, and orders.
- Customers use the store to browse flowers, place orders, and track their own orders.
- Visitors browse the public catalog.

## Product Purpose

Bloomify brings the flower catalog and customer purchase journey online, while giving Admins one place to operate catalog data, customer accounts, and orders. Admin success means completing these operational tasks quickly, with accurate current data and clear status feedback.

## Positioning

Bloomify is an online flower shop with an Admin workflow connected to the same catalog, availability, customer, and order records used by the shopping experience. No additional market or business claims are established.

## Operating Context

- Admins use a browser-based React application on desktop and mobile to maintain catalog data and process orders.
- The Admin pages must use real API data and must not present sample records as live business data.
- Admin access is protected by role checks in the Backend.

## Capabilities and Constraints

- Frontend: React 19, Vite, React Router DOM, Axios, Bootstrap.
- Backend: Node.js, Express 5, CommonJS, MongoDB through Mongoose.
- Roles are `CUSTOMER` and `ADMIN`.
- Product availability is a business state and is separate from stock quantity; the system does not manage inventory quantity.
- Customer account status is `ACTIVE`/`INACTIVE`; an inactive account must be denied login and authenticated API access.
- Admin API requests use JWT Bearer authorization. The user selected `sessionStorage` for frontend token storage; access tokens expire after eight hours and require login again. There is no refresh token.
- Admins can cancel PENDING and CONFIRMED orders under the agreed rules; cancellation of SHIPPING remains undecided.
- Dashboard revenue remains excluded until its calculation and date basis are decided.

## Brand Commitments

- Use Bloomify's committed design guidance in `DESIGN.md`; do not invent business facts, customer records, or contact information.
- Keep operational interfaces clear, fast to scan, and usable on desktop and mobile.

## Evidence on Hand

- Repository source includes Mongoose models for User, Category, Product, Cart, and Order.
- `DESIGN.md` contains the committed Bloomify visual identity. Current starter UI is not an implemented storefront or Admin product.
- Existing seed records are development samples and must not be represented as live customer or order records.

## Product Principles

- Backend data and authorization are authoritative.
- Show only information needed for the current operational task.
- Keep status, price, and order snapshots accurate and understandable.
- Preserve existing customer orders and product references when account/category status changes.

## Accessibility & Inclusion

- Core tasks must work with keyboard input and visible focus.
- Forms need labels and actionable errors; statuses must have text labels in addition to color.
- Admin pages must adapt to desktop, tablet, and mobile layouts.
