---
description: "Danh sách công việc triển khai Quản lý đơn hàng Admin"
---

# Công việc: Quản lý và xử lý đơn hàng (Admin Order Management)

**Đầu vào**: [spec.md](./spec.md), [plan.md](./plan.md)

## Giai đoạn 1: Thiết lập

- [x] T001 Xác minh Order schema, customer order contract, auth middleware và frontend router trong `backend/models/Order.js`, `backend` và `frontend/src`
- [x] T002 [P] Đối chiếu enum năm trạng thái, snapshot fields và dữ liệu đơn hiện hữu trong `backend/models/Order.js` và `backend/seed.js`

---

## Giai đoạn 2: Nền tảng (State transition, metadata và RBAC)

- [x] T003 Thêm cancellation actor, timestamp và reason vào Order schema với nullable defaults cho đơn cũ trong `backend/models/Order.js`
- [x] T004 [P] Tạo validator transition matrix cho status enum hiện hữu trong `backend/controllers/orderController.js`
- [x] T005 Bảo vệ Admin order routes bằng authentication và role `ADMIN` trong `backend/routes/api/v1/adminRoutes.js`
- [x] T006 Chuẩn hóa API envelope, status code và validation lỗi trong `backend/controllers/orderController.js`

---

## Giai đoạn 3: Câu chuyện người dùng 1 — Admin theo dõi đơn hàng (P1) 🎯 MVP

**Mục tiêu**: Admin xem danh sách/chi tiết toàn bộ đơn và cập nhật trạng thái hợp lệ.

**Nghiệm thu độc lập**: Admin truy vấn được orders; list/detail không lộ dữ liệu bí mật; transition tiến hợp lệ thành công; lùi trạng thái/trạng thái cuối bị từ chối.

- [x] T007 [P] [US1] Tạo endpoint list orders có filter status, search và pagination trong `backend/routes/api/v1/adminRoutes.js`
- [x] T008 [US1] Cài đặt controller list/detail với populate Customer an toàn và giữ snapshot items trong `backend/controllers/orderController.js`
- [x] T009 [US1] Tạo endpoint chuyển trạng thái Admin trong `backend/routes/api/v1/adminRoutes.js`
- [x] T010 [US1] Kiểm tra transition hợp lệ và thực hiện conditional update theo status hiện hành trong `backend/controllers/orderController.js`
- [x] T011 [P] [US1] Tạo Axios service list/detail/update status trong `frontend/src/services/orderService.js`
- [x] T012 [US1] Thiết kế trang Đơn hàng trong AdminLayout dùng chung: bộ lọc/tìm kiếm, bảng đơn có nhãn trạng thái, loading/error/empty và panel chi tiết snapshot/timeline trong `frontend/src/pages/admin/OrderManagementPage.jsx`
- [x] T013 [US1] Đăng ký route Đơn hàng trong AdminLayout dùng chung và liên kết sidebar trong `frontend/src/App.jsx` và `frontend/src/components/admin/AdminSidebar.jsx`

---

## Giai đoạn 4: Câu chuyện người dùng 2 — Hủy đơn theo vai trò (P1)

**Mục tiêu**: Admin hủy PENDING/CONFIRMED theo policy; Customer chỉ hủy PENDING của mình; lưu cancellation metadata.

**Nghiệm thu độc lập**: Customer không thể hủy đơn người khác hoặc đơn ngoài PENDING; Admin hủy CONFIRMED phải có lý do; actor/time/reason được lưu; Admin hủy SHIPPING luôn bị từ chối theo quyết định ACCEPTED ngày 2026-12-15.

- [x] T014 [US2] Cài đặt hủy PENDING/CONFIRMED phía Admin; bắt buộc lý do cho CONFIRMED và lưu actor/time/reason trong `backend/controllers/orderController.js`
- [x] T015 [US2] Cài đặt Customer cancel endpoint kiểm tra quyền sở hữu và chỉ cho PENDING trong `backend/routes/api/v1/orderRoutes.js`
- [x] T016 [US2] Bổ sung customer order service gọi endpoint cancel trong `frontend/src/services/orderService.js`
- [ ] T017 [P] [US2] Thiết kế thao tác chuyển trạng thái và hộp thoại xác nhận hủy yêu cầu lý do khi cần trong `frontend/src/pages/admin/OrderManagementPage.jsx`
- [x] T018 [US2] Thêm hiển thị metadata hủy trong chi tiết đơn Admin trong `frontend/src/pages/admin/OrderManagementPage.jsx`
- [x] T019 [US2] Giữ hành vi hiện tại: từ chối Admin hủy SHIPPING theo Q-ORDER-ADMIN-001 [ACCEPTED / DEFERRED] trong `backend/controllers/orderController.js`

---

## Giai đoạn 5: Hoàn thiện và Kiểm tra chéo

- [ ] T020 [P] Rà soát responsive, keyboard/focus, nhãn trạng thái, form lý do và trạng thái tải/lỗi theo `DESIGN.md` trong `frontend/src/pages/admin/OrderManagementPage.jsx`
- [x] T021 Đối chiếu route Admin/Customer, ownership, conditional updates và cancellation metadata trong `backend/routes/api/v1` và `backend/controllers/orderController.js`
- [x] T022 Đối chiếu FR-ORDER-ADMIN-001..004 với transition matrix trong `backend/controllers/orderController.js` và `spec.md`
- [x] T023 [US3] Thêm thao tác Customer hủy đơn PENDING và xác nhận nhận hàng cho đơn SHIPPING trong history/detail; API kiểm tra ownership và cập nhật có điều kiện sang CANCELLED/COMPLETED.
  **Bằng chứng:** endpoint nhận hàng lọc đồng thời theo order ID, `user` hiện tại và status `SHIPPING`; UI chỉ hiện thao tác tương ứng theo status. Backend syntax check và frontend production build đạt; chưa chạy test suite.

---

## Ma trận FR ↔ Task

| FR | Task(s) | Ghi chú |
|---|---|---|
| FR-ORDER-ADMIN-001 | T004, T007–T013 | Admin list/detail/transition |
| FR-ORDER-ADMIN-002 | T015–T016, T023 | Customer hủy PENDING đơn của mình |
| FR-ORDER-ADMIN-003 | T003, T014, T017–T018 | Reason và audit metadata khi Admin hủy CONFIRMED |
| FR-ORDER-ADMIN-004 | T019 | DEFERRED: không cho Admin hủy SHIPPING; không thay đổi vận chuyển |
| FR-ORDER-ADMIN-005 | T023 | Customer xác nhận đã nhận chỉ cho đơn SHIPPING thuộc mình |
| NFR-ORDER-ADMIN-001 | T005, T008, T010, T015, T023 | RBAC và ownership server-side |
| NFR-ORDER-ADMIN-002 | T003, T010, T014–T015, T023 | State và metadata được lưu nhất quán |

## Phụ thuộc và triển khai

- US1 cần auth/access-control; US2 tích hợp customer-order và dùng metadata/schema nền.
- Cơ hội song song: T004/T005/T006; sau API contract, service/UI có thể làm song song với backend.
- MVP: US1 list/detail và chuyển trạng thái hợp lệ; hoàn thiện US2 trước khi mở tính năng hủy cho các vai trò.
- Chưa thêm payment/refund/shipping integrations vì ngoài phạm vi spec.
