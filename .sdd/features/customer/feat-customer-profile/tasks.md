---
description: "Danh sách công việc triển khai Hồ sơ tài khoản khách hàng (feat-customer-profile)"
---

# Công việc: Hồ sơ tài khoản khách hàng (`feat-customer-profile`)

**Đầu vào**: [spec.md](./spec.md), [plan.md](./plan.md)

**Điều kiện tiên quyết**: `feat-auth-session`, `feat-auth-access-control`, `feat-auth-google` và `feat-customer-order` (`CheckoutPage`) đã hoạt động.

## Giai đoạn 1: Backend Service, Controller & Route Hồ sơ

- [x] **T001** [US1, US2] Tạo `backend/services/accountService.js`:
  - `AccountServiceError(statusCode, code, message, errors)`.
  - `getCustomerProfile(userId, deps)`: trả safe DTO gồm `id`, `fullName`, `email`, `phone`, `address`, `role`, `createdAt`, `hasPassword`, `hasGoogleLinked` (không lộ `password`/`googleId`).
  - `updateCustomerProfile(userId, payload, deps)`: chỉ nhận whitelist `fullName` (2–100 ký tự Unicode), `phone` (rỗng hoặc 8–30 ký tự), `address` (rỗng hoặc 5–300 ký tự); bỏ qua field ngoài danh sách; lưu DB và trả safe DTO mới.
  - `changeCustomerPassword(userId, { currentPassword, newPassword }, deps)`: chặn tài khoản không có mật khẩu (`400 PASSWORD_NOT_SET`), kiểm tra mật khẩu hiện tại (`401 INVALID_CREDENTIALS`), kiểm tra mật khẩu mới (`8–64` ký tự Unicode, `≤ 72` byte UTF-8, khác mật khẩu cũ → `400 VALIDATION_ERROR`), lưu qua `user.save()`.
- [x] **T002** [US1, US2] Tạo `backend/controllers/accountController.js` và `backend/routes/accountRoutes.js`:
  - Handlers `getProfile`, `updateProfile`, `changePassword` trả lỗi đúng format `{ message, error: { code }, errors? }`.
  - Gắn `authenticate` và `requireRole("CUSTOMER")` cho toàn bộ router `/api/account` và mount `app.use("/api/account", accountRoutes)` trong `backend/server.js`.
- [x] **T003** Viết unit test `backend/test/accountService.test.js` kiểm tra: đọc hồ sơ không lộ `password`/`googleId`, cập nhật hợp lệ & bỏ qua `role`/`email`, lỗi validation (`fullName`, `phone`, `address`), đổi mật khẩu thành công/sai mật khẩu cũ/trùng mật khẩu cũ/vượt 72 byte UTF-8/tài khoản Google `PASSWORD_NOT_SET`.

---

## Giai đoạn 2: Frontend Service & Giao diện `AccountProfilePage`

- [x] **T004** Tạo `frontend/src/services/accountService.js` (`fetchAccountProfile`, `updateAccountProfile`, `changeAccountPassword` dùng `withCredentials: true`) và bổ sung `updateUser` trong `frontend/src/context/AuthProvider.jsx`.
- [x] **T005** [US1, US2] Tạo `frontend/src/pages/AccountProfilePage.jsx` và `AccountProfilePage.css` tuân thủ `DESIGN.md`:
  - Bố cục 2 cột desktop / 1 cột mobile trong vùng đọc gọn; nền `#FFFFFF`, `#171614`, `#E5E2DD`, `#6B302F`, `#53634D`, `#A52D2D`.
  - Cột trái: monogram chữ cái đầu, họ tên, email, ngày tham gia, điều hướng "Thông tin cá nhân" / "Bảo mật" / "Đơn hàng của tôi" (`/orders`) và nút **Đăng xuất** (≥ 44px).
  - Tab Thông tin cá nhân: Email read-only, form `fullName`/`phone`/`address`, trạng thái phương thức đăng nhập (`hasPassword`/`hasGoogleLinked`), nút "Lưu thay đổi" (chống double-submit, disable khi chưa đổi), lỗi từng trường + `aria-*`.
  - Tab Bảo mật: form đổi mật khẩu (mật khẩu hiện tại, mật khẩu mới, xác nhận mật khẩu mới) cho tài khoản `hasPassword = true`; hiển thị ghi chú rõ ràng cho tài khoản chỉ đăng nhập Google (`hasPassword = false`).
- [x] **T006** Cập nhật `frontend/src/App.jsx`: đưa `/account` vào bên trong `CatalogLayout` (giữ `ProtectedRoute allowedRoles={["CUSTOMER"]}`), dùng `AccountProfilePage` và dọn `SessionOverviewPage` không còn dùng.

---

## Giai đoạn 3: Tích hợp Prefill Checkout & Tests Frontend

- [x] **T007** [US3] Cập nhật `frontend/src/pages/CheckoutPage.jsx`: tải hồ sơ Customer khi mount (`fetchAccountProfile`, best-effort không chặn checkout nếu lỗi) và tự điền sẵn `recipientName`, `recipientPhone`, `shippingAddress` chỉ cho các ô đang còn trống.
- [x] **T008** Viết test Frontend `frontend/src/pages/AccountProfilePage.test.jsx` kiểm tra tải & hiển thị hồ sơ, cập nhật thông tin cá nhân, đổi mật khẩu, giao diện tài khoản chỉ Google và đăng xuất; đảm bảo `CheckoutPage.test.jsx` vẫn pass.

---

## Giai đoạn 4: Kiểm tra & Nghiệm thu lát cắt dọc

- [x] **T009** Chạy `node -c` toàn bộ `backend/` và `cd backend; npm test`.
- [x] **T010** Chạy `cd frontend; npm run lint`, `npm run build` và `npm test`.
- [x] **T011** Cập nhật checkbox hoàn thành trong `tasks.md`, ghi `.sdd/agents_changelog.md` và `.sdd/shared_context.md`.

---

## Ma trận FR ↔ Task

| FR | Task(s) | Ghi chú |
|---|---|---|
| FR-21 / FR-PRF-001 | T001, T002, T004, T005 | Xem hồ sơ tài khoản Customer an toàn |
| FR-21 / FR-PRF-002 | T001, T002, T003, T005 | Cập nhật `fullName`, `phone`, `address` (whitelist) |
| FR-21 / FR-PRF-003 | T001, T002, T003, T005 | Đổi mật khẩu cho tài khoản có mật khẩu; chặn Google-only (`PASSWORD_NOT_SET`) |
| FR-PRF-004 | T001, T002, T003 | Chuẩn lỗi `{ message, error: { code }, errors? }` |
| FR-PRF-005 | T005, T006, T008 | `AccountProfilePage` trong `CatalogLayout` theo `DESIGN.md` |
| FR-PRF-006 | T007, T008 | Prefill `CheckoutPage` từ hồ sơ khi ô đang trống |
