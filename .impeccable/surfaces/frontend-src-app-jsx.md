---
version: 1
slug: "frontend-src-app-jsx"
primary_target: "frontend/src/App.jsx"
related_targets: []
---

# Bloomify Admin operations surface

Mode: Operate. Audience: shop Admin using desktop or mobile. Job: manage categories, products, customers, and orders using current API data; complete routine updates quickly and understand the consequence of a status change. Success: every operation is findable, status and feedback are unambiguous, and the interface never presents sample data as live.

Constraints: keep Bloomify identity from `DESIGN.md`; use real standard web controls; preserve product/order truth; never show stock quantities, credentials, invented revenue, or invented customer/order records. All Admin API calls require JWT Bearer; Customer `INACTIVE` is denied at login and each request. Category `INACTIVE` remains excluded from filters, while Available products still appear in catalog search/list. Unresolved: Cart/checkout integration waits for the Customer cart/order endpoints; order cancellation in `SHIPPING` remains disallowed; revenue is excluded.

## Direction contract

THESIS: Treat Admin as a two-zone workbench: order processing gets the broad work area, catalog and customer state stay visible as supporting operations.

OWN-WORLD: Use the Bloomify palette from `DESIGN.md`: ink #171614 for the fixed navigation rail, white work surface, warm neutral support regions, burgundy accent #6B302F for the selected route and primary action, botanical #53634D for positive status. Use a quiet sans for controls and data; reserve Georgia for the Bloomify wordmark. Density is compact enough to scan a table without making rows crowded. Status stays textual.

STORY: Admin recognizes the current area in the rail, reads the order queue first, then checks product and account counts without losing navigation. Each status-changing control explains the next permitted action and reports the saved result.

FIRST VIEWPORT: At desktop, a 230px ink rail anchors the left edge. The white main canvas begins with breadcrumb and “Bàn điều hành”. Split the work region into a wide order-status queue on the left and stacked product/customer status summaries on the right. At mobile, collapse the rail to a compact horizontal menu and stack the same regions in that order.

FORM: Chosen option 3, “Bàn công việc hai vùng”; seed: eee7d7998a2484a6.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
