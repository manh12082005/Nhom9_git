# Kế hoạch triển khai: Đăng nhập và xác minh đăng ký bằng Google (`feat-auth-google`)

**Ngữ cảnh Speckit**: `feat-auth-google` | **Ngày**: 2026-12-08 | **Đặc tả**: [spec.md](./spec.md)

**Đầu vào**: Đặc tả tính năng đã chốt, [requirements.md](../../../requirements.md) (`FR-19`, `FR-20`), mã nguồn as-built (`backend/models/User.js`, `backend/controllers/authController.js`, `backend/middlewares/authMiddleware.js`, `backend/config/env.js`, `frontend/src/services/authService.js`, `frontend/src/context/AuthProvider.jsx`, `frontend/src/pages/LoginPage.jsx`, `frontend/src/pages/RegisterPage.jsx`) và [DESIGN.md](../../../../DESIGN.md).

## Tóm tắt

Triển khai luồng đăng ký và đăng nhập bằng Google cho Customer thông qua `POST /api/auth/google`, dùng chung phiên cookie `HttpOnly` (`bloomify_token`, JWT `HS256`) và chuẩn lỗi `{ message, error: { code } }`:
- **Backend:** Mở rộng `User` model (`googleId` `select: false` + partial unique index `{$type: "string"}`, `emailVerified`, `password` bắt buộc có điều kiện, `comparePassword` chống timing attack bằng dummy hash); tạo `backend/services/googleAuthService.js` xác minh Google ID token (`google-auth-library@11.4.0`), phân biệt lỗi token (`401`) và lỗi mạng/JWKS Google (`500`), xử lý đăng nhập lặp lại theo `googleId` (`200`), tự động đồng bộ tài khoản email/mật khẩu cũ (`200`), trả `404 ACCOUNT_NOT_FOUND` kèm `email`/`fullName` khi `mode = "login"` và chưa có tài khoản, tạo mới khi `mode = "register"` (`201`), chặn `ADMIN` (`403 FORBIDDEN`), chặn `INACTIVE` (`403 ACCOUNT_UNAVAILABLE`), xử lý race `E11000`.
- **Frontend:** Tích hợp `@react-oauth/google@0.13.5` (nút Google chính thức `theme="outline"`, `size="large"`, `text="continue_with"`, `locale="vi"`), tạo component tái sử dụng `GoogleAuthSection` gắn vào `LoginPage` (`mode="login"`) và `RegisterPage` (`mode="register"`). Khi `LoginPage` nhận `404 ACCOUNT_NOT_FOUND`, điều hướng sang `/register` và điền sẵn Gmail (`email`) vào form đăng ký.

## Bối cảnh kỹ thuật

- **Ngôn ngữ/Phiên bản:** Node.js ≥22 (hiện tại v24, CommonJS backend); React 19 + JSX (ES modules frontend).
- **Phụ thuộc hiện có:** Express 5.3, Mongoose 9.13, `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv`; React 19, Vite 8, React Router DOM 7, Axios.
- **Phụ thuộc mới (đã kiểm tra npm ngày 2026-12-08, chờ duyệt cùng plan):**
  - Backend: `google-auth-library` ghim chính xác `11.4.0` (Node `>=22`, cập nhật `2026-12-08`).
  - Frontend: `@react-oauth/google` ghim chính xác `0.13.5` (peer `react >=16.8.0`, cập nhật `2026-04-08`).
- **Lưu trữ:** MongoDB — collection `users` qua [User.js](file:///c:/Users/hoang/Downloads/Nhom9_git/backend/models/User.js); không tạo collection mới, không cần script migration backfill `emailVerified`.
- **Kiểm thử:** `node --test` (backend, mock `verifyIdToken` không gọi Google thật), `vitest run` + `oxlint` + `vite build` (frontend).
- **Nền tảng đích:** React SPA + Express REST API (`withCredentials: true`).

## Kiểm tra Constitution

| Điều khoản | Tuân thủ | Ghi chú |
|---|---|---|
| Công nghệ nền tảng | ✅ | CommonJS backend, ES modules frontend; chỉ thêm 2 thư viện Google OAuth đã chốt và ghim phiên bản |
| Quy ước code | ✅ | `googleAuthService.js` (camelCase + `Service`), `GoogleAuthSection.jsx` (PascalCase) |
| Bảo mật & Riêng tư | ✅ | Verify ID token ở Backend; không tự động liên kết; không lưu Google token ở client/DB/log; `comparePassword` chạy dummy hash khi user không có mật khẩu |
| Giao diện & Tiếp cận | ✅ | Khung/divider/form xác nhận mật khẩu theo `DESIGN.md` (target ≥ 44px); ghi nhận ngoại lệ ~40px cho iframe nút Google chính thức |
| Hợp đồng dùng chung | ✅ | Dùng chung cookie `bloomify_token`, `verifyOrigin`, format `{ message, error: { code } }`, endpoint `/api/auth/google` |

## Hợp đồng API (`POST /api/auth/google`)

### Request
- **Headers:** `Content-Type: application/json` (qua `verifyOrigin` ở `/api`)
- **Body:** `{ "credential": "<google_id_token>", "mode": "login | register (mặc định login)" }`

### Thứ tự xử lý
1. `verifyOrigin` (`403 INVALID_ORIGIN` nếu `Origin` lạ).
2. Kiểm tra `credential` là chuỗi không rỗng (`400 VALIDATION_ERROR`).
3. Kiểm tra `GOOGLE_CLIENT_ID` đã cấu hình (`500 INTERNAL_ERROR` + log server).
4. Xác minh ID token bằng `OAuth2Client.verifyIdToken`:
   - Lỗi mạng/fetch JWKS công khai của Google → `500 INTERNAL_ERROR` + log server.
   - Token sai chữ ký / `aud` / `iss` / hết hạn / hỏng → `401 UNAUTHENTICATED` + log server.
5. Kiểm tra `payload.email` (thiếu → `400 VALIDATION_ERROR`) và `payload.email_verified === true` (khác `true` → `403 GOOGLE_EMAIL_NOT_VERIFIED`).
6. Chuẩn hóa `email = payload.email.trim().toLowerCase()`, `googleId = String(payload.sub)`.
7. Tra cứu `User.findOne({ googleId }).select("+googleId")` → nếu thấy thì kiểm tra `ADMIN` (`403 FORBIDDEN`), `INACTIVE`/role lạ (`403 ACCOUNT_UNAVAILABLE`), hợp lệ thì cấp cookie `bloomify_token` và trả `200`.
8. Nếu không thấy theo `googleId`, tra cứu `User.findOne({ email }).select("+googleId")`:
   - Kiểm tra `ADMIN` **trước** (`403 FORBIDDEN`), `INACTIVE`/role lạ (`403 ACCOUNT_UNAVAILABLE`).
   - Nếu `user.googleId` đã có và khác `googleId` → `409 ACCOUNT_CONFLICT`.
   - Nếu chưa có `user.googleId`: tự động gán `user.googleId = googleId`, `user.emailVerified = true`, `save()` (không ghi đè `fullName`), cấp cookie và trả `200`.
9. Nếu chưa có User nào:
   - Nếu `mode === "login"` (mặc định) → trả `404 ACCOUNT_NOT_FOUND` kèm `{ email, fullName }` (không tạo User).
   - Nếu `mode === "register"` → tạo `User` với `fullName` (fallback `name` → phần trước `@` → tối đa 100 ký tự → `< 2` ký tự dùng `"Khách hàng"`), `email`, `googleId`, `emailVerified: true`, `role: "CUSTOMER"` (không đặt `password`), cấp cookie và trả `201`.
10. Nếu bước tạo mới gặp MongoDB `E11000` (race condition) → tra lại theo `googleId` rồi theo `email` và áp lại đúng quy tắc bước 7–8.

### Response thành công (`201 Created` khi tạo mới / `200 OK` khi đăng nhập hoặc liên kết)
```json
{
  "message": "Đăng nhập thành công",
  "user": {
    "id": "...",
    "fullName": "...",
    "email": "...",
    "role": "CUSTOMER"
  }
}
```
*(Kèm `Set-Cookie: bloomify_token=...; HttpOnly; SameSite=Lax; Path=/`; không trả `googleId`, token Google, `password` hay `emailVerified`).*

## Cấu trúc dự án (file liên quan)

```text
backend/
├── package.json                         # Thêm google-auth-library: "11.4.0"
├── .env.example                         # Thêm GOOGLE_CLIENT_ID=
├── config/
│   └── env.js                           # Export googleClientId trong getAuthConfig()
├── models/
│   └── User.js                          # Thêm googleId (partial unique index, select: false), emailVerified, password có điều kiện, dummy hash comparePassword
├── services/
│   └── googleAuthService.js             # Xác minh ID token, chuẩn hóa tên, luồng tạo mới / đăng nhập / liên kết + xử lý E11000
├── controllers/
│   └── authController.js                # Bổ sung loginWithGoogle dùng chung helper cấp cookie phiên
├── routes/
│   └── authRoutes.js                    # Gắn POST /google → loginWithGoogle
└── test/
    └── googleAuthService.test.js        # Unit/integration test mock verifyIdToken cho toàn bộ nhánh SC-GGL-006

frontend/
├── package.json                         # Thêm @react-oauth/google: "0.13.5"
├── .env.example                         # Placeholder VITE_API_URL, VITE_GOOGLE_CLIENT_ID
└── src/
    ├── App.jsx                          # Bọc GoogleOAuthProvider có điều kiện theo VITE_GOOGLE_CLIENT_ID
    ├── services/
    │   └── authService.js               # Bổ sung authenticateWithGoogle({ credential, password })
    ├── context/
    │   └── AuthProvider.jsx             # Bổ sung loginWithGoogle cập nhật state user
    ├── components/
    │   ├── GoogleAuthSection.jsx        # Nút Google + divider + form xác nhận mật khẩu liên kết + guard isSubmitting
    │   ├── GoogleAuthSection.css        # Style theo DESIGN.md
    │   └── GoogleAuthSection.test.jsx   # Test luồng Google login/signup, 409 linking, 403 Admin, xóa credential
    └── pages/
        ├── LoginPage.jsx                # Nhúng GoogleAuthSection
        └── RegisterPage.jsx             # Nhúng GoogleAuthSection
```

## Sơ đồ luồng xử lý chính

```text
LoginPage / RegisterPage
  → Người dùng bấm nút Google chính thức (iframe @react-oauth/google)
  → onSuccess({ credential }) [bỏ qua nếu isSubmitting === true]
  → AuthProvider.loginWithGoogle({ credential })
  → POST /api/auth/google [withCredentials: true]
  → verifyOrigin → authController.loginWithGoogle → googleAuthService.authenticateWithGoogle
      ├── Verify ID token (401 token lỗi / 500 lỗi JWKS hoặc thiếu env)
      ├── email_verified !== true → 403 GOOGLE_EMAIL_NOT_VERIFIED
      ├── Tìm theo googleId → kiểm tra ADMIN (403) / INACTIVE (403) → 200 + Set-Cookie
      ├── Tìm theo email → kiểm tra ADMIN (403) / INACTIVE (403)
      │     ├── googleId khác → 409 ACCOUNT_CONFLICT
      │     ├── chưa có googleId & thiếu password → 409 ACCOUNT_LINK_REQUIRED
      │     └── chưa có googleId & có password → verify (401 nếu sai) → gắn googleId + emailVerified=true → 200 + Set-Cookie
      └── Chưa có User → tạo Customer (emailVerified=true, không password) → 201 + Set-Cookie (xử lý E11000 nếu race)

Khi Frontend nhận 409 ACCOUNT_LINK_REQUIRED:
  → Lưu credential tạm vào React state (pendingCredential)
  → Hiển thị form nhập mật khẩu hiện tại + nút Xác nhận liên kết / Hủy
  → Gửi lại POST /api/auth/google với { credential: pendingCredential, password }
  → Thành công / Hủy / Unmount → xóa sạch pendingCredential khỏi state
```
