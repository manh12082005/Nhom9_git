# Danh sách công việc: Đăng ký Customer (`feat-auth-register`)

**Feature ID:** `feat-auth-register`  
**Plan:** [plan.md](./plan.md)  
**Spec:** [spec.md](./spec.md)

---

## Backend

- [x] **T1 – Tạo controller đăng ký (`backend/controllers/authController.js`)**
  - Triển khai `register(req, res)` kiểm tra `fullName` (bắt buộc, trim), `email` (bắt buộc, trim, lowercase, hợp lệ), `password` (8–64 ký tự Unicode và `<= 72` byte UTF-8).
  - Ép `role: "CUSTOMER"`, bỏ qua `role` từ client.
  - Kiểm tra email trùng (`409 Conflict`) và xử lý lỗi unique index `11000` khi gửi đồng thời.
  - Trả `201 Created` chỉ gồm `message` và `user: { id, fullName, email, role }`, không trả password/hash hoặc chi tiết DB.

- [x] **T2 – Tạo route và gắn vào Express app**
  - Tạo `backend/routes/authRoutes.js` với `POST /register`.
  - Gắn `app.use("/api/auth", authRoutes)` trong `backend/server.js`.

## Frontend

- [x] **T3 – Tạo service gọi API đăng ký (`frontend/src/services/authService.js`)**
  - Tạo hàm `registerCustomer({ fullName, email, password })` gọi `POST /api/auth/register` bằng Axios.

- [x] **T4 – Xây dựng trang đăng ký (`frontend/src/pages/RegisterPage.jsx` & `RegisterPage.css`)**
  - Thiết kế theo `DESIGN.md` (bảng màu `#FFFFFF`/`#171614`/`#E5E2DD`/`#A52D2D`, font, button tối thiểu 44px, responsive).
  - Gồm các trường: Họ và tên, Email, Mật khẩu, Xác nhận mật khẩu.
  - Validation phía client (đủ trường, email hợp lệ, mật khẩu 8–64 ký tự Unicode & <= 72 byte UTF-8, xác nhận mật khẩu khớp).
  - Trạng thái loading (disable submit chống gửi lặp), hiển thị lỗi từng trường từ Backend (`400`/`409`) hoặc lỗi mạng/máy chủ (`500`), hỗ trợ bàn phím và `aria-*`.
  - Đăng ký thành công: điều hướng sang `/login` với `state: { message: "Đăng ký thành công, vui lòng đăng nhập", email }`.

- [x] **T5 – Tích hợp Routing tại `frontend/src/App.jsx`**
  - Cấu hình `BrowserRouter`, `Routes` cho `/register` và route `/login` tạm (nhận và hiển thị `message` + `email` từ router state để nghiệm thu luồng chuyển trang cho đến khi làm `feat-auth-session`).
  - Điều chỉnh `frontend/src/index.css` nếu cần để không xung đột style với `DESIGN.md`.

## Tích hợp & Nghiệm thu

- [x] **T6 – Kiểm tra chất lượng & Nghiệm thu lát cắt dọc**
  - Chạy `npm run lint` và `npm run build` tại `frontend/`.
  - Kiểm tra API `POST /api/auth/register` theo các tiêu chí `SC-REG-001` → `SC-REG-004` (tạo mới thành công, trùng email trả 409, input sai trả 400, gửi `role: "ADMIN"` vẫn tạo `CUSTOMER`, response không có password/hash).
  - Cập nhật `.sdd/agents_changelog.md` và `.sdd/shared_context.md`.
