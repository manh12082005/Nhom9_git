# Kế hoạch triển khai: Hồ sơ tài khoản khách hàng (`feat-customer-profile`)

**Ngữ cảnh Speckit**: `feat-customer-profile` | **Ngày**: 2026-12-13 | **Đặc tả**: [spec.md](./spec.md)

**Đầu vào**: Đặc tả tính năng [spec.md](./spec.md), [requirements.md](../../../requirements.md) (`FR-21`), mã nguồn as-built (`backend/models/User.js`, `backend/middlewares/authMiddleware.js`, `backend/server.js`, `frontend/src/App.jsx`, `frontend/src/context/AuthProvider.jsx`, `frontend/src/pages/CheckoutPage.jsx`) và [DESIGN.md](../../../../DESIGN.md).

## Tóm tắt

Triển khai lát cắt dọc hồ sơ tài khoản cho `CUSTOMER`:
- **Backend:** Tạo `backend/services/accountService.js`, `backend/controllers/accountController.js`, `backend/routes/accountRoutes.js` và mount `/api/account` trong `backend/server.js` (bảo vệ bởi `verifyOrigin` + `authenticate` + `requireRole("CUSTOMER")`), gồm 3 endpoint `GET /api/account/profile`, `PATCH /api/account/profile`, `PATCH /api/account/password`.
- **Frontend:** Tạo `frontend/src/services/accountService.js`, trang `AccountProfilePage.jsx` + `AccountProfilePage.css` theo chuẩn `DESIGN.md`, thay `SessionOverviewPage` tại `/account` và đưa `/account` vào bên trong `CatalogLayout` tại `App.jsx`; bổ sung tự điền thông tin giao hàng vào `CheckoutPage.jsx` khi ô đang trống.
- **Kiểm thử:** `backend/test/accountService.test.js` (`node --test`) và `frontend/src/pages/AccountProfilePage.test.jsx` (`vitest run`).

## Bối cảnh kỹ thuật

- **Ngôn ngữ/Phiên bản:** Node.js ≥22 (CommonJS backend); React 19 + JSX (ES modules frontend).
- **Phụ thuộc chính:** Dùng 100% thư viện sẵn có trong `package.json` (Express 5, Mongoose 9, `bcryptjs`, React 19, Vite 8, React Router DOM 7, Axios). Không thêm package mới.
- **Lưu trữ:** MongoDB — collection `users` qua [User.js](file:///c:/Users/hoang/Downloads/Nhom9_git/backend/models/User.js) (không đổi schema).
- **Kiểm thử:** `node --test` (backend), `oxlint` + `vite build` + `vitest run` (frontend).
- **Nền tảng đích:** React SPA + Express REST API (`withCredentials: true`).

## Kiểm tra Constitution

| Điều khoản | Tuân thủ | Ghi chú |
|---|---|---|
| Công nghệ nền tảng | ✅ | CommonJS backend, ES modules frontend, không thêm thư viện mới |
| Quy ước code | ✅ | `accountService.js`, `accountController.js`, `accountRoutes.js`, `AccountProfilePage.jsx` |
| Bảo mật & Quyền sở hữu | ✅ | `authenticate` + `requireRole("CUSTOMER")`; luôn truy vấn theo `req.user.id`; whitelist trường cập nhật; không trả `password`/`googleId` |
| Giao diện & Tiếp cận | ✅ | Tuân thủ `DESIGN.md`: nền `#FFFFFF`, `#171614`, nút/input ≥ 44px, semantic HTML, `aria-*`, responsive |
| Hợp đồng dùng chung | ✅ | Format lỗi `{ message, error: { code }, errors? }`; rule mật khẩu `8–64` ký tự / `≤ 72` byte khớp `feat-auth-register` |

## Hợp đồng API

Tất cả endpoint dưới `/api/account` đều đi qua `verifyOrigin` (ở `/api`), `authenticate`, và `requireRole("CUSTOMER")`.

### 1. `GET /api/account/profile`
- **Query:** `User.findById(req.user.id).select("_id fullName email phone address role createdAt password +googleId")`.
- **Response `200 OK`:**
  ```json
  {
    "user": {
      "id": "...",
      "fullName": "Nguyen Van A",
      "email": "a@example.com",
      "phone": "0912345678",
      "address": "123 Pho Hue, Ha Noi",
      "role": "CUSTOMER",
      "createdAt": "2026-12-07T00:00:00.000Z",
      "hasPassword": true,
      "hasGoogleLinked": false
    }
  }
  ```

### 2. `PATCH /api/account/profile`
- **Request:** `{ "fullName": "...", "phone": "...", "address": "..." }` (bỏ qua mọi trường khác).
- **Validation:**
  - `fullName`: bắt buộc, string, `trim()`, độ dài `2–100` ký tự (Unicode).
  - `phone`: tùy chọn (default `""`), string, `trim()`; nếu không rỗng phải `8–30` ký tự.
  - `address`: tùy chọn (default `""`), string, `trim()`; nếu không rỗng phải `5–300` ký tự.
- **Response `200 OK`:** `{ "message": "Đã cập nhật thông tin tài khoản.", "user": { ...safeProfile } }`.
- **Lỗi `400 Bad Request`:** `{ "message": "Thông tin tài khoản không hợp lệ.", "error": { "code": "VALIDATION_ERROR" }, "errors": { ... } }`.

### 3. `PATCH /api/account/password`
- **Request:** `{ "currentPassword": "...", "newPassword": "..." }`.
- **Xử lý:**
  1. Nạp `User.findById(req.user.id).select("+googleId")`.
  2. Nếu `!user.password` → `400 PASSWORD_NOT_SET` `"Tài khoản Google chưa thiết lập mật khẩu. Vui lòng tiếp tục đăng nhập bằng Google."`.
  3. Validate `currentPassword` (không rỗng) và `newPassword` (`8–64` ký tự Unicode, `Buffer.byteLength <= 72`) → `400 VALIDATION_ERROR` kèm `errors`.
  4. Kiểm tra `await user.comparePassword(currentPassword)` → sai trả `401 INVALID_CREDENTIALS` `"Mật khẩu hiện tại không đúng."`.
  5. Nếu `newPassword === currentPassword` → `400 VALIDATION_ERROR` `"Mật khẩu mới phải khác mật khẩu hiện tại."`.
  6. Gán `user.password = newPassword`, `await user.save()` (hook `pre("save")` tự băm bằng bcryptjs).
- **Response `200 OK`:** `{ "message": "Đổi mật khẩu thành công." }`.

## Cấu trúc dự án (file liên quan)

```text
backend/
├── services/
│   └── accountService.js               # getCustomerProfile, updateCustomerProfile, changeCustomerPassword
├── controllers/
│   └── accountController.js            # getProfile, updateProfile, changePassword
├── routes/
│   └── accountRoutes.js                # GET /profile, PATCH /profile, PATCH /password
├── server.js                           # Mount app.use("/api/account", accountRoutes)
└── test/
    └── accountService.test.js          # Unit tests cho profile, validation, whitelist, đổi mật khẩu

frontend/
└── src/
    ├── services/
    │   └── accountService.js           # fetchAccountProfile, updateAccountProfile, changeAccountPassword
    ├── context/
    │   └── AuthProvider.jsx            # Bổ sung updateUser(nextUser) để đồng bộ tên sau khi sửa hồ sơ
    ├── pages/
    │   ├── AccountProfilePage.jsx      # Trang hồ sơ 2 cột (Thông tin cá nhân / Bảo mật / Đơn hàng / Đăng xuất)
    │   ├── AccountProfilePage.css      # Style theo DESIGN.md
    │   ├── AccountProfilePage.test.jsx # Test tải hồ sơ, lưu hồ sơ, đổi mật khẩu, tài khoản Google, đăng xuất
    │   └── CheckoutPage.jsx            # Prefill recipientName, recipientPhone, shippingAddress khi ô còn trống
    └── App.jsx                         # Đưa /account vào CatalogLayout và dùng AccountProfilePage
```

## Sơ đồ luồng xử lý chính

```text
AccountProfilePage (/account trong CatalogLayout)
  → mount → fetchAccountProfile() → GET /api/account/profile [cookie]
  → authenticate → requireRole('CUSTOMER') → accountController.getProfile → accountService.getCustomerProfile
  → Hiển thị cột trái (monogram, tên, email, menu, Đăng xuất) + cột phải (tab Thông tin cá nhân / Bảo mật)

Lưu thông tin cá nhân:
  → submit → updateAccountProfile({ fullName, phone, address }) → PATCH /api/account/profile
  → validate whitelist → lưu DB → trả 200 { message, user }
  → AuthProvider cập nhật state user (fullName mới) → báo thành công inline

Đổi mật khẩu (chỉ hiện khi hasPassword === true):
  → submit → changeAccountPassword({ currentPassword, newPassword }) → PATCH /api/account/password
  → verify currentPassword → validate newPassword (8–64 ký tự, ≤ 72 byte, khác mật khẩu cũ)
  → lưu hash mới → trả 200 { message } → reset form mật khẩu & báo thành công

CheckoutPage (/checkout):
  → mount → fetchAccountProfile() (best-effort, lỗi không chặn checkout)
  → chỉ điền recipientName / recipientPhone / shippingAddress cho những ô đang còn rỗng
```
