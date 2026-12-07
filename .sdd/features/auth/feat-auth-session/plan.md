# Kế hoạch triển khai: Đăng nhập và phiên Customer/Admin (`feat-auth-session`)

**Ngữ cảnh Speckit**: `feat-auth-session` | **Ngày**: 2026-12-07 | **Đặc tả**: [spec.md](./spec.md)

**Đầu vào**: Đặc tả tính năng, [feat-auth-register/plan.md](../feat-auth-register/plan.md), mã nguồn as-built (`backend/models/User.js`, `backend/server.js`, `backend/controllers/authController.js`, `frontend/src/App.jsx`, `frontend/src/services/authService.js`) và [DESIGN.md](../../../DESIGN.md).

## Tóm tắt

Triển khai luồng đăng nhập, duy trì phiên bằng JWT lưu trong cookie `HttpOnly` và đăng xuất cho cả `CUSTOMER` và `ADMIN`:
- **Backend:** Validate `JWT_SECRET` (>= 32 byte) khi khởi động app; API `POST /api/auth/login` xác thực email/mật khẩu qua `User.comparePassword`, kiểm tra role hợp lệ (`CUSTOMER`/`ADMIN`), ký JWT `HS256` (`sub`, `role`, `iat`, `exp`) với thời hạn theo role (`7d` cho Customer, `8h` cho Admin) và gắn vào cookie `HttpOnly`; API `POST /api/auth/logout` xóa cookie; API `GET /api/auth/me` đọc cookie, verify `HS256` và trả thông tin phiên hiện tại.
- **Frontend:** `AuthContext` / `AuthProvider` quản lý state người dùng hiện tại (khôi phục phiên qua `GET /api/auth/me`), `LoginPage` theo chuẩn `DESIGN.md` (nhận sẵn `email` và `message` từ trang đăng ký), điều hướng theo role (`CUSTOMER` → `/`, `ADMIN` → `/admin`), và thao tác Đăng xuất xóa cookie + state.

## Bối cảnh kỹ thuật

- **Ngôn ngữ/Phiên bản**: Node.js (CommonJS backend); React 19 + JSX (ES modules frontend)
- **Phụ thuộc chính**: Express 5.x, Mongoose 9.x, `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv` (backend); React 19, Vite 8, React Router DOM 7, Axios, Bootstrap 5 (frontend). Không thêm thư viện ngoài `package.json`.
- **Lưu trữ**: MongoDB — collection `users` qua model [User.js](file:///c:/Users/hoang/Downloads/Nhom9_git/backend/models/User.js); phiên lưu bằng JWT trong cookie `HttpOnly` (không thêm collection session/refresh token).
- **Kiểm thử**: `npm run lint`, `npm run build` (frontend); kiểm tra cú pháp Node và test HTTP API trực tiếp với `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`.
- **Nền tảng đích**: React SPA + Express REST API (`withCredentials: true`).

## Kiểm tra Constitution

| Điều khoản | Tuân thủ | Ghi chú |
|---|---|---|
| Công nghệ nền tảng | ✅ | Express 5 CommonJS, Mongoose, `bcryptjs`, `jsonwebtoken`, React 19, Axios, React Router DOM |
| Quy ước code | ✅ | PascalCase component/context/provider, camelCase service/controller/route, kebab-case API path |
| Bảo mật & Riêng tư | ✅ | JWT lưu trong cookie `HttpOnly` (không dùng `localStorage`); không trả password/hash; không lộ email tồn tại khi sai thông tin |
| Hợp đồng dùng chung | ✅ | Dùng chung `User` model và luồng chuyển hướng từ `feat-auth-register` (`/login` nhận `state.email` & `state.message`) |
| Phạm vi & Cấu trúc | ✅ | Không thêm collection mới; chỉ mở rộng `authController`, `authRoutes`, `server.js` và tạo `AuthContext`/`AuthProvider`/`LoginPage` |

## Các quyết định đã chốt từ Spec

1. **Lưu trữ token (`Q-SES-001`):** Dùng cookie `HttpOnly` (tên cookie: `bloomify_token`), `sameSite: "lax"`, `secure: process.env.NODE_ENV === "production"`, `path: "/"`. Không lưu JWT trong `localStorage` hoặc biến JS ở client.
2. **Cấu trúc & thời hạn JWT (`Q-SES-002`):**
   - Chỉ 1 access JWT, không có refresh token.
   - Claims: `sub` (user id string), `role`, `iat`, `exp`.
   - Ký `HS256` bằng `process.env.JWT_SECRET` (bắt buộc tồn tại và `Buffer.byteLength(JWT_SECRET, "utf8") >= 32`; nếu thiếu hoặc ngắn hơn 32 byte, server log lỗi và dừng khởi động).
   - Khi verify luôn ghim `algorithms: ["HS256"]`.
   - Thời hạn cấu hình qua env với mặc định: `JWT_EXPIRES_IN_CUSTOMER` (mặc định `"7d"`), `JWT_EXPIRES_IN_ADMIN` (mặc định `"8h"`).
   - Logout: Backend `res.clearCookie("bloomify_token", ...)` với cùng options; Frontend xóa state user. Không thu hồi JWT phía server ở phiên bản này.
3. **Role không hợp lệ / Tài khoản không khả dụng (`Q-SES-003`):**
   - Chỉ kiểm tra role sau khi mật khẩu khớp. Nếu `role` ngoài `["CUSTOMER", "ADMIN"]`, không cấp phiên, ghi log nội bộ ở server và trả `403` với mã `ACCOUNT_UNAVAILABLE` và thông báo `"Tài khoản hiện không thể đăng nhập. Vui lòng liên hệ cửa hàng để được hỗ trợ."`

## Hợp đồng API

### 1. `POST /api/auth/login`
- **Request:** `{ "email": "...", "password": "..." }`
- **Validation:** `email` (trim, lowercase, không rỗng, đúng định dạng), `password` (không rỗng). Thiếu/sai định dạng → `400 Bad Request` `{ message, errors }`.
- **Xác thực thất bại** (không tìm thấy email hoặc sai mật khẩu): `401 Unauthorized`
  ```json
  {
    "message": "Email hoặc mật khẩu không đúng"
  }
  ```
  *(Thông báo giống nhau cho cả 2 trường hợp để không tiết lộ email tồn tại).*
- **Role ngoài `CUSTOMER`/`ADMIN`** (sau khi mật khẩu đúng): `403 Forbidden`
  ```json
  {
    "code": "ACCOUNT_UNAVAILABLE",
    "message": "Tài khoản hiện không thể đăng nhập. Vui lòng liên hệ cửa hàng để được hỗ trợ."
  }
  ```
- **Thành công (`200 OK`):** Gắn cookie `HttpOnly` `bloomify_token` (`maxAge` 7 ngày cho `CUSTOMER`, 8 giờ cho `ADMIN`) và trả về:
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

### 2. `GET /api/auth/me`
- **Mục đích:** Khôi phục phiên đăng nhập ở Frontend khi tải lại trang (do JS không đọc được cookie `HttpOnly`).
- **Đọc cookie:** Tự parse header `Cookie` (không cần thêm package `cookie-parser`).
- **Thành công (`200 OK`):** `{ "user": { "id", "fullName", "email", "role" } }`.
- **Cookie thiếu / token sai / hết hạn / user không tồn tại / role không hợp lệ:** `401 Unauthorized` `{ "message": "Phiên đăng nhập không hợp lệ hoặc đã hết hạn" }`.

### 3. `POST /api/auth/logout`
- **Thành công (`200 OK`):** Xóa cookie `bloomify_token` và trả `{ "message": "Đăng xuất thành công" }`.

## Cấu trúc dự án (file liên quan)

```text
backend/
├── config/
│   └── env.js                       # Kiểm tra JWT_SECRET >= 32 byte khi khởi động & cấu hình thời hạn token
├── controllers/
│   └── authController.js            # Bổ sung login, logout, getCurrentSession (cùng register)
├── routes/
│   └── authRoutes.js                # Bổ sung POST /login, POST /logout, GET /me
├── server.js                        # Kiểm tra env trước khi start, cấu hình CORS credentials: true & CLIENT_URL
└── .env.example                     # Bổ sung CLIENT_URL, JWT_EXPIRES_IN_CUSTOMER, JWT_EXPIRES_IN_ADMIN (placeholder)

frontend/
├── src/
│   ├── context/
│   │   ├── AuthContext.jsx          # Context + hook useAuth
│   │   └── AuthProvider.jsx         # Quản lý state user, loading, login, logout, khôi phục phiên qua /api/auth/me
│   ├── services/
│   │   └── authService.js           # Bật withCredentials: true; thêm loginUser, logoutUser, fetchCurrentUser
│   ├── pages/
│   │   ├── LoginPage.jsx            # Form đăng nhập theo DESIGN.md, nhận prefilled email/message từ RegisterPage
│   │   └── LoginPage.css            # Style đồng bộ DESIGN.md
│   └── App.jsx                      # Bọc AuthProvider, gắn /login, /register và trang tạm /, /admin có nút Đăng xuất
```

## Sơ đồ luồng xử lý chính

```text
LoginPage (SPA)
  → nhập email/password → submit (disable chống gửi lặp)
  → authService.loginUser({ email, password }) [withCredentials: true]
  → POST /api/auth/login
  → authController.login
    ├── validate input (400)
    ├── User.findOne({ email }) + user.comparePassword(password) (401 nếu sai)
    ├── kiểm tra role ∈ ['CUSTOMER', 'ADMIN'] (403 ACCOUNT_UNAVAILABLE nếu hỏng)
    ├── jwt.sign({ sub, role }, JWT_SECRET, { algorithm: 'HS256', expiresIn })
    └── res.cookie('bloomify_token', token, { httpOnly: true, sameSite: 'lax', ... })
  → Response 200 { message, user }
  → AuthProvider cập nhật state user → điều hướng: ADMIN → /admin, CUSTOMER → /

Tải lại trang (SPA)
  → AuthProvider mount → GET /api/auth/me [withCredentials: true]
  → đọc cookie bloomify_token → jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] })
  → trả 200 { user } hoặc 401 (user = null)

Đăng xuất (SPA)
  → click Đăng xuất → POST /api/auth/logout → res.clearCookie('bloomify_token')
  → AuthProvider xóa state user → điều hướng về /login
```
