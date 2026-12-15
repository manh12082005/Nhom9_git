---
description: "Danh sách công việc triển khai Quản lý sản phẩm Admin"
---

# Công việc: Quản lý sản phẩm (Admin Product Management)

**Đầu vào**: [spec.md](./spec.md), [plan.md](./plan.md)

## Giai đoạn 1: Thiết lập

- [x] T001 Xác minh model Product/Category, routes, router SPA và dependency hiện tại trong `backend/models`, `backend` và `frontend/src`
- [x] T002 [P] Kiểm kê dữ liệu `stock`, URL ảnh, category refs và endpoint catalog đang dùng trong `backend/seed.js`, `backend/models/Product.js` và `frontend/src`

---

## Giai đoạn 2: Nền tảng (Schema, validation và RBAC)

- [x] T003 Thêm enum `availability` (`AVAILABLE`/`UNAVAILABLE`) mặc định `AVAILABLE` và tạo script backfill Product legacy an toàn trong `backend/models/Product.js` và `backend/scripts/migrateProductAvailability.js`
- [x] T004 Ghi quyết định giữ nguyên `stock` cho tới khi nhóm duyệt migration inventory trong `backend/models/Product.js` và `.sdd/features/admin/feat-admin-product-management/plan.md`
- [x] T005 [P] Chuẩn hóa validation giá, ObjectId, category status và API error envelope trong `backend/controllers/productController.js`
- [x] T006 Bảo vệ Admin product routes bằng authentication và role `ADMIN` trong `backend/routes/api/v1/adminRoutes.js`

---

## Giai đoạn 3: Câu chuyện người dùng 1 — Admin quản lý sản phẩm (P1) 🎯 MVP

**Mục tiêu**: Admin tạo, xem, sửa sản phẩm và nhìn thấy cả hai trạng thái availability.

**Nghiệm thu độc lập**: CRUD thành công; giá không âm; sản phẩm mới không thể dùng category Inactive; Admin vẫn xem/sửa sản phẩm đang gắn category Inactive; stock không quyết định availability.

- [x] T007 [P] [US1] Tạo endpoint list/detail/create/update product Admin với filter, search và pagination trong `backend/routes/api/v1/adminRoutes.js`
- [x] T008 [US1] Cài đặt controller CRUD, safe DTO và kiểm tra category Active khi tạo mới trong `backend/controllers/productController.js`
- [x] T009 [US1] Cài đặt cập nhật sản phẩm hiện hữu, cho phép giữ category Inactive hiện tại trong `backend/controllers/productController.js`
- [x] T010 [P] [US1] Tạo Axios service cho Admin product CRUD và public catalog reads trong `frontend/src/services/productService.js`
- [x] T011 [US1] Thiết kế và dựng trang Sản phẩm trong AdminLayout dùng chung: toolbar tìm kiếm/lọc, bảng thumbnail–tên–danh mục–giá–availability và form tạo/sửa responsive trong `frontend/src/pages/admin/ProductManagementPage.jsx`
- [x] T012 [US1] Đăng ký route trang sản phẩm trong AdminLayout dùng chung và điều hướng sidebar trong `frontend/src/App.jsx` và `frontend/src/components/admin/AdminSidebar.jsx`

---

## Giai đoạn 4: Câu chuyện người dùng 2 — Đổi availability và đồng bộ catalog (P1)

**Mục tiêu**: Admin chủ động bật/tắt sản phẩm; catalog công khai chỉ trả Available.

**Nghiệm thu độc lập**: Đổi trạng thái được lưu server-side; Admin vẫn thấy hai trạng thái; khách không nhận sản phẩm Unavailable ở danh sách/chi tiết công khai.

- [x] T013 [P] [US2] Thêm endpoint đặt availability với allowlist enum trong `backend/routes/api/v1/adminRoutes.js`
- [x] T014 [US2] Cài đặt cập nhật availability không suy diễn từ stock trong `backend/controllers/productController.js`
- [x] T015 [US2] Lọc `AVAILABLE` trong endpoint catalog list và product detail công khai trong `backend/controllers/productController.js`
- [x] T016 [P] [US2] Thêm thao tác đổi trạng thái và thông báo thành công/thất bại trong `frontend/src/pages/admin/ProductManagementPage.jsx`
- [x] T017 [US2] Cập nhật seed data với trạng thái sản phẩm mẫu trong `backend/seed.js`
- [x] T018 [US2] Xác minh Cart/checkout chặn Product không còn Available: `cartService.addItem` kiểm tra `status`, `orderService.createOrder` kiểm tra từng cart item trong transaction; Admin availability update đồng bộ trường tương thích `status` trong `backend/controllers/productController.js`

---

## Giai đoạn 5: Hoàn thiện và Kiểm tra chéo

- [ ] T019 [P] Rà soát responsive, preview ảnh, form validation, focus/keyboard và bảo đảm UI không hiển thị số tồn kho trong `frontend/src/pages/admin/ProductManagementPage.jsx`
- [x] T020 Xác minh API catalog/product detail lọc `availability`, Cart/checkout kiểm tra trạng thái tương thích `status`, Admin đổi availability đồng bộ cả hai field trong `backend/controllers/productController.js`, `backend/services/cartService.js` và `backend/services/orderService.js`
- [x] T021 Đối chiếu FR-PROD-001..004 và các quyết định Q-PROD-001..003 với `spec.md`; giữ stock, dùng URL ảnh và không tạo inventory logic
- [x] T022 Thêm cờ `isFeatured` cho Product, API Admin validation/serialization và checkbox trong form sản phẩm; chỉ bó hoa thành phẩm được phép nổi bật.

  **Bằng chứng:** `Product` schema mặc định `false`; controller Admin xác thực và trả cờ; Product Management form cho chọn/lưu và bảng thể hiện; backend syntax checks, frontend build và `git diff --check` đạt. Không chạy test suite trong phiên này.

---

## Ma trận FR ↔ Task

| FR | Task(s) | Ghi chú |
|---|---|---|
| FR-PROD-001 | T007–T012 | Admin CRUD |
| FR-PROD-002 | T004, T013–T014, T016 | Availability do Admin đặt |
| FR-PROD-003 | T005, T008–T009 | Category status khi tạo/sửa |
| FR-PROD-004 | T015, T018 | Ẩn Unavailable khỏi catalog, chặn checkout phù hợp |
| FR-PROD-005 | T022 | Admin chỉ đánh dấu bó hoa thành phẩm Featured |
| NFR-PROD-001 | T006–T008, T013 | RBAC và kiểm tra server-side |
| NFR-PROD-002 | T003–T004 | Migration và quy ước giá/status |

## Phụ thuộc và triển khai

- Thứ tự: schema/RBAC → US1 → US2; US2 phụ thuộc field availability và endpoint catalog.
- Cơ hội song song: T005/T006; trong US1, service/UI có thể triển khai khi API contract được thống nhất.
- MVP: US1 + availability status server-side; US2 là yêu cầu phát hành để đảm bảo trạng thái phản ánh đúng catalog khách.
- Phụ thuộc feature category management, auth access control, catalog browsing, customer cart/order.
