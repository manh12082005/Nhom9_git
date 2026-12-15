---
description: "Danh sách công việc triển khai Dashboard Admin"
---

# Công việc: Dashboard quản trị (Admin Dashboard)

**Đầu vào**: [spec.md](./spec.md), [plan.md](./plan.md)

## Giai đoạn 1: Thiết lập

- [x] T001 Xác minh Product/Order/User schema, auth/RBAC, router SPA và status contracts từ các feature Admin liên quan
- [x] T002 [P] Kiểm kê đường dẫn trang quản trị và quy ước visual/responsive trong `frontend/src` và `DESIGN.md`

---

## Giai đoạn 2: Nền tảng (Metric contract và quyền truy cập)

- [x] T003 Chốt response DTO cho product/order/customer metric và zero-fill enum states trong `backend/controllers/adminDashboardController.js`
- [x] T004 Bảo vệ dashboard endpoint bằng authentication và role `ADMIN` trong `backend/routes/api/v1/adminRoutes.js`
- [x] T005 [P] Xác định shortcut routes khớp với các trang quản trị được đăng ký trong `frontend/src/App.jsx`

---

## Giai đoạn 3: Câu chuyện người dùng 1 — Admin xem tổng quan sản phẩm và đơn (P1) 🎯 MVP

**Mục tiêu**: Admin thấy số sản phẩm theo availability, số đơn theo năm trạng thái và shortcut tới công cụ quản trị.

**Nghiệm thu độc lập**: Count khớp dữ liệu nguồn; trạng thái không có bản ghi trả 0; endpoint từ chối non-admin; shortcut mở đúng trang.

- [x] T006 [P] [US1] Tạo endpoint `GET /api/v1/admin/dashboard` trong `backend/routes/api/v1/adminRoutes.js`
- [x] T007 [US1] Aggregate counts Product theo enum availability và zero-fill kết quả trong `backend/controllers/adminDashboardController.js`
- [x] T008 [US1] Aggregate counts Order theo PENDING/CONFIRMED/SHIPPING/COMPLETED/CANCELLED trong `backend/controllers/adminDashboardController.js`
- [x] T009 [P] [US1] Tạo Axios service lấy dashboard metrics trong `frontend/src/services/dashboardService.js`
- [x] T010 [US1] Thiết kế dashboard trong AdminLayout dùng chung: tiêu đề, nhóm metric theo sản phẩm/đơn, shortcut quản trị, loading skeleton, lỗi/thử lại và zero state trong `frontend/src/pages/admin/AdminDashboardPage.jsx`
- [x] T011 [US1] Đăng ký dashboard route trong AdminLayout dùng chung và đặt làm trang tổng quan Admin trong `frontend/src/App.jsx` và `frontend/src/components/admin/AdminSidebar.jsx`

---

## Giai đoạn 4: Câu chuyện người dùng 2 — Xem Customer metrics (P2)

**Mục tiêu**: Hiển thị số Customer ACTIVE/INACTIVE theo chính sách FR-16 đã chốt.

**Nghiệm thu độc lập**: Dashboard counts dùng cùng enum/status với customer management; mỗi nhóm trạng thái có số 0 nếu không có tài khoản.

- [x] T012 [US2] Cập nhật FR-16 và customer management plan/task theo chính sách ACTIVE/INACTIVE đã xác nhận
- [x] T013 [US2] Aggregate Customer counts theo status ACTIVE/INACTIVE đã chốt trong `backend/controllers/adminDashboardController.js`
- [x] T014 [US2] Mở rộng dashboard DTO/service cho Customer metrics trong `backend/controllers/adminDashboardController.js` và `frontend/src/services/dashboardService.js`
- [x] T015 [US2] Bổ sung nhóm Customer status metrics theo cùng ngôn ngữ hiển thị/nhãn trạng thái sau khi enum được chốt trong `frontend/src/pages/admin/AdminDashboardPage.jsx`

---

## Giai đoạn 5: Hoàn thiện và Kiểm tra chéo

- [ ] T016 [P] Rà soát responsive metric grid, WCAG contrast, text labels, keyboard/focus và loading/error/zero state trong `frontend/src/pages/admin/AdminDashboardPage.jsx`
- [x] T017 Đối chiếu metric counts với các trạng thái Product/Order/Customer trong các model và Admin feature contracts
- [x] T018 Tính doanh thu lũy kế từ Order `COMPLETED` `totalAmount` snapshot cộng CustomFlowerRequest `COMPLETED` item `unitPrice × quantity` snapshots; thêm test zero, filter status và lỗi nguồn cô lập
- [x] T021 Hiển thị doanh thu đơn đã giao trên dashboard, ghi rõ quy tắc và trạng thái lỗi riêng trong `frontend/src/pages/admin/AdminDashboardPage.jsx`
- [x] T019 Xác minh FR-DASH-001..005, RBAC, shortcuts và zero state theo tiêu chí nghiệm thu trong `spec.md`; Admin route có auth+role middleware, các metric hiện có zero-fill, shortcut khớp routes, metric yêu cầu hoa có test lỗi độc lập
- [x] T020 Bổ sung số yêu cầu hoa PENDING và shortcut hàng đợi; bảo đảm lỗi metric phụ không làm mất metric vận hành trong `backend/controllers/adminDashboardController.js` và `frontend/src/pages/admin/AdminDashboardPage.jsx`

---

## Ma trận FR ↔ Task

| FR | Task(s) | Ghi chú |
|---|---|---|
| FR-DASH-001 | T003, T007, T010 | Product counts theo availability |
| FR-DASH-002 | T003, T008, T010 | Order counts theo năm trạng thái |
| FR-DASH-003 | T012–T015 | Customer ACTIVE/INACTIVE |
| FR-DASH-004 | T005, T010–T011 | Shortcut tới trang quản trị |
| FR-DASH-005 | T018, T021 | Tổng doanh thu lũy kế của Order và CustomFlowerRequest COMPLETED |
| NFR-DASH-001 | T004, T006 | RBAC Admin |
| NFR-DASH-002 | T007–T008, T017 | Số liệu phản ánh collection hiện hành |

## Phụ thuộc và triển khai

- US1 phụ thuộc availability contract của product management, status enum của order management và auth access-control.
- US2 phụ thuộc customer management policy; doanh thu chỉ tính đơn đã giao.
- Cơ hội song song: T007/T008; sau response contract, frontend service/UI có thể chạy song song với aggregation.
- MVP: product/order/customer counts, shortcut và tổng lũy kế snapshot của hai mục hoàn tất.
