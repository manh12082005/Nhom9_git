---
description: "Danh sách công việc triển khai Quản lý tài khoản khách hàng Admin"
---

# Công việc: Quản lý tài khoản khách hàng (Admin Customer Management)

**Đầu vào**: [spec.md](./spec.md), [plan.md](./plan.md)

## Giai đoạn 1: Thiết lập

- [x] T001 Xác minh User schema, auth middleware, JWT claims và API response patterns trong `backend/models/User.js`, `backend` và `.sdd/features/auth`; trước triển khai không có auth route/middleware
- [x] T002 [P] Xác định allowlist tối thiểu Customer từ spec và privacy rule trong `backend/models/User.js` và `.sdd/features/admin/feat-admin-customer-management/spec.md`

---

## Giai đoạn 2: Nền tảng (Privacy, safe DTO và RBAC)

- [x] T003 Tạo serializer/DTO allowlist không bao gồm password/hash/token cho response quản trị trong `backend/controllers/adminCustomerController.js`
- [x] T004 Bảo vệ customer management routes bằng authentication và role `ADMIN` trong `backend/routes/api/v1/adminRoutes.js`
- [x] T005 Chuẩn hóa pagination, search validation và API error envelope trong `backend/controllers/adminCustomerController.js`

---

## Giai đoạn 3: Câu chuyện người dùng 1 — Admin tra cứu Customer (P1) 🎯 MVP

**Mục tiêu**: Admin tìm kiếm và xem thông tin cơ bản Customer, không lộ dữ liệu xác thực.

**Nghiệm thu độc lập**: Chỉ role CUSTOMER xuất hiện; tìm kiếm/phân trang hoạt động; Admin response không chứa password, hash hoặc token; Customer/Visitor bị từ chối endpoint.

- [x] T006 [P] [US1] Tạo endpoint danh sách Customer có search theo trường được phép và pagination trong `backend/routes/api/v1/adminRoutes.js`
- [x] T007 [US1] Cài đặt truy vấn chỉ lấy User role `CUSTOMER` và áp dụng safe projection/DTO trong `backend/controllers/adminCustomerController.js`
- [x] T008 [US1] Tạo endpoint chi tiết Customer theo ObjectId, trả 404 an toàn khi không tồn tại trong `backend/routes/api/v1/adminRoutes.js` và `backend/controllers/adminCustomerController.js`
- [x] T009 [P] [US1] Tạo Axios service list/detail/status Customer trong `frontend/src/services/customerService.js`
- [x] T010 [US1] Thiết kế trang Khách hàng trong AdminLayout dùng chung: tìm kiếm, bảng thông tin allowlist, pagination, empty/no results/error/loading và drawer chi tiết trong `frontend/src/pages/admin/CustomerManagementPage.jsx`
- [x] T011 [US1] Đăng ký route trang Khách hàng trong AdminLayout dùng chung và liên kết sidebar trong `frontend/src/App.jsx` và `frontend/src/components/admin/AdminSidebar.jsx`

---

## Giai đoạn 4: Câu chuyện người dùng 2 — Quản lý trạng thái tài khoản (P2, phụ thuộc quyết định)

**Mục tiêu**: Thêm khóa/mở tài khoản sau khi nhóm chốt policy status, hiệu lực phiên và quyền thao tác.

**Nghiệm thu độc lập**: Chỉ transition được policy cho phép được chấp nhận; lịch sử đơn được giữ; trạng thái tài khoản tác động tới đăng nhập/API theo spec đã cập nhật.

- [x] T012 [US2] Cập nhật spec: ACTIVE/INACTIVE, Admin được khóa/mở và INACTIVE bị từ chối ở login/API trong `spec.md`
- [x] T013 [US2] Thêm status field/index/default và script backfill Customer legacy trong `backend/models/User.js` và `backend/scripts/migrateCustomerStatus.js`
- [x] T014 [P] [US2] Thêm endpoint đổi status Customer giữa ACTIVE/INACTIVE trong `backend/routes/api/v1/adminRoutes.js` và `backend/controllers/adminCustomerController.js`
- [x] T015 [US2] Cập nhật auth middleware để từ chối tài khoản Inactive theo DB status hiện hành trong `backend/middleware/authenticateMiddleware.js`
- [x] T016 [P] [US2] Thêm control status, nhãn trạng thái và xác nhận thao tác trong drawer theo policy đã duyệt trong `frontend/src/pages/admin/CustomerManagementPage.jsx`
- [x] T017 [US2] Cung cấp Customer ACTIVE/INACTIVE counts nhất quán cho Dashboard endpoint trong `backend/controllers/adminDashboardController.js`

---

## Giai đoạn 5: Hoàn thiện và Kiểm tra chéo

- [ ] T018 [P] Rà soát responsive, bàn phím/focus, dữ liệu cá nhân hiển thị tối thiểu và trạng thái tải/rỗng/lỗi trong `frontend/src/pages/admin/CustomerManagementPage.jsx`
- [x] T019 Xác minh mọi endpoint list/detail/status có RBAC và safe DTO trong `backend/routes/api/v1/adminRoutes.js` và `backend/controllers/adminCustomerController.js`
- [x] T020 Đối chiếu FR-USER-001..003, NFR-USER-001..002 và ghi policy ACTIVE/INACTIVE đã chốt trong `spec.md`

---

## Ma trận FR ↔ Task

| FR | Task(s) | Ghi chú |
|---|---|---|
| FR-USER-001 | T005–T011 | Tra cứu/list/detail Customer |
| FR-USER-002 | T012–T017 | Có điều kiện; cần chốt policy trước triển khai |
| FR-USER-003 | T003, T007–T009, T019 | Loại toàn bộ dữ liệu xác thực |
| NFR-USER-001 | T004, T006–T008, T014 | RBAC tại server |
| NFR-USER-002 | T003, T007–T009, T019 | Safe DTO/projection |

## Phụ thuộc và triển khai

- US1 độc lập sau auth/access-control; US2 dùng policy ACTIVE/INACTIVE đã chốt; chỉ Q-USER-003 về trường lookup còn mở.
- Cơ hội song song: T003/T004/T005; sau contract, UI T009–T010 có thể làm song song với endpoint.
- MVP: US1 tra cứu an toàn; không bật thao tác trạng thái trước khi FR-USER-002 được làm rõ.
- Tất cả task theo checklist `- [ ] Tnnn [P?] [US?] ...` và có đường dẫn file cụ thể.
