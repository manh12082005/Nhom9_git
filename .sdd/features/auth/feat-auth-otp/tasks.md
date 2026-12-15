---
description: "Danh sách công việc triển khai Xác minh OTP qua Email cho Đăng ký và Quên mật khẩu (feat-auth-otp)"
---

# Công việc: Xác minh OTP qua Email cho Đăng ký và Quên mật khẩu (`feat-auth-otp`)

**Đầu vào**: [spec.md](./spec.md), [plan.md](./plan.md)

**Điều kiện tiên quyết**: `requirements.md` đã bổ sung `FR-22`, `FR-23`; `plan.md` đã được duyệt (bao gồm cài đặt `nodemailer@10.6.7`, model `OtpCode`, cấu hình SMTP trong `backend/.env.example` và cập nhật hợp đồng `POST /api/auth/register`).

## Giai đoạn 1: Thiết lập dependency & cấu hình SMTP

- [x] **T001** Cài đặt `nodemailer@10.6.7` (ghim chính xác phiên bản) trong `backend/package.json`; cập nhật `backend/config/env.js` (thêm `getSmtpConfig()`) và `backend/.env.example` (thêm placeholder `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`).

---

## Giai đoạn 2: Nền tảng dữ liệu & Dịch vụ gửi Email

- [x] **T002** Tạo model `backend/models/OtpCode.js`:
  - Khai báo đầy đủ trường `email`, `purpose` (`REGISTER` | `RESET_PASSWORD`), `codeHash`/`codeSalt` (`select: false`), `attempts`, `maxAttempts`, `expiresAt`, `consumedAt`, `invalidatedAt`, `actionTokenHash` (`select: false`), `actionTokenExpiresAt`, `actionTokenConsumedAt`, `cleanupAt`.
  - Tạo index `{ email: 1, purpose: 1, createdAt: -1 }`, TTL index `{ cleanupAt: 1 }` (`expireAfterSeconds: 0`) và sparse index `{ actionTokenHash: 1 }`.
- [x] **T003** Tạo `backend/services/emailService.js`:
  - Tích hợp `nodemailer.createTransport` đọc từ `getSmtpConfig()`, hỗ trợ inject `transporter` cho unit test.
  - Viết hàm `sendOtpEmail({ to, code, purpose, expiresInMinutes }, deps)` gửi nội dung email tiếng Việt rõ ràng cho cả 2 mục đích (Đăng ký & Đặt lại mật khẩu); tuyệt đối không log `code` hay `SMTP_PASS`; báo lỗi chuẩn `500 INTERNAL_ERROR` khi thiếu cấu hình hoặc gửi thất bại.

---

## Giai đoạn 3: Backend OTP Service, Controller, Routes & Unit Tests

- [x] **T004** [US1, US2] Tạo `backend/services/otpService.js`:
  - Cài đặt sinh OTP 6 số bằng `crypto.randomInt`, băm SHA-256 + salt, so sánh `crypto.timingSafeEqual`, cooldown 60 giây, giới hạn 5 lần/giờ, giới hạn 5 lần nhập sai, vô hiệu hóa mã cũ khi gửi mã mới và xóa bản ghi OTP nếu gửi mail thất bại.
  - Cài đặt `sendRegisterOtp`, `verifyRegisterOtp`, `consumeActionToken` (atomic single-use).
  - Cài đặt `sendForgotPasswordOtp` (anti-enumeration luôn trả `200`, chặn `ADMIN` và `INACTIVE`, cho phép `CUSTOMER` `ACTIVE` kể cả tài khoản Google chưa có mật khẩu), `verifyForgotPasswordOtp`, `resetPasswordWithOtp`.
- [x] **T005** [US1, US2] Cập nhật `backend/controllers/authController.js` và `backend/routes/authRoutes.js`:
  - Cập nhật `register` yêu cầu và tiêu thụ `verificationToken` (đặt `emailVerified: true` cho User mới, giữ nguyên `phone` tùy chọn và các quy tắc kiểm tra hiện có).
  - Thêm 5 controller handler (`sendRegisterOtp`, `verifyRegisterOtp`, `sendForgotPasswordOtp`, `verifyForgotPasswordOtp`, `resetPassword`) và gắn route tương ứng vào `backend/routes/authRoutes.js`.
- [x] **T006** Viết unit test `backend/test/otpService.test.js` (mock `sendOtpEmailFn` và Mongoose models, không gửi email thật) phủ đầy đủ các kịch bản:
  - Đăng ký: gửi OTP thành công, trùng email (`409`), cooldown & giới hạn giờ (`429`), nhập sai / vượt 5 lần (`400`/`429`), hết hạn (`400`), xác minh thành công trả `verificationToken`, tiêu thụ 1 lần (`consumeActionToken`), lỗi gửi mail rollback bản ghi OTP (`500`), sai `purpose`.
  - Quên mật khẩu: anti-enumeration `200` cho email không tồn tại / `ADMIN` / `INACTIVE` (không gọi gửi mail), gửi & xác minh OTP thành công cho `CUSTOMER` `ACTIVE`, đặt mật khẩu mới cho cả tài khoản thường và tài khoản chỉ dùng Google (`!password`), từ chối `resetToken` đã dùng / hết hạn / sai mật khẩu độ dài > 72 byte.

---

## Giai đoạn 4: Frontend API, Đăng ký 3 bước, Quên mật khẩu 3 bước & UI Tests

- [x] **T007** Cập nhật `frontend/src/services/authService.js`: bổ sung `sendRegisterOtp`, `verifyRegisterOtp`, `sendForgotPasswordOtp`, `verifyForgotPasswordOtp`, `resetPasswordWithOtp`.
- [x] **T008** [US1] Cập nhật `frontend/src/pages/RegisterPage.jsx` và `RegisterPage.css`:
  - Chuyển sang luồng **3 bước** theo `DESIGN.md` (chỉ báo bước `1/3`, `2/3`, `3/3`, nút/input ≥ 44px, `role="alert"` / `role="status"`):
    - Bước 1: Nhập email (giữ nguyên prefill từ Google Login `location.state.email`) + gửi OTP + giữ `GoogleAuthSection` (`mode="register"`).
    - Bước 2: Nhập mã OTP 6 chữ số (`inputMode="numeric"`, `autoComplete="one-time-code"`), đếm ngược gửi lại 60 giây, nút `"Đổi email"` và `"Xác minh mã"`.
    - Bước 3: Hiển thị email đã xác minh, nhập Họ tên, SĐT (tùy chọn), Mật khẩu, Xác nhận mật khẩu và gọi `registerCustomer` kèm `verificationToken` → chuyển `/login`.
- [x] **T009** [US2] Tạo `frontend/src/pages/ForgotPasswordPage.jsx`, `ForgotPasswordPage.css`, gắn route `/forgot-password` trong `frontend/src/App.jsx`, và thêm liên kết `"Quên mật khẩu?"` vào `frontend/src/pages/LoginPage.jsx` & `LoginPage.css`:
  - Luồng 3 bước chuẩn `DESIGN.md`: nhập email → nhập mã OTP 6 số (có đếm ngược gửi lại 60s, đổi email) → đặt mật khẩu mới & xác nhận → chuyển `/login` kèm thông báo thành công và email điền sẵn.
- [x] **T010** Viết test Frontend `frontend/src/pages/RegisterPage.test.jsx` và `frontend/src/pages/ForgotPasswordPage.test.jsx` kiểm tra đầy đủ luồng 3 bước, lỗi OTP/validation, đếm ngược gửi lại và điều hướng sang `/login`.

---

## Giai đoạn 5: Kiểm tra & Nghiệm thu lát cắt dọc

- [x] **T011** Chạy `node -c` cho các file backend mới/sửa và `cd backend; npm test` (đảm bảo tất cả test cũ + `otpService.test.js` pass).
- [x] **T012** Chạy `cd frontend; npm run lint`, `npm run build`, `npm test` (đảm bảo 0 warnings, 0 errors, build đạt và toàn bộ test pass).
- [x] **T013** Cập nhật checkbox hoàn thành trong `tasks.md`, ghi `.sdd/agents_changelog.md` và `.sdd/shared_context.md`; hướng dẫn người dùng cấu hình biến môi trường SMTP trong `backend/.env` để thử gửi email thật.

---

## Ma trận FR ↔ Task

| FR | Task(s) | Ghi chú |
|---|---|---|
| FR-22 / FR-OTP-001..003 | T002, T003, T004, T005, T006, T007, T008, T010 | Đăng ký 3 bước với OTP Email, tạo `CUSTOMER` `emailVerified = true` |
| FR-23 / FR-OTP-004..006 | T002, T003, T004, T005, T006, T007, T009, T010 | Quên mật khẩu 3 bước với OTP Email, chống dò email, chặn `ADMIN`, hỗ trợ TK Google |
| FR-OTP-007 | T004, T005, T006 | Chuẩn mã lỗi `{ message, error: { code }, errors?, retryAfterSeconds? }` |
| FR-OTP-008 | T008, T009, T010 | Giao diện `RegisterPage` 3 bước, `ForgotPasswordPage` 3 bước, link ở `LoginPage` |
| NFR-OTP-001..004 | T001, T002, T003, T004, T006, T008, T009, T011, T012 | Bảo mật hash/timing-safe, biến môi trường SMTP, chuẩn `DESIGN.md`, mock email test |
