---
description: "Danh sách công việc triển khai Đăng nhập và xác minh đăng ký bằng Google (feat-auth-google)"
---

# Công việc: Đăng nhập và xác minh đăng ký bằng Google (`feat-auth-google`)

**Đầu vào**: [spec.md](./spec.md), [plan.md](./plan.md)

**Điều kiện tiên quyết**: `feat-auth-register`, `feat-auth-session`, `feat-auth-access-control` đã hoạt động; `plan.md` đã được duyệt (bao gồm 2 thư viện ghim phiên bản `google-auth-library@11.4.0` và `@react-oauth/google@0.13.5` và thay đổi `User` model).

## Giai đoạn 1: Thiết lập dependency & cấu hình môi trường

- [x] **T001** Cài đặt `google-auth-library@11.4.0` (ghim chính xác phiên bản) trong `backend/package.json`; cập nhật `backend/config/env.js` (export `googleClientId` trong `getAuthConfig()`) và `backend/.env.example` (thêm placeholder `GOOGLE_CLIENT_ID=`).
- [x] **T002** [P] Cài đặt `@react-oauth/google@0.13.5` (ghim chính xác phiên bản) trong `frontend/package.json` và tạo/cập nhật `frontend/.env.example` (placeholder `VITE_API_URL`, `VITE_GOOGLE_CLIENT_ID`).

---

## Giai đoạn 2: Nền tảng dữ liệu (`User` model & Timing-safe Auth)

- [x] **T003** Cập nhật `backend/models/User.js`:
  - Thêm `googleId: { type: String, select: false }` (tuyệt đối không gán `null`) và partial unique index `{ googleId: 1 }` với `partialFilterExpression: { googleId: { $type: "string" } }`.
  - Thêm `emailVerified: { type: Boolean, default: false }`.
  - Đổi `password` sang bắt buộc có điều kiện (`required: function () { return !this.googleId; }`).
  - Cập nhật hook `pre("save")` bỏ qua băm khi `!this.password`.
  - Cập nhật `comparePassword`: khi `!this.password`, vẫn chạy `bcrypt.compare` với hash giả cố định và trả `false` (`FR-GGL-006`).

---

## Giai đoạn 3: Backend Service, Controller & Route Google Auth

- [x] **T004** [US1, US2] Tạo `backend/services/googleAuthService.js`:
  - Cài đặt `verifyGoogleIdToken` dùng `OAuth2Client` từ `google-auth-library`, kiểm tra chữ ký/`aud`/`iss`/`exp`, phân biệt lỗi token (`401 UNAUTHENTICATED`) với lỗi mạng/JWKS/thiếu `GOOGLE_CLIENT_ID` (`500 INTERNAL_ERROR`).
  - Cài đặt `normalizeGoogleName(name, email)` (trim, fallback phần trước `@`, tối đa 100 ký tự, dưới 2 ký tự dùng `"Khách hàng"`).
  - Cài đặt `authenticateWithGoogle({ credential, password }, deps)` theo đúng thứ tự: validate input → verify token → `email_verified` (`403 GOOGLE_EMAIL_NOT_VERIFIED`) → tìm theo `googleId` → tìm theo `email` → kiểm tra `ADMIN` (`403 FORBIDDEN`) trước bước liên kết → kiểm tra `INACTIVE`/role lạ (`403 ACCOUNT_UNAVAILABLE`) → `ACCOUNT_CONFLICT` (`409`) / `ACCOUNT_LINK_REQUIRED` (`409`) / `INVALID_CREDENTIALS` (`401`) → tạo mới `CUSTOMER` (`201`, `emailVerified = true`) và xử lý race `E11000`.
- [x] **T005** [US1, US2] Cập nhật `backend/controllers/authController.js` và `backend/routes/authRoutes.js`:
  - Tách helper cấp cookie phiên `bloomify_token` dùng chung giữa `login` và `loginWithGoogle`.
  - Triển khai `loginWithGoogle(req, res)` trả `201` (tạo mới) hoặc `200` (đăng nhập/liên kết) với `{ message, user }`, không lộ `googleId`/token/password, và gắn `POST /google` trong `backend/routes/authRoutes.js`.
- [x] **T006** Viết unit/integration test `backend/test/googleAuthService.test.js` (mock `verifyIdToken`, không gọi Google thật) phủ đầy đủ các kịch bản: token sai (`401`), lỗi lấy khóa Google (`500`), email chưa xác minh (`403`), thiếu email (`400`), tạo mới kèm fallback tên (`201`), đăng nhập lặp lại theo `googleId` không ghi đè `fullName` (`200`), liên kết thiếu/sai/đúng mật khẩu (`409`/`401`/`200`), `ACCOUNT_CONFLICT` (`409`), `ADMIN` (`403`), `INACTIVE` (`403`), race `E11000`, và `comparePassword` khi user không có mật khẩu.

---

## Giai đoạn 4: Frontend Google Auth UI & Liên kết mật khẩu

- [x] **T007** Cập nhật `frontend/src/services/authService.js` (thêm `authenticateWithGoogle({ credential, password })`) và `frontend/src/context/AuthProvider.jsx` (thêm `loginWithGoogle`).
- [x] **T008** [US1, US2] Tạo `frontend/src/components/GoogleAuthSection.jsx` và `GoogleAuthSection.css`:
  - Nút `@react-oauth/google` (`theme="outline"`, `size="large"`, `text="continue_with"`, `locale="vi"`), ẩn khi thiếu `VITE_GOOGLE_CLIENT_ID`.
  - Khung, đường phân cách `"hoặc"`, thông báo lỗi `role="alert"` và form xác nhận mật khẩu liên kết theo `DESIGN.md` (nút/input ≥ `44px`; ghi chú ngoại lệ ~40px cho iframe nút Google).
  - Cờ `isSubmitting` bỏ qua callback trùng lặp và hiển thị trạng thái đang xử lý.
  - Giữ `credential` tạm trong React state cho bước `409 ACCOUNT_LINK_REQUIRED`, xóa ngay khi xong/hủy/unmount; không lưu storage/log.
- [x] **T009** Tích hợp `GoogleOAuthProvider` (khi có `VITE_GOOGLE_CLIENT_ID`) trong `frontend/src/App.jsx` và nhúng `GoogleAuthSection` vào `frontend/src/pages/LoginPage.jsx` & `frontend/src/pages/RegisterPage.jsx`.
- [x] **T010** Viết test Frontend `frontend/src/components/GoogleAuthSection.test.jsx` kiểm tra luồng đăng nhập Google thành công, luồng `409 ACCOUNT_LINK_REQUIRED` nhập mật khẩu liên kết, hủy liên kết xóa `credential`, và thông báo lỗi `403 FORBIDDEN` cho Admin.

---

## Giai đoạn 5: Kiểm tra & Nghiệm thu lát cắt dọc

- [x] **T011** Chạy `node -c` toàn bộ `backend/`, `cd backend; npm test` (đảm bảo tất cả test cũ + `googleAuthService.test.js` pass).
- [x] **T012** Chạy `cd frontend; npm run lint`, `npm run build`, `npm test` (đảm bảo 0 warnings, 0 errors, build đạt và toàn bộ test pass).
- [x] **T013** Cập nhật checkbox hoàn thành trong `tasks.md`, ghi `.sdd/agents_changelog.md` và `.sdd/shared_context.md`.
- [x] **T014** Cập nhật luồng `feat-auth-google`: tự động đồng bộ tài khoản email/mật khẩu cũ khi đăng nhập Google (`googleAuthService.js`, bỏ form nhập mật khẩu liên kết ở `GoogleAuthSection.jsx`), và khi chưa có tài khoản ở `mode="login"` thì trả `404 ACCOUNT_NOT_FOUND` kèm `email`/`fullName` để chuyển sang `/register` điền sẵn Gmail (`LoginPage.jsx`, `RegisterPage.jsx`).

---

## Ma trận FR ↔ Task

| FR | Task(s) | Ghi chú |
|---|---|---|
| FR-19 / FR-GGL-002 | T003, T004, T005, T006 | Tạo mới Customer bằng Google (`emailVerified = true`, không password, fallback tên) |
| FR-20 / FR-GGL-001, FR-GGL-003 | T004, T005, T006, T008 | Đăng nhập Google lặp lại theo `googleId`, liên kết có xác nhận mật khẩu, chặn `ADMIN` |
| FR-GGL-004 | T004, T005, T006 | Bảng mã lỗi `{ message, error: { code } }` (400/401/403/409/500) |
| FR-GGL-005 | T007, T008, T009, T010 | Nút Google và form xác nhận liên kết trên `LoginPage` & `RegisterPage` |
| FR-GGL-006 | T003, T006 | Tài khoản Google không có mật khẩu từ chối đăng nhập thường với timing-safe `bcrypt.compare` |
| NFR-GGL-001..004 | T001, T002, T004, T008, T010 | Không lưu/log token, biến môi trường, `DESIGN.md` + ngoại lệ 40px, phân biệt 401/500 |
