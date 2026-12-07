# Kế hoạch triển khai: Phân quyền Customer/Admin (`feat-auth-access-control`)

**Ngữ cảnh Speckit**: `feat-auth-access-control` | **Ngày**: 2026-12-07 | **Đặc tả**: [spec.md](./spec.md)

**Đầu vào**: Đặc tả tính năng, [feat-auth-session/plan.md](../feat-auth-session/plan.md), mã nguồn as-built (`backend/models/User.js`, `backend/models/Cart.js`, `backend/models/Order.js`, `backend/controllers/authController.js`, `backend/server.js`, `frontend/src/context/AuthProvider.jsx`, `frontend/src/App.jsx`) và [DESIGN.md](../../../DESIGN.md).

## Tóm tắt

Xây dựng lớp phân quyền dùng chung cho toàn bộ hệ thống Bloomify ở cả Backend và Frontend:
- **Backend:** Tạo `backend/middlewares/authMiddleware.js` gồm:
  1. `authenticate`: đọc JWT từ cookie `HttpOnly` (`bloomify_token`), verify `HS256`, **nạp lại user từ MongoDB** ở mỗi request được bảo vệ để thay đổi role/xóa tài khoản có hiệu lực ngay lập tức; trả cùng một body `401 UNAUTHENTICATED` cho mọi lỗi xác thực (log chi tiết `userId`, `route`, `reason` ở server).
  2. `requireRole(...allowedRoles)`: kiểm tra `req.user.role`; trả `403 FORBIDDEN` khi sai role (không lộ role yêu cầu hay thông tin cá nhân).
  3. `verifyOrigin`: kiểm tra header `Origin` cho các method ghi (`POST`, `PUT`, `PATCH`, `DELETE`) để chống CSRF với cookie `HttpOnly`; cho qua khi không có `Origin` (curl/Postman), trả `403 INVALID_ORIGIN` khi `Origin` không thuộc danh sách cho phép (`CLIENT_URL`).
  4. Helper kiểm tra ownership cho `Cart` / `Order` (`ensureResourceOwnership` / `findOwnedDocument`), trả `404 NOT_FOUND` cho cả trường hợp tài nguyên không tồn tại lẫn tài nguyên thuộc người khác để không rò rỉ dữ liệu cross-customer.
- **Frontend:** Tạo `ProtectedRoute` để bảo vệ route theo trạng thái đăng nhập/role (Visitor → chuyển `/login`, sai role → hiển thị trang `403` theo `DESIGN.md`), tích hợp vào `App.jsx` cho `/admin` (yêu cầu `ADMIN`) và `/account` (yêu cầu `CUSTOMER`), đồng thời cập nhật `authController.js` dùng chung chuẩn mã lỗi từ `spec.md`.

## Bối cảnh kỹ thuật

- **Ngôn ngữ/Phiên bản**: Node.js (CommonJS backend); React 19 + JSX (ES modules frontend)
- **Phụ thuộc chính**: Express 5.x, Mongoose 9.x, `jsonwebtoken`, `cors`, `dotenv` (backend); React 19, Vite 8, React Router DOM 7, Axios (frontend). Không thêm thư viện ngoài `package.json`.
- **Lưu trữ**: MongoDB — `users`, `carts` (`user` ref `User`), `orders` (`user` ref `User`). Không thêm field hay collection mới.
- **Kiểm thử**: `npm run lint`, `npm run build` (frontend); `node -c` và script kiểm thử Express middleware + MongoDB cho `401`/`403`/`404` và ownership `Cart`/`Order`.
- **Nền tảng đích**: React SPA + Express REST API.

## Kiểm tra Constitution

| Điều khoản | Tuân thủ | Ghi chú |
|---|---|---|
| Công nghệ nền tảng | ✅ | Dùng Express 5 middleware, Mongoose, `jsonwebtoken`, React Router DOM 7 |
| Quy ước code | ✅ | `authMiddleware.js` (camelCase + hậu tố `Middleware`), `ProtectedRoute.jsx`, `ForbiddenPage.jsx` (PascalCase) |
| Bảo mật & Phân quyền | ✅ | Nạp user từ DB ở mỗi request; không lộ lý do 401, tên role yêu cầu hay dữ liệu cross-customer |
| Phạm vi & Cấu trúc | ✅ | Không tạo endpoint nghiệp vụ giả ngoài FR; cung cấp middleware/guard sẵn sàng cho `catalog`, `customer`, `admin` |

## Hợp đồng lỗi chuẩn (`Q-ACL-002`)

Mọi phản hồi lỗi từ authorization layer và `authController` dùng chung format:

```json
{
  "message": "Thông báo thân thiện cho người dùng",
  "error": {
    "code": "UNAUTHENTICATED"
  }
}
```

| HTTP | `error.code` | Khi nào | `message` |
|---|---|---|---|
| `401` | `UNAUTHENTICATED` | Thiếu cookie, JWT sai chữ ký/hết hạn/hỏng, user không còn tồn tại | `"Vui lòng đăng nhập để tiếp tục."` |
| `403` | `FORBIDDEN` | Đã đăng nhập nhưng sai role | `"Bạn không có quyền thực hiện thao tác này."` |
| `403` | `ACCOUNT_UNAVAILABLE` | Role ngoài `CUSTOMER`/`ADMIN` | `"Tài khoản hiện không thể đăng nhập. Vui lòng liên hệ cửa hàng để được hỗ trợ."` |
| `403` | `INVALID_ORIGIN` | Method ghi có `Origin` không nằm trong danh sách cho phép | `"Yêu cầu không hợp lệ."` |
| `404` | `NOT_FOUND` | Tài nguyên (`Cart`/`Order`) không tồn tại hoặc không thuộc actor | `"Không tìm thấy dữ liệu."` |
| `500` | `INTERNAL_ERROR` | Lỗi DB hoặc lỗi không lường trước | `"Đã xảy ra lỗi. Vui lòng thử lại sau."` |

> **Quy tắc log & bảo mật:** Mọi trường hợp `401` trả về cùng một body ở trên; nguyên nhân thật (`missing_cookie`, `jwt_invalid`, `jwt_expired`, `user_not_found`) chỉ ghi log ở server kèm `route` và `userId` (nếu có).

## Cấu trúc dự án (file liên quan)

```text
backend/
├── middlewares/
│   └── authMiddleware.js            # authenticate, requireRole, verifyOrigin, assertOwnership
├── controllers/
│   └── authController.js            # Đồng bộ format { message, error: { code } } cho getCurrentSession / login
└── server.js                        # Áp dụng verifyOrigin cho các request ghi (/api/*)

frontend/
├── src/
│   ├── components/
│   │   └── ProtectedRoute.jsx       # Guard kiểm tra isLoadingSession, user, allowedRoles
│   ├── pages/
│   │   ├── ForbiddenPage.jsx        # Trang thông báo 403 theo DESIGN.md
│   │   └── ForbiddenPage.css        # Style đồng bộ DESIGN.md
│   └── App.jsx                      # Bảo vệ /admin (ADMIN), /account (CUSTOMER), điều hướng theo role
```

## Sơ đồ luồng xử lý chính

```text
Request tới API được bảo vệ (ví dụ: Admin / Cart / Order)
  → verifyOrigin (nếu POST/PUT/PATCH/DELETE và có header Origin ≠ CLIENT_URL → 403 INVALID_ORIGIN)
  → authenticate
      ├── Đọc cookie bloomify_token (thiếu → log server → 401 UNAUTHENTICATED)
      ├── jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] }) (lỗi → log → 401 UNAUTHENTICATED)
      ├── User.findById(payload.sub).select('_id fullName email role') (không thấy → log → 401 UNAUTHENTICATED)
      ├── Kiểm tra user.role ∈ ['CUSTOMER', 'ADMIN'] (không hợp lệ → 403 ACCOUNT_UNAVAILABLE)
      └── Gán req.user = { id, fullName, email, role }
  → requireRole('ADMIN') hoặc requireRole('CUSTOMER') (sai role → 403 FORBIDDEN)
  → Handler / Ownership check (resource.user !== req.user.id → 404 NOT_FOUND)

Frontend Route Guard (ProtectedRoute)
  → isLoadingSession === true → hiển thị trạng thái chờ gọn nhẹ
  → !user → <Navigate to="/login" state={{ from: location.pathname }} replace />
  → allowedRoles && !allowedRoles.includes(user.role) → hiển thị <ForbiddenPage /> (403)
  → Hợp lệ → render children
```
