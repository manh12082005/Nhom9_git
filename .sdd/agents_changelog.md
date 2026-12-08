# Bloomify – Nhật ký cập nhật tài liệu

| Ngày | Thay đổi |
|---|---|
| 2026-12-04 | Dọn tài liệu tính năng và bối cảnh cũ; giữ tài liệu tập trung vào Bloomify. |
| 2026-12-04 | Tạo các spec Bloomify ban đầu cho duyệt sản phẩm, mua hàng/đơn hàng và quản trị. |
| 2026-12-04 | Viết lại bối cảnh chung và ràng buộc dựa trên React, Node.js/Express, MongoDB và Mongoose hiện có. |
| 2026-12-04 | Bổ sung PRD, hiến chương dự án và bảy spec theo lát cắt dọc trong `.sdd/features/`. |
| 2026-12-04 | Chuẩn hóa `.agents/AGENTS.md` với thứ tự đọc tài liệu, quy trình SDD, cấu trúc/lệnh hiện có, an toàn và tiêu chí hoàn thành. |
| 2026-12-04 | Việt hóa tài liệu Markdown trong `.sdd/`; giữ nguyên mã FR, tên feature, role và định danh kỹ thuật. |
| 2026-12-04 | Gỡ `00-foundation` khỏi danh sách feature; giữ phần thiết lập/model/seed là nền tảng dùng chung. |
| 2026-12-06 | Cập nhật FR-08: trang chi tiết hiển thị trạng thái hoa `Available`/`Unavailable` thay cho thông tin tồn kho. |
| 2026-12-06 | Quy định Admin bật/tắt trạng thái khả dụng; catalog khách chỉ hiển thị hoa Available, giỏ hàng và checkout xác thực trạng thái thay vì tồn kho cố định. |
| 2026-12-06 | Bổ sung quy ước code cho Frontend/Backend/API và cập nhật hướng dẫn agent về kiểm tra cấu trúc, tái sử dụng, phạm vi refactor và xử lý xung đột. |
| 2026-12-06 | Chuẩn hóa FR-10, FR-15, FR-17, FR-18 và các spec giỏ hàng, danh mục, checkout, Admin theo nghiệp vụ đã chốt; giữ các lựa chọn còn mở để nhóm xác nhận. |
| 2026-12-06 | Reorganized specifications into 12 `feat-*` features across four domains; refreshed the index and SDD references. |
| 2026-12-07 | Triển khai nền tảng category Admin: status ACTIVE/INACTIVE, migration backfill, API list/detail/create/update/status, public active categories và RBAC Bearer JWT; cập nhật seed và API response helpers. |
| 2026-12-07 | Triển khai Admin product/customer/order/dashboard API: product availability và catalog filtering, Customer ACTIVE/INACTIVE với chặn API, order transitions/cancellation metadata, dashboard counts; thêm safe projections và các migration scripts. |
| 2026-12-07 | Thêm Axios API client dùng Bearer token từ sessionStorage và service module cho category, product, customer, order, dashboard; cập nhật contracts và tasks hoàn thành. |
| 2026-12-07 | Thêm auth service/session context và route guard cho khu Admin; Customer status policy được chốt ACTIVE/INACTIVE và ghi vào spec, middleware/API. |
| 2026-12-07 | Cập nhật FR-16 trong requirements: Customer INACTIVE bị chặn login và API ngay, vẫn giữ lịch sử và tài khoản. |
| 2026-12-07 | Chốt FR-15 catalog policy A và JWT Bearer/sessionStorage với thời hạn 8 giờ; đồng bộ spec, requirements, auth contract và migration/runtime configuration. |
| 2026-12-07 | Triển khai catalog search/filter/sort và pagination theo query contract đã duyệt; cập nhật backend, CatalogPage, tests và SDD progress. |
| 2026-12-07 | Hoàn thiện plan/task `feat-customer-order` theo các quyết định checkout đã xác nhận; ghi contract/schema và giữ implementation BLOCKED tới khi Auth/Cart APIs, middleware và replica-set environment sẵn sàng. |
| 2026-12-07 | Tạo draft plan/task `feat-customer-cart`, ghi nhận quy tắc giá stale đã chốt, hiện trạng model/API và các cổng xác nhận quantity, persistence, concurrency, price-review storage và Auth dependency. |
| 2026-12-07 | Ghi nhận các quyết định Customer Cart: quantity tối đa 20, server-side không guest/merge/expiry, `reviewedPrice` server-owned, optimistic concurrency/409, add trùng cộng quantity; giữ implementation BLOCKED tới khi Auth middleware sẵn sàng. |
| 2026-12-07 | Xác minh điều kiện `feat-customer-order`: Auth middleware đã sẵn sàng nhưng Cart API chưa có và replica-set environment chưa được xác nhận; cập nhật trạng thái P009, giữ implementation Order BLOCKED. |
| 2026-12-07 | Triển khai `feat-auth-register`: thêm `plan.md`, `tasks.md`, API `POST /api/auth/register` (`backend/controllers/authController.js`, `backend/routes/authRoutes.js`, `backend/server.js`) và giao diện đăng ký (`frontend/src/services/authService.js`, `frontend/src/pages/RegisterPage.jsx`, `RegisterPage.css`, `frontend/src/App.jsx`, `frontend/src/index.css`). |
| 2026-12-07 | Cập nhật `frontend/index.html` theo `DESIGN.md` và nghiệm thu hoàn tất `T6` cho `feat-auth-register` (`POST /api/auth/register` với MongoDB, `npm run lint`, `npm run build`). |
| 2026-12-07 | Triển khai `feat-auth-session` (`T001`–`T010`, `T012`): thêm `backend/config/env.js`, cập nhật `backend/server.js` (CORS `credentials: true`), `backend/.env.example`, bổ sung `login`/`getCurrentSession`/`logout` dùng cookie `HttpOnly` + JWT `HS256` trong `authController.js` & `authRoutes.js`, tạo `AuthContext.jsx`/`AuthProvider.jsx`, `LoginPage.jsx`/`LoginPage.css`, cập nhật `authService.js` và `App.jsx`. |
| 2026-12-07 | Nghiệm thu hoàn tất `T011` cho `feat-auth-session`: xác minh trực tiếp `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` với MongoDB và cookie `HttpOnly`. |
| 2026-12-07 | Triển khai và nghiệm thu hoàn tất `feat-auth-access-control` (`T001`–`T009`): tạo `backend/middlewares/authMiddleware.js` (`authenticate`, `requireRole`, `verifyOrigin`, `isOwner`, `assertOwnership`, `findOwnedResource`), gắn `verifyOrigin` vào `backend/server.js`, đồng bộ format lỗi `{ message, error: { code } }` trong `authController.js`, gắn `authenticate` cho `GET /api/auth/me`, tạo `ProtectedRoute.jsx`, `ForbiddenPage.jsx`/`ForbiddenPage.css` và cập nhật guard tại `App.jsx`, `LoginPage.jsx`. |
| 2026-12-07 | Triển khai Cart Customer backend/API, Cart UI, add-to-cart và tests; T001–T011 đã có implementation/test evidence. Giữ checkout handoff T012–T013 BLOCKED tới khi `feat-customer-order` có thể triển khai; Order prerequisite Cart API đã hoàn tất, còn thiếu xác minh MongoDB replica set/transaction. |
| 2026-12-07 | Triển khai Customer Order checkout, idempotency/transaction, history/detail API và UI; backend 34/34 tests, frontend lint + 37/37 tests và production build đạt. Xác minh transaction commit/rollback trên replica set disposable. HTTP integration acceptance chưa hoàn tất; T014 Admin status lifecycle BLOCKED do dependency chưa sẵn sàng, T013/T016 còn mở. |
| 2026-12-07 | Sửa toàn bộ lỗi hợp nhất sau khi gộp `main` (`backend/package.json`, `backend/server.js`, `backend/models/Category.js`, `backend/seed.js`, `backend/controllers/authController.js`, `productController.js`, `orderController.js`), đồng bộ 2 chiều trạng thái `Category`/`Product` giữa Admin và Catalog/Cart/Order, thêm route `PATCH /api/orders/:orderId/cancel`, ghim `HS256` + check `User.status === "INACTIVE"`, và dọn 7 warning `oxlint` ở `frontend/` (`0 warnings, 0 errors`, `34/34` backend tests, `37/37` frontend tests). |
