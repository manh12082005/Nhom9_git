# Kế hoạch triển khai: Xác minh OTP qua Email cho Đăng ký và Quên mật khẩu (`feat-auth-otp`)

**Ngữ cảnh Speckit**: `feat-auth-otp` | **Ngày**: 2026-12-15 | **Đặc tả**: [spec.md](./spec.md)

**Đầu vào**: Đặc tả tính năng đã chốt, [requirements.md](../../../requirements.md) (`FR-22`, `FR-23`), mã nguồn as-built (`backend/config/env.js`, `backend/models/User.js`, `backend/controllers/authController.js`, `backend/routes/authRoutes.js`, `backend/middlewares/authMiddleware.js`, `frontend/src/services/authService.js`, `frontend/src/pages/RegisterPage.jsx`, `frontend/src/pages/LoginPage.jsx`, `frontend/src/App.jsx`) và [DESIGN.md](../../../../DESIGN.md).

## Tóm tắt

Triển khai cơ chế xác minh OTP 6 chữ số qua Email (SMTP bằng `nodemailer@10.6.7`) cho hai luồng xác thực Customer dưới `/api/auth/*`:
- **Đăng ký 3 bước (`FR-22`):** Nhập email & gửi OTP (`POST /api/auth/register/send-otp`) → nhập mã OTP 6 số & xác minh (`POST /api/auth/register/verify-otp` trả `verificationToken`) → nhập họ tên, số điện thoại tùy chọn, mật khẩu & tạo tài khoản (`POST /api/auth/register` tiêu thụ `verificationToken` một lần, lưu `User` với `role = CUSTOMER` và `emailVerified = true`).
- **Quên mật khẩu 3 bước (`FR-23`):** Nhập email (`POST /api/auth/forgot-password/send-otp`, luôn trả `200` chống dò email; chỉ gửi mail cho `CUSTOMER` `ACTIVE`, kể cả tài khoản Google chưa có mật khẩu; chặn `ADMIN`) → xác minh OTP (`POST /api/auth/forgot-password/verify-otp` trả `resetToken`) → đặt mật khẩu mới (`POST /api/auth/forgot-password/reset` tiêu thụ `resetToken` một lần và lưu mật khẩu băm mới).

## Bối cảnh kỹ thuật

- **Ngôn ngữ/Phiên bản:** Node.js ≥20 (hiện tại v24, CommonJS backend); React 19 + JSX (ES modules frontend).
- **Phụ thuộc hiện có:** Express 5.3, Mongoose 9.13, `bcryptjs`, `jsonwebtoken`, `google-auth-library@11.4.0`, `cors`, `dotenv`, Node `crypto` built-in; React 19, Vite 8, React Router DOM 7, Axios.
- **Phụ thuộc mới (chờ duyệt cùng plan):**
  - Backend: `nodemailer` ghim chính xác **`10.6.7`** (`engines.node >= 20.0.0`, kiểm tra npm ngày 2026-12-15).
  - Frontend: **không** thêm thư viện mới.
- **Lưu trữ:** MongoDB — collection mới `otpcodes` qua `backend/models/OtpCode.js` (có MongoDB TTL index trên `cleanupAt` tự dọn sau 60 phút), tái sử dụng nguyên trạng collection `users` qua [User.js](file:///c:/Users/hoang/Downloads/Nhom9_git/backend/models/User.js).
- **Kiểm thử:** `node --test` (backend, mock email transporter không gửi email thật), `vitest run` + `oxlint` + `vite build` (frontend).
- **Nền tảng đích:** React SPA + Express REST API (`withCredentials: true`, qua `verifyOrigin`).

## Kiểm tra Constitution

| Điều khoản | Tuân thủ | Ghi chú |
|---|---|---|
| Công nghệ nền tảng | ✅ | CommonJS backend, ES modules frontend; chỉ thêm duy nhất `nodemailer@10.6.7` đã chốt |
| Quy ước code | ✅ | `OtpCode.js`, `emailService.js`, `otpService.js`, `ForgotPasswordPage.jsx`, `ForgotPasswordPage.css` |
| Bảo mật & Riêng tư | ✅ | OTP sinh bằng `crypto.randomInt`, chỉ lưu hash SHA-256 + salt, so sánh `crypto.timingSafeEqual`; token dùng 1 lần atomic; chống dò email ở Quên mật khẩu; chặn `ADMIN`; không log OTP/mật khẩu/SMTP |
| Giao diện & Tiếp cận | ✅ | Tuân thủ `DESIGN.md` (`#FFFFFF`, `#171614`, `#E5E2DD`, `#A52D2D`, `#53634D`, nút/input ≥ 44px, `role="alert"` / `role="status"`, bàn phím & mobile) |
| Hợp đồng dùng chung | ✅ | Tiền tố `/api/auth/*`, qua `verifyOrigin`, format lỗi `{ message, error: { code }, errors?, retryAfterSeconds? }` |

## Thiết kế dữ liệu (`backend/models/OtpCode.js`)

```js
{
  email: { type: String, required: true, lowercase: true, trim: true },
  purpose: { type: String, enum: ["REGISTER", "RESET_PASSWORD"], required: true },
  codeHash: { type: String, required: true, select: false },
  codeSalt: { type: String, required: true, select: false },
  attempts: { type: Number, default: 0 },
  maxAttempts: { type: Number, default: 5 },
  expiresAt: { type: Date, required: true },               // now + 5 phút (hiệu lực mã OTP)
  consumedAt: { type: Date, default: null },               // thời điểm xác minh OTP thành công
  invalidatedAt: { type: Date, default: null },            // bị thay thế bởi mã mới hoặc quá số lần sai
  actionTokenHash: { type: String, default: null, select: false },
  actionTokenExpiresAt: { type: Date, default: null },     // now + 10 phút sau khi verify OTP
  actionTokenConsumedAt: { type: Date, default: null },    // tiêu thụ atomic ở bước tạo TK / đặt mật khẩu
  cleanupAt: { type: Date, required: true }                // now + 60 phút (TTL index để giữ đếm giới hạn giờ)
}
```
- **Indexes:**
  - `{ email: 1, purpose: 1, createdAt: -1 }` — tra cứu mã mới nhất, kiểm tra cooldown 60 giây và đếm giới hạn 5 lần/giờ.
  - `{ cleanupAt: 1 }` với `{ expireAfterSeconds: 0 }` — MongoDB tự dọn bản ghi cũ sau 60 phút.
  - `{ actionTokenHash: 1 }` (sparse) — tra cứu atomic token ở bước 3.

## Cấu hình môi trường (`backend/config/env.js` & `backend/.env.example`)

Thêm hàm `getSmtpConfig()` trong `backend/config/env.js` đọc từ biến môi trường (chỉ thêm placeholder vào `backend/.env.example`, tuyệt đối không đọc/in `.env`):
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
```
*(Nếu `SMTP_FROM` để trống, mặc định `"Bloomify <${SMTP_USER}>"`.)*

## Hợp đồng API (`/api/auth/*`)

Mọi endpoint dưới đây đều nằm sau `verifyOrigin` (`403 INVALID_ORIGIN` nếu `Origin` lạ).

### 1. `POST /api/auth/register/send-otp`
- **Request:** `{ "email": "user@example.com" }`
- **Xử lý:**
  1. Chuẩn hóa & kiểm tra email hợp lệ (`400 VALIDATION_ERROR`).
  2. Kiểm tra `User.findOne({ email })` → nếu đã tồn tại trả `409 EMAIL_EXISTS`.
  3. Kiểm tra cooldown 60s và giới hạn 5 lần/giờ cho `(email, "REGISTER")` → nếu vượt trả `429 OTP_RATE_LIMITED` kèm `retryAfterSeconds`.
  4. Vô hiệu hóa mã cũ đang mở, sinh mã 6 chữ số + salt + hash, lưu `OtpCode` (`expiresAt = +5m`, `cleanupAt = +60m`), gửi email. Nếu gửi email thất bại → xóa bản ghi `OtpCode` vừa tạo và trả `500 INTERNAL_ERROR`.
- **Response `200 OK`:**
  ```json
  {
    "message": "Mã OTP đã được gửi đến email của bạn.",
    "email": "user@example.com",
    "expiresInSeconds": 300,
    "resendCooldownSeconds": 60
  }
  ```

### 2. `POST /api/auth/register/verify-otp`
- **Request:** `{ "email": "user@example.com", "otp": "123456" }`
- **Xử lý:**
  1. Kiểm tra định dạng email và `otp` đúng 6 chữ số (`400 VALIDATION_ERROR`).
  2. Tìm bản ghi `OtpCode` mới nhất của `(email, "REGISTER")` chưa `consumedAt`, chưa `invalidatedAt`.
  3. Không thấy hoặc `expiresAt <= now` → `400 OTP_EXPIRED`.
  4. `attempts >= maxAttempts` → đặt `invalidatedAt = now`, trả `429 OTP_MAX_ATTEMPTS`.
  5. So sánh hash bằng `crypto.timingSafeEqual`:
     - Sai: tăng `attempts`; nếu đạt 5 đặt `invalidatedAt = now` & trả `429 OTP_MAX_ATTEMPTS`, ngược lại trả `400 OTP_INVALID` kèm `remainingAttempts`.
     - Đúng: sinh `verificationToken = crypto.randomBytes(32).toString("hex")`, lưu `actionTokenHash = sha256(verificationToken)`, đặt `consumedAt = now`, `actionTokenExpiresAt = +10m`.
- **Response `200 OK`:**
  ```json
  {
    "message": "Xác minh email thành công.",
    "email": "user@example.com",
    "verificationToken": "<hex-token-64-chars>",
    "expiresInSeconds": 600
  }
  ```

### 3. `POST /api/auth/register` (cập nhật)
- **Request:** `{ "email": "user@example.com", "verificationToken": "...", "fullName": "...", "phone": "...", "password": "..." }`
- **Xử lý:**
  1. Kiểm tra `fullName`, `email`, `phone` (tùy chọn, 8–30 ký tự), `password` (8–64 ký tự, ≤ 72 byte UTF-8) và `verificationToken` không rỗng (`400 VALIDATION_ERROR`).
  2. Kiểm tra email chưa tồn tại (`409 EMAIL_EXISTS`).
  3. Tiêu thụ atomic `verificationToken` khớp `(email, purpose: "REGISTER", actionTokenConsumedAt: null, actionTokenExpiresAt > now)` → không hợp lệ/hết hạn/đã dùng trả `401 OTP_VERIFICATION_REQUIRED`.
  4. Tạo `User` với `fullName`, `email`, `phone`, `password`, `role: "CUSTOMER"`, `emailVerified: true` (bắt `E11000` → `409 EMAIL_EXISTS`).
- **Response `201 Created`:** Giữ nguyên cấu trúc cũ `{ message: "Đăng ký thành công, vui lòng đăng nhập", user: { id, fullName, email, role } }`.

### 4. `POST /api/auth/forgot-password/send-otp`
- **Request:** `{ "email": "user@example.com" }`
- **Xử lý (chống dò email):**
  1. Chuẩn hóa & kiểm tra email đúng định dạng (`400 VALIDATION_ERROR` nếu sai cú pháp).
  2. Kiểm tra rate limit (cooldown 60s / tối đa 5 lần/giờ cho `(email, "RESET_PASSWORD")`) → `429 OTP_RATE_LIMITED` kèm `retryAfterSeconds`.
  3. Tìm `User.findOne({ email })`:
     - Nếu không tồn tại, hoặc `user.role !== "CUSTOMER"`, hoặc `user.status !== "ACTIVE"` → **không** tạo `OtpCode`, **không** gửi email, vẫn trả `200 OK` với thông báo trung tính!
     - Nếu là `CUSTOMER` `ACTIVE` (bao gồm tài khoản Google chưa có `password`) → vô hiệu hóa mã cũ, tạo `OtpCode` (`purpose: "RESET_PASSWORD"`), gửi email (xóa bản ghi nếu gửi lỗi → `500 INTERNAL_ERROR`).
- **Response `200 OK`:**
  ```json
  {
    "message": "Nếu email đã đăng ký, mã OTP đã được gửi.",
    "expiresInSeconds": 300,
    "resendCooldownSeconds": 60
  }
  ```

### 5. `POST /api/auth/forgot-password/verify-otp`
- **Request:** `{ "email": "user@example.com", "otp": "123456" }`
- **Xử lý:**
  1. Kiểm tra định dạng email và `otp` 6 chữ số (`400 VALIDATION_ERROR`).
  2. Kiểm tra `User.findOne({ email })` vẫn là `CUSTOMER` `ACTIVE` (nếu không → `400 OTP_INVALID` để không lộ trạng thái).
  3. Xác minh OTP tương tự bước 2 của đăng ký (`purpose = "RESET_PASSWORD"`), trả `resetToken` ngắn hạn 10 phút.
- **Response `200 OK`:**
  ```json
  {
    "message": "Xác minh mã OTP thành công.",
    "email": "user@example.com",
    "resetToken": "<hex-token-64-chars>",
    "expiresInSeconds": 600
  }
  ```

### 6. `POST /api/auth/forgot-password/reset`
- **Request:** `{ "email": "user@example.com", "resetToken": "...", "newPassword": "..." }`
- **Xử lý:**
  1. Kiểm tra `email`, `resetToken`, `newPassword` (8–64 ký tự Unicode, ≤ 72 byte UTF-8) → `400 VALIDATION_ERROR`.
  2. Kiểm tra `User.findOne({ email })` vẫn tồn tại, `role === "CUSTOMER"` và `status === "ACTIVE"` (nếu không → `401 INVALID_RESET_TOKEN`).
  3. Tiêu thụ atomic `resetToken` khớp `(email, purpose: "RESET_PASSWORD", actionTokenConsumedAt: null, actionTokenExpiresAt > now)` → nếu không khớp/hết hạn/đã dùng trả `401 INVALID_RESET_TOKEN`.
  4. Cập nhật `user.password = newPassword`, `user.emailVerified = true` (giữ nguyên `googleId`, `fullName`, `phone`, `address`), `await user.save()` (hook `pre("save")` tự băm `bcryptjs`).
- **Response `200 OK`:**
  ```json
  {
    "message": "Đặt lại mật khẩu thành công. Vui lòng đăng nhập."
  }
  ```

### Bảng mã lỗi chuẩn

| Tình huống | HTTP | `error.code` |
|---|---|---|
| Input sai định dạng (email, otp, password, fullName, phone) | 400 | `VALIDATION_ERROR` |
| Mã OTP sai | 400 | `OTP_INVALID` |
| Mã OTP hết hạn hoặc không tồn tại | 400 | `OTP_EXPIRED` |
| `verificationToken` thiếu/hết hạn/đã dùng/sai email hoặc purpose | 401 | `OTP_VERIFICATION_REQUIRED` |
| `resetToken` thiếu/hết hạn/đã dùng/sai email hoặc purpose | 401 | `INVALID_RESET_TOKEN` |
| Origin lạ | 403 | `INVALID_ORIGIN` |
| Email đã tồn tại (luồng đăng ký) | 409 | `EMAIL_EXISTS` |
| Gửi lại OTP quá sớm (< 60s) hoặc quá 5 lần/giờ | 429 | `OTP_RATE_LIMITED` |
| Nhập sai OTP quá 5 lần | 429 | `OTP_MAX_ATTEMPTS` |
| Thiếu cấu hình SMTP, lỗi gửi mail hoặc lỗi DB | 500 | `INTERNAL_ERROR` |

## Cấu trúc dự án (file liên quan)

```text
backend/
├── package.json                         # Thêm nodemailer: "10.6.7"
├── .env.example                         # Thêm placeholder SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, SMTP_FROM
├── config/
│   └── env.js                           # Bổ sung getSmtpConfig()
├── models/
│   └── OtpCode.js                       # Model mới lưu hash OTP, TTL cleanupAt, actionTokenHash
├── services/
│   ├── emailService.js                  # Gửi email OTP qua nodemailer (hỗ trợ inject transporter để mock test)
│   └── otpService.js                    # Nghiệp vụ sinh/hash/verify/rate-limit/consume OTP & reset mật khẩu
├── controllers/
│   └── authController.js                # Cập nhật register (yêu cầu verificationToken) + 5 handler OTP mới
├── routes/
│   └── authRoutes.js                    # Gắn 5 route OTP mới dưới /api/auth/*
└── test/
    └── otpService.test.js               # Unit test đầy đủ với mock email & mock models

frontend/
└── src/
    ├── App.jsx                          # Thêm route /forgot-password → ForgotPasswordPage
    ├── services/
    │   └── authService.js               # Thêm 5 hàm API OTP
    └── pages/
        ├── LoginPage.jsx                # Thêm liên kết "Quên mật khẩu?" → /forgot-password
        ├── LoginPage.css                # Style liên kết Quên mật khẩu theo DESIGN.md
        ├── RegisterPage.jsx             # Cập nhật luồng 3 bước (Email/OTP → Xác minh OTP → Hoàn tất thông tin)
        ├── RegisterPage.css             # Style chỉ báo bước, ô OTP, đếm ngược, nút phụ theo DESIGN.md
        ├── RegisterPage.test.jsx        # Test UI luồng đăng ký 3 bước & prefill từ Google Login
        ├── ForgotPasswordPage.jsx       # Trang Quên mật khẩu 3 bước theo DESIGN.md
        ├── ForgotPasswordPage.css       # Style trang Quên mật khẩu theo DESIGN.md
        └── ForgotPasswordPage.test.jsx  # Test UI luồng Quên mật khẩu 3 bước
```

## Sơ đồ luồng xử lý chính

```text
[Đăng ký 3 bước — /register]
Bước 1: Nhập Email (hoặc prefill từ Google Login) → POST /api/auth/register/send-otp
        → kiểm tra chưa tồn tại + rate limit → lưu hash OTP (5p) → gửi email → 200
Bước 2: Nhập OTP 6 số (có đếm ngược gửi lại 60s / Đổi email) → POST /api/auth/register/verify-otp
        → timingSafeEqual → đánh dấu consumedAt → trả verificationToken (10p)
Bước 3: Nhập Họ tên, SĐT (tùy chọn), Mật khẩu, Xác nhận mật khẩu → POST /api/auth/register
        → tiêu thụ atomic verificationToken → User.create({ role: CUSTOMER, emailVerified: true })
        → 201 → chuyển /login kèm email & thông báo thành công

[Quên mật khẩu 3 bước — /forgot-password]
Bước 1: Từ LoginPage bấm "Quên mật khẩu?" → Nhập Email → POST /api/auth/forgot-password/send-otp
        → rate limit → nếu CUSTOMER ACTIVE thì tạo OTP & gửi email (ADMIN/INACTIVE/chưa có TK: bỏ qua)
        → luôn trả 200 ("Nếu email đã đăng ký, mã OTP đã được gửi.")
Bước 2: Nhập OTP 6 số (có đếm ngược 60s / Đổi email) → POST /api/auth/forgot-password/verify-otp
        → xác minh OTP + CUSTOMER ACTIVE → trả resetToken (10p)
Bước 3: Nhập Mật khẩu mới & Xác nhận → POST /api/auth/forgot-password/reset
        → tiêu thụ atomic resetToken → cập nhật password băm (giữ nguyên googleId) → 200
        → chuyển /login kèm email & thông báo thành công
```
