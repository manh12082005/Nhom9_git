---
description: "Danh sách công việc triển khai Đăng nhập và phiên Customer/Admin (feat-auth-session)"
---

# Công việc: Đăng nhập và phiên Customer/Admin (`feat-auth-session`)

**Đầu vào**: [spec.md](./spec.md), [plan.md](./plan.md)

**Điều kiện tiên quyết**: `User` model (`backend/models/User.js`) và endpoint đăng ký (`POST /api/auth/register`) đã hoạt động; biến môi trường `JWT_SECRET` có độ dài tối thiểu 32 byte UTF-8.

## Giai đoạn 1: Thiết lập & Cấu hình bảo mật

- [x] **T001** Tạo `backend/config/env.js` kiểm tra `JWT_SECRET` tồn tại và đủ tối thiểu 32 byte UTF-8 (thiếu thì báo lỗi và thoát tiến trình), đồng thời export cấu hình thời hạn token (`JWT_EXPIRES_IN_CUSTOMER`, `JWT_EXPIRES_IN_ADMIN`) và `CLIENT_URL`.
- [x] **T002** Cập nhật `backend/server.js`: gọi kiểm tra cấu hình `env.js` khi khởi động và cấu hình `cors({ origin: CLIENT_URL, credentials: true })` để hỗ trợ cookie `HttpOnly`. Cập nhật `backend/.env.example` với các biến mẫu mới (`CLIENT_URL`, `JWT_EXPIRES_IN_CUSTOMER`, `JWT_EXPIRES_IN_ADMIN`).

---

## Giai đoạn 2: Backend API Phiên đăng nhập (`login`, `me`, `logout`)

- [x] **T003** [US1] Triển khai `login(req, res)` trong `backend/controllers/authController.js`:
  - Kiểm tra input `email`, `password` (400 nếu thiếu/sai định dạng).
  - Tìm `User` theo `email` đã chuẩn hóa và xác minh mật khẩu bằng `user.comparePassword(password)`; trả `401` với thông báo chung `"Email hoặc mật khẩu không đúng"` cho cả trường hợp sai email hoặc sai mật khẩu.
  - Kiểm tra `role` thuộc `["CUSTOMER", "ADMIN"]`; nếu ngoài danh sách này thì log server và trả `403` `ACCOUNT_UNAVAILABLE`.
  - Ký JWT `HS256` với claims `sub`, `role`, `iat`, `exp` (7 ngày cho `CUSTOMER`, 8 giờ cho `ADMIN`) và gắn cookie `HttpOnly` `bloomify_token`; trả `200` gồm `message` và `user` (không có password/hash/token).
- [x] **T004** [US1] Triển khai `getCurrentSession(req, res)` và `logout(req, res)` trong `backend/controllers/authController.js`:
  - Parse cookie `bloomify_token` từ `req.headers.cookie`, verify bằng `jwt.verify` với `algorithms: ["HS256"]`, truy vấn user (không lấy `password`) và kiểm tra role hợp lệ; trả `200` `{ user }` hoặc `401`.
  - `logout`: gọi `res.clearCookie("bloomify_token", ...)` với cùng cookie options và trả `200`.
- [x] **T005** Gắn routes `POST /login`, `POST /logout`, `GET /me` trong `backend/routes/authRoutes.js`.

---

## Giai đoạn 3: Frontend Service & Quản lý trạng thái phiên

- [x] **T006** Cập nhật `frontend/src/services/authService.js`: cấu hình `withCredentials: true` trên Axios client; bổ sung `loginUser({ email, password })`, `logoutUser()`, và `fetchCurrentUser()`.
- [x] **T007** Tạo `frontend/src/context/AuthContext.jsx` và `frontend/src/context/AuthProvider.jsx`:
  - Lưu `user`, `isLoadingSession`, cung cấp `login`, `logout`, `refreshSession`.
  - Khi mount tự gọi `fetchCurrentUser()` để khôi phục phiên từ cookie `HttpOnly` (nếu `401` thì đặt `user = null`).

---

## Giai đoạn 4: Giao diện Đăng nhập & Điều hướng theo vai trò

- [x] **T008** [US1] Xây dựng `frontend/src/pages/LoginPage.jsx` và `frontend/src/pages/LoginPage.css` tuân thủ `DESIGN.md`:
  - Bố cục form tối giản, bảng màu `#FFFFFF` / `#171614` / `#E5E2DD` / `#A52D2D` / `#53634D`, nút tối thiểu `44px`, hỗ trợ bàn phím và `aria-*`.
  - Đọc `location.state?.message` và `location.state?.email` từ `RegisterPage` để hiển thị banner thành công và điền sẵn email.
  - Khóa nút submit khi đang gửi (`isSubmitting`) chống double-submit; hiển thị lỗi inline/alert rõ ràng mà không tạo phiên giả.
  - Khi đăng nhập thành công: điều hướng `ADMIN` → `/admin`, `CUSTOMER` → `/`.
- [x] **T009** Cập nhật `frontend/src/App.jsx`:
  - Bọc ứng dụng trong `AuthProvider`.
  - Thay `LoginPlaceholderPage` bằng `LoginPage` tại `/login`.
  - Bổ sung màn hình tạm tại `/` và `/admin` hiển thị trạng thái đang đăng nhập (tên, role) kèm nút **Đăng xuất** (hoặc link Đăng nhập/Đăng ký nếu chưa đăng nhập) để nghiệm thu đầy đủ luồng login → session → logout.

---

## Giai đoạn 5: Kiểm tra & Nghiệm thu lát cắt dọc

- [x] **T010** Chạy `npm run lint` và `npm run build` tại `frontend/`, kiểm tra cú pháp Backend.
- [x] **T011** Kiểm tra tích hợp API & UI theo `SC-SES-001` → `SC-SES-003`:
  - Login Customer & Admin thành công nhận cookie `HttpOnly` (không lộ token ra JS/response body, không trả password/hash).
  - Login sai email hoặc sai mật khẩu trả `401` với thông báo giống nhau.
  - `GET /api/auth/me` trả đúng user khi có cookie hợp lệ và trả `401` khi thiếu/hết hạn/logout.
  - `POST /api/auth/logout` xóa cookie và Frontend xóa state user.
- [x] **T012** Cập nhật checkbox hoàn thành trong `tasks.md`, ghi `.sdd/agents_changelog.md` và `.sdd/shared_context.md`.

---

## Ma trận FR ↔ Task

| FR | Task(s) | Ghi chú |
|---|---|---|
| FR-SES-001 | T003, T006, T008 | Gửi thông tin đăng nhập qua form & API |
| FR-SES-002 | T001, T003, T005 | Cấp JWT HS256 trong cookie `HttpOnly` khi hợp lệ; từ chối 401/403 khi sai/role hỏng |
| FR-SES-003 | T004, T006, T007, T009 | Thao tác đăng xuất xóa cookie & state |
| NFR-SES-001 | T003, T004 | Không trả password/hash; token chỉ nằm trong cookie `HttpOnly` |
| NFR-SES-003 | T008 | Form hỗ trợ bàn phím, nhãn và thông báo lỗi theo `DESIGN.md` |
