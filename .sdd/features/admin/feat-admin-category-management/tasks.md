---
description: "Danh sách công việc triển khai Quản lý danh mục Admin"
---

# Công việc: Quản lý danh mục (Admin Category Management)

**Đầu vào**: [spec.md](./spec.md), [plan.md](./plan.md)

## Giai đoạn 1: Thiết lập

- [x] T001 Xác minh package, router, API prefix và auth/RBAC trong `backend/package.json`, `frontend/package.json`, `frontend/src` và `backend`; ghi nhận auth/routes chưa tồn tại
- [x] T002 [P] Đối chiếu model Category/Product và dữ liệu category legacy trong `backend/models/Category.js`, `backend/models/Product.js` và `backend/seed.js`

---

## Giai đoạn 2: Nền tảng (Schema, xác thực và hợp đồng)

- [x] T003 Thêm `status` enum `ACTIVE`/`INACTIVE` mặc định `ACTIVE` và tạo script backfill idempotent trong `backend/models/Category.js` và `backend/scripts/migrateCategoryStatus.js`
- [x] T004 [P] Chuẩn hóa response envelope và lỗi validation/duplicate/ObjectId cho API Admin trong `backend/controllers/categoryController.js` và `backend/utils/apiResponse.js`
- [x] T005 Bảo vệ toàn bộ route danh mục Admin bằng Bearer JWT và role `ADMIN` trong `backend/routes/api/v1/adminRoutes.js` và `backend/middleware`
- [x] T006 Cập nhật dữ liệu seed danh mục thể hiện status Active trong `backend/seed.js`

---

## Giai đoạn 3: Câu chuyện người dùng 1 — Admin quản lý danh mục (P1) 🎯 MVP

**Mục tiêu**: Admin tạo, xem, sửa và đổi trạng thái; liên kết sản phẩm hiện hữu được bảo toàn.

**Nghiệm thu độc lập**: Admin CRUD được danh mục; trạng thái chỉ nhận ACTIVE/INACTIVE; tắt danh mục không đổi `Product.category`; trùng tên trả lỗi có thể hiểu.

- [x] T007 [P] [US1] Tạo endpoint danh sách, chi tiết, tạo mới và cập nhật danh mục Admin trong `backend/routes/api/v1/adminRoutes.js`
- [x] T008 [US1] Cài đặt controller kiểm tra input, ObjectId, duplicate key và trả DTO danh mục trong `backend/controllers/categoryController.js`
- [x] T009 [US1] Cài đặt cập nhật status rõ ràng không xóa danh mục hoặc sửa Product reference trong `backend/controllers/categoryController.js`
- [x] T010 [P] [US1] Tạo service Axios gọi API list/detail/create/update/status trong `frontend/src/services/categoryService.js`
- [x] T011 [US1] Thiết kế và dựng khung Admin dùng chung gồm sidebar điều hướng responsive, breadcrumb, vùng nội dung và trạng thái active nav trong `frontend/src/components/admin/AdminLayout.jsx` và `frontend/src/components/admin/AdminSidebar.jsx`
- [x] T012 [US1] Thiết kế trang Danh mục theo plan: toolbar tìm kiếm/lọc, bảng danh mục, form tạo/sửa, xác nhận vô hiệu hóa, loading/empty/error và feedback trong `frontend/src/pages/admin/CategoryManagementPage.jsx`; gắn route/layout trong `frontend/src/App.jsx`

---

## Giai đoạn 4: Câu chuyện người dùng 2 — Catalog chỉ lọc danh mục Active (P1)

**Mục tiêu**: Khách chỉ nhận danh mục Active trong bộ lọc; sản phẩm hiện hữu giữ nguyên category reference.

**Nghiệm thu độc lập**: Endpoint công khai không trả Inactive; re-activate đưa danh mục trở lại filter; endpoint không làm đổi Product.

- [x] T013 [P] [US2] Thêm endpoint công khai chỉ truy vấn danh mục `ACTIVE` trong `backend/routes/api/v1/categoryRoutes.js`
- [x] T014 [US2] Tạo controller danh sách category Active theo response envelope dùng chung trong `backend/controllers/categoryController.js`
- [x] T015 [US2] Expose danh sách category Active cho catalog filters qua `frontend/src/services/categoryService.js`; repo chưa có catalog service/page để nối trực tiếp
- [x] T016 [US2] Chặn tạo Product mới nếu category không tồn tại hoặc Inactive trong `backend/controllers/productController.js`
- [x] T017 [US2] Cho phép cập nhật Product hiện hữu giữ nguyên category Inactive nhưng từ chối chuyển sang category Inactive trong `backend/controllers/productController.js`

---

## Giai đoạn 5: Hoàn thiện và Kiểm tra chéo

- [ ] T018 [P] Rà soát responsive, bàn phím/focus, tương phản, nhãn trạng thái và các trạng thái tải/rỗng/lỗi theo `DESIGN.md` trong `frontend/src/components/admin/AdminLayout.jsx` và `frontend/src/pages/admin/CategoryManagementPage.jsx`
- [x] T019 Đối chiếu Q-CAT-001: giữ Product Available trong catalog tổng/tìm kiếm, bỏ category Inactive khỏi filter; đồng bộ `spec.md`, `plan.md` và product contract
- [x] T020 Đối chiếu FR-CAT-001..003 với API/RBAC, giữ Product reference và category filter Active trong `spec.md`

---

## Ma trận FR ↔ Task

| FR | Task(s) | Ghi chú |
|---|---|---|
| FR-CAT-001 | T003, T007–T012 | CRUD và chuyển trạng thái Admin |
| FR-CAT-002 | T009, T016–T017 | Giữ liên kết và kiểm soát danh mục khi tạo/sửa Product |
| FR-CAT-003 | T013–T015 | Danh sách công khai chỉ gồm Active |
| NFR-CAT-001 | T005, T007–T008 | RBAC ở server |
| NFR-CAT-002 | T009, T016–T017 | Nhất quán status giữa category và product |

## Phụ thuộc và triển khai

- Thứ tự: nền tảng → US1 → US2; US2 phụ thuộc schema/status từ US1.
- Cơ hội chạy song song: T004/T006; trong US1, UI/service (T010–T011) có thể làm song song với API sau khi thống nhất contract.
- MVP: US1 cùng các kiểm tra Product tạo mới cần thiết; hoàn thiện public filter ở US2 trước khi phát hành catalog tích hợp.
- Chưa có test runner cấu hình trong repo; ưu tiên không tự thêm framework. Nghiệm thu theo checklist, kiểm tra API/UI thủ công.
