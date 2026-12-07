# Kế hoạch triển khai: Đăng ký Customer (`feat-auth-register`)

**Feature ID:** `feat-auth-register`  
**Spec:** [spec.md](./spec.md)  
**Trạng thái:** Chờ duyệt

---

## 1. Các quyết định đã chốt

1. **Chính sách mật khẩu (`Q-REG-001`):**
   - Tối thiểu **8 ký tự**, tối đa **64 ký tự** (đếm theo ký tự Unicode: `Array.from(password).length`), và **không quá 72 byte UTF-8** (`Buffer.byteLength(password, "utf8") <= 72`).
   - Không bắt buộc chữ hoa, chữ số hay ký tự đặc biệt.
   - **Lưu ý tương thích `User.js` và `seed.js`:** Model [User.js](file:///c:/Users/hoang/Downloads/Nhom9_git/backend/models/User.js) hiện đặt `minlength: 6` và `backend/seed.js` tạo tài khoản mẫu với mật khẩu `"123456"`. Để không làm hỏng `npm run seed`, giữ nguyên `minlength: 6` trên schema và áp dụng rule `8–64 ký tự Unicode, <= 72 byte UTF-8` tại tầng validation của API đăng ký và Frontend.
2. **Điều hướng sau khi đăng ký (`Q-REG-002`):**
   - Không tự đăng nhập và không cấp JWT trong feature này.
   - Sau khi đăng ký thành công, Frontend chuyển hướng sang `/login` kèm thông báo `"Đăng ký thành công, vui lòng đăng nhập"` và truyền sẵn `email` qua router state để điền trước vào form đăng nhập.
3. **Xác minh email (`Q-REG-003`):**
   - Không thực hiện (ngoài phạm vi theo `.sdd/requirements.md`).
4. **Trường dữ liệu đăng ký:**
   - API nhận `fullName`, `email`, `password`. Không nhận `role` từ client (Backend luôn ép `role: "CUSTOMER"`).
   - Frontend hiển thị thêm trường `confirmPassword` (Xác nhận mật khẩu) để kiểm tra khớp ở client trước khi gửi.

---

## 2. Hợp đồng API (`POST /api/auth/register`)

### Request
- **Method & Path:** `POST /api/auth/register`
- **Headers:** `Content-Type: application/json`
- **Body:**
  ```json
  {
    "fullName": "Nguyen Van A",
    "email": "nguyenvana@example.com",
    "password": "mysecretpassword"
  }
  ```

### Validation & Chuẩn hóa ở Backend
- `fullName`: bắt buộc, kiểu chuỗi, `trim()`, không rỗng sau khi trim.
- `email`: bắt buộc, kiểu chuỗi, `trim().toLowerCase()`, đúng định dạng email cơ bản.
- `password`: bắt buộc, kiểu chuỗi, `8 <= Array.from(password).length <= 64`, `Buffer.byteLength(password, "utf8") <= 72`.
- `role`: bỏ qua mọi giá trị từ client; luôn gán `"CUSTOMER"`.

### Responses
- **`201 Created`** (Thành công):
  ```json
  {
    "message": "Đăng ký thành công, vui lòng đăng nhập",
    "user": {
      "id": "65f...",
      "fullName": "Nguyen Van A",
      "email": "nguyenvana@example.com",
      "role": "CUSTOMER"
    }
  }
  ```
  *(Không trả `password`, `password` hash, hoặc token).*

- **`400 Bad Request`** (Thiếu hoặc sai định dạng input):
  ```json
  {
    "message": "Dữ liệu đăng ký không hợp lệ",
    "errors": {
      "fullName": "Vui lòng nhập họ tên",
      "email": "Email không đúng định dạng",
      "password": "Mật khẩu phải từ 8 đến 64 ký tự và không vượt quá 72 byte UTF-8"
    }
  }
  ```
  *(Chỉ chứa các trường bị lỗi).*

- **`409 Conflict`** (Email đã tồn tại — kiểm tra trước bằng `User.findOne({ email })` và bắt lỗi MongoDB `code === 11000` khi gửi đồng thời):
  ```json
  {
    "message": "Email đã được sử dụng",
    "errors": {
      "email": "Email đã được sử dụng"
    }
  }
  ```

- **`500 Internal Server Error`** (Lỗi máy chủ/DB):
  ```json
  {
    "message": "Đã có lỗi xảy ra, vui lòng thử lại sau"
  }
  ```
  *(Log chi tiết ở server, không trả stack trace hoặc thông tin database về client).*

---

## 3. Kiến trúc & Các file dự kiến thay đổi

### Backend (CommonJS)
- **Tạo mới** `backend/controllers/authController.js`:
  - `register(req, res)`: kiểm tra/chuẩn hóa input, kiểm tra email trùng, tạo `User` với `role: "CUSTOMER"`, xử lý `E11000` (409) và `ValidationError` (400), trả về `201` chỉ gồm `id`, `fullName`, `email`, `role`.
- **Tạo mới** `backend/routes/authRoutes.js`:
  - Khai báo `POST /register` trỏ tới `authController.register`.
- **Cập nhật** [backend/server.js](file:///c:/Users/hoang/Downloads/Nhom9_git/backend/server.js):
  - Mount `app.use("/api/auth", authRoutes)`.

### Frontend (React 19 + Vite + React Router DOM + Axios)
- **Tạo mới** `frontend/src/services/authService.js`:
  - Cấu hình gọi `POST /api/auth/register` qua Axios (dùng `import.meta.env.VITE_API_URL || "http://localhost:5000"`).
- **Tạo mới** `frontend/src/pages/RegisterPage.jsx` và `frontend/src/pages/RegisterPage.css`:
  - Giao diện tuân thủ [DESIGN.md](file:///c:/Users/hoang/Downloads/Nhom9_git/DESIGN.md):
    - Nền trắng (`#FFFFFF`), chữ chính (`#171614`), chữ phụ (`#45423F` / `#817C76`), viền input (`#E5E2DD`), nút chính nền `#171614` bo góc `3px`, chiều cao tối thiểu `44px`.
    - Tiêu đề serif (`Cormorant Garamond, Georgia, serif`), nhãn và input sans-serif (`Inter, Arial, sans-serif`), bố cục gọn, tập trung, responsive trên desktop/tablet/mobile.
    - Các trường: Họ và tên (`fullName`), Email (`email`), Mật khẩu (`password`), Xác nhận mật khẩu (`confirmPassword`).
    - Hỗ trợ bàn phím đầy đủ, `label` gắn `htmlFor`, `aria-invalid`, `aria-describedby` cho từng lỗi trường, vùng thông báo lỗi tổng quát `role="alert"`.
    - Khóa nút submit khi đang gửi (`isSubmitting`) để chống double-submit.
    - Khi thành công: điều hướng sang `/login` với `state: { message: "Đăng ký thành công, vui lòng đăng nhập", email }`.
- **Cập nhật** [frontend/src/App.jsx](file:///c:/Users/hoang/Downloads/Nhom9_git/frontend/src/App.jsx) (và [frontend/src/index.css](file:///c:/Users/hoang/Downloads/Nhom9_git/frontend/src/index.css) nếu cần dọn CSS template xung đột):
  - Thiết lập `BrowserRouter` và `Routes` cho `/register` (`RegisterPage`) và route tạm `/login` (hiển thị banner thông báo từ `location.state.message` + email điền sẵn để nghiệm thu luồng chuyển trang trước khi `feat-auth-session` thay thế).

---

## 4. Rủi ro & Lưu ý

- **Không thêm thư viện mới:** Dùng sẵn `express`, `mongoose`, `bcryptjs` ở Backend và `react-router-dom`, `axios`, `bootstrap` ở Frontend.
- **Khớp `oxlint`:** Code Frontend phải vượt qua `npm run lint` và `npm run build` trong `frontend/`.
- **Môi trường:** Cần đảm bảo `frontend` đọc đúng URL Backend qua `VITE_API_URL` hoặc mặc định `http://localhost:5000`.
