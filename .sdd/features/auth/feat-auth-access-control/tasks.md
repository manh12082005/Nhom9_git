---
description: "Danh sách công việc triển khai Phân quyền Customer/Admin (feat-auth-access-control)"
---

# Công việc: Phân quyền Customer/Admin (`feat-auth-access-control`)

**Đầu vào**: [spec.md](./spec.md), [plan.md](./plan.md)

**Điều kiện tiên quyết**: `feat-auth-register` và `feat-auth-session` đã hoạt động; `User`, `Cart`, `Order` models có trường `role` / `user`.

## Giai đoạn 1: Backend Authorization Middleware & CSRF

- [x] **T001** Tạo `backend/middlewares/authMiddleware.js` với:
  - `authenticate`: đọc cookie `bloomify_token`, verify JWT `HS256`, nạp lại `User` từ MongoDB ở mỗi request, xử lý lỗi `401 UNAUTHENTICATED` đồng nhất (chỉ log chi tiết ở server) và `403 ACCOUNT_UNAVAILABLE` nếu role hỏng.
  - `requireRole(...allowedRoles)`: kiểm tra `req.user.role`, trả `403 FORBIDDEN` khi không đủ quyền.
  - `verifyOrigin`: kiểm tra `Origin` trên các method ghi (`POST`, `PUT`, `PATCH`, `DELETE`); cho qua nếu không có `Origin` (curl/Postman), trả `403 INVALID_ORIGIN` nếu `Origin` không khớp `CLIENT_URL`.
- [x] **T002** Bổ sung helper kiểm tra ownership (`isOwner`, `assertOwnership`) trong `backend/middlewares/authMiddleware.js` cho tài nguyên gắn `user` (`Cart`, `Order`), trả `404 NOT_FOUND` khi không tồn tại hoặc không thuộc actor hiện tại.
- [x] **T003** Gắn `verifyOrigin` vào `/api` trong `backend/server.js` và đồng bộ response lỗi `{ message, error: { code } }` trong `backend/controllers/authController.js` (`getCurrentSession`, `login`, `register`).

---

## Giai đoạn 2: Frontend Route Guards & UI Phân quyền

- [x] **T004** Tạo `frontend/src/components/ProtectedRoute.jsx`:
  - Chờ `isLoadingSession` hoàn tất trước khi quyết định điều hướng.
  - Nếu chưa đăng nhập (`!user`), điều hướng về `/login` kèm `state: { from: location.pathname }`.
  - Nếu có `allowedRoles` và `!allowedRoles.includes(user.role)`, hiển thị `ForbiddenPage`.
- [x] **T005** Tạo `frontend/src/pages/ForbiddenPage.jsx` và `ForbiddenPage.css` tuân thủ `DESIGN.md`:
  - Thông báo `"Bạn không có quyền thực hiện thao tác này."` (không lộ tên role yêu cầu), nút quay về trang chủ `/` tối thiểu `44px`.
- [x] **T006** Cập nhật `frontend/src/App.jsx` và `frontend/src/pages/LoginPage.jsx`:
  - Bảo vệ `/admin` bằng `<ProtectedRoute allowedRoles={["ADMIN"]}>` và thêm `/account` bảo vệ bằng `<ProtectedRoute allowedRoles={["CUSTOMER"]}>`.
  - Ẩn các liên kết/điều khiển không thuộc role hiện tại trên màn hình tổng quan `/`.
  - Cập nhật `LoginPage.jsx` hỗ trợ quay lại `location.state?.from` khi phù hợp với role hoặc điều hướng mặc định theo role.

---

## Giai đoạn 3: Kiểm tra & Nghiệm thu lát cắt dọc

- [x] **T007** Chạy `npm run lint` và `npm run build` tại `frontend/`, kiểm tra cú pháp Backend (`node -c`).
- [x] **T008** Kiểm tra tích hợp Backend theo `SC-ACL-001` → `SC-ACL-004`:
  - Visitor gọi route có `authenticate` → `401 UNAUTHENTICATED` (cùng body cho thiếu cookie / token sai / user bị xóa).
  - Customer gọi route `requireRole("ADMIN")` → `403 FORBIDDEN`.
  - Request `POST` với `Origin` lạ → `403 INVALID_ORIGIN`; không có `Origin` → cho qua.
  - Đổi role của user trong DB có hiệu lực ngay ở request kế tiếp mà không cần cấp lại token.
  - Ownership check trên `Cart`/`Order` giữa Customer A và Customer B → `404 NOT_FOUND` (không lộ dữ liệu B).
- [x] **T009** Cập nhật checkbox hoàn thành trong `tasks.md`, ghi `.sdd/agents_changelog.md` và `.sdd/shared_context.md`.

---

## Ma trận FR ↔ Task

| FR | Task(s) | Ghi chú |
|---|---|---|
| FR-ACL-001 | T001, T004, T005, T006 | Từ chối Customer truy cập chức năng Admin ở cả API và UI |
| FR-ACL-002 | T001, T004 | Từ chối Visitor (chưa xác thực) vào endpoint/route cần đăng nhập |
| FR-ACL-003 | T002, T008 | Xác minh ownership cho `Cart`/`Order`, trả `404 NOT_FOUND` |
| NFR-ACL-001 | T001, T003 | Chuẩn hóa middleware dùng chung + CSRF `verifyOrigin` |
| NFR-ACL-002 | T001, T003, T005 | Lỗi `401`/`403`/`404` không lộ lý do xác thực, role yêu cầu hay dữ liệu cá nhân |
