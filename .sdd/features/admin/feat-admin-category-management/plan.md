# Kế hoạch triển khai: Quản lý danh mục (Admin Category Management)

**Ngữ cảnh Speckit**: `feat-admin-category-management` | **Đặc tả**: [spec.md](./spec.md)

**Đầu vào**: Đặc tả tính năng, mã nguồn as-built và schema MongoDB/Mongoose hiện có.

## Tóm tắt

Triển khai luồng Admin tạo, xem, sửa và bật/tắt danh mục hoa; bổ sung trạng thái `ACTIVE`/`INACTIVE` vào `Category`; bảo toàn `category_id` của sản phẩm khi danh mục bị vô hiệu hóa; chỉ cung cấp danh mục Active cho bộ lọc catalog công khai; và từ chối tạo sản phẩm mới với danh mục Inactive. Không xóa vật lý danh mục hay tự chuyển sản phẩm sang danh mục khác.

## Bối cảnh kỹ thuật

**Ngôn ngữ/Phiên bản**: Node.js (CommonJS backend), Express 5, React 19 + JSX, Vite  
**Phụ thuộc chính**: Mongoose, Axios, React Router DOM, Bootstrap (xác minh theo package manifest)  
**Lưu trữ**: MongoDB; model hiện có `backend/models/Category.js` và tham chiếu `Product.category` trong `backend/models/Product.js`  
**Kiểm thử**: Chưa có test runner/script được cấu hình; xác minh theo hướng dẫn chạy/nghiệm thu dự án, không giả định Jest/Vitest.  
**Nền tảng đích**: React SPA + Express REST API.

## Kiểm tra Constitution

| Điều khoản | Tuân thủ | Ghi chú |
|---|---|---|
| Tech Stack | ✅ | Dùng MongoDB/Mongoose, Express 5, React 19 theo repo |
| Coding Standards | ✅ | Component PascalCase, JS camelCase, API kebab-case |
| API Format | ✅ | JSON envelope `{ success, data, error, meta }` nhất quán trong feature |
| DB Access | ✅ | Dùng Mongoose hiện hữu, không thêm ORM |
| Security & RBAC | ✅ | Route thay đổi danh mục yêu cầu đăng nhập và role `ADMIN`; danh mục công khai chỉ đọc |
| Data integrity | ✅ | Inactive là soft-disable; giữ tham chiếu sản phẩm |

## Cấu trúc dự án

```text
backend/
├── models/Category.js                 # Thêm status ACTIVE/INACTIVE
├── models/Product.js                  # Kiểm tra category Active lúc tạo mới
├── routes/                            # Tạo route module nếu chưa có
├── controllers/                       # Handler danh mục Admin/công khai
└── middleware/                        # Tái sử dụng auth/RBAC từ auth feature
frontend/src/
├── components/admin/
│   ├── AdminLayout.jsx                 # Khung quản trị dùng chung
│   └── AdminSidebar.jsx                # Điều hướng quản trị responsive
├── pages/admin/CategoryManagementPage.jsx
├── services/categoryService.js
└── App.jsx                            # Đăng ký route Admin theo router hiện hữu
```

## Sơ đồ luồng xử lý chính

```text
CategoryManagementPage → adminCategoryService → /api/v1/admin/categories
→ authenticate → authorize(ADMIN) → controller → Category model → MongoDB

Catalog filter → GET /api/v1/categories/active → chỉ trả status ACTIVE

Tạo Product → kiểm tra category tồn tại và ACTIVE phía server → tạo mới
```

## Hợp đồng API dự kiến

| Method / Path | Quyền | Hành vi |
|---|---|---|
| `GET /api/v1/admin/categories` | ADMIN | Danh sách gồm Active và Inactive; hỗ trợ filter/search nếu cần cho UI |
| `POST /api/v1/admin/categories` | ADMIN | Tạo danh mục, mặc định Active |
| `GET /api/v1/admin/categories/:categoryId` | ADMIN | Chi tiết danh mục |
| `PUT /api/v1/admin/categories/:categoryId` | ADMIN | Cập nhật thông tin danh mục |
| `PATCH /api/v1/admin/categories/:categoryId/status` | ADMIN | Đặt Active/Inactive |
| `GET /api/v1/categories/active` | Công khai | Danh sách danh mục Active cho catalog/filter |

Mọi response theo envelope `{ success, data, error, meta }`; lỗi validation, trùng tên, ObjectId sai và không tìm thấy dùng HTTP status phù hợp. Endpoint tạo sản phẩm phải xác thực trạng thái danh mục trước khi ghi.

## Dữ liệu và quy tắc

- `Category.status`: enum `ACTIVE`, `INACTIVE`, mặc định `ACTIVE` để dữ liệu danh mục hiện hữu tiếp tục hoạt động.
- Đổi trạng thái không xóa danh mục, không đổi `Product.category`.
- Sửa sản phẩm hiện hữu thuộc danh mục Inactive vẫn được phép; chỉ tạo mới vào danh mục Inactive bị từ chối.
- Q-CAT-001/BR-CAT-005 đã chốt phương án A: Product Available thuộc category Inactive vẫn hiện trong catalog tổng/tìm kiếm; danh mục không có trong bộ lọc công khai.

## Rủi ro và phụ thuộc

- Phụ thuộc `feat-auth-access-control`, `feat-admin-product-management` và `feat-catalog-search-filter-sort`.
- Các feature phụ thuộc phải thống nhất tên trường `status`, enum và semantics của category Active trước tích hợp.
- Dữ liệu cũ được backfill logic bằng default Mongoose; xác minh document legacy chưa có status vẫn được xem là Active hoặc chạy migration script an toàn trước khi lọc.

## Giả định cần chốt

- Tên danh mục là duy nhất (đã có unique index trên model); lỗi duplicate được chuyển thành thông báo dễ hiểu.
- `ACTIVE` là mặc định cho danh mục cũ và danh mục mới.
- Chính sách catalog đã chốt: chỉ bỏ category Inactive khỏi bộ lọc; không thêm điều kiện category status vào catalog product query.

## Thiết kế giao diện Admin

- Đây là feature đầu tiên dựng khung quản trị dùng chung tại `frontend/src/components/admin/AdminLayout.jsx` và `AdminSidebar.jsx`; các trang Admin còn lại đặt nội dung bên trong layout này, không tạo sidebar/header riêng.
- Bố cục desktop: sidebar điều hướng cố định bên trái; vùng nội dung có breadcrumb, tiêu đề, mô tả ngắn và hành động chính; danh sách nằm trong vùng rộng, tránh card lồng card.
- Trang danh mục: tiêu đề “Danh mục”, nút “Thêm danh mục”, bộ lọc trạng thái/tìm kiếm, bảng tên–mô tả–số sản phẩm nếu có dữ liệu–trạng thái–thao tác; form tạo/sửa bằng panel hoặc modal có label, validation và nút lưu/hủy.
- Trạng thái Active/Inactive hiển thị bằng nhãn chữ kèm màu; thao tác vô hiệu hóa có xác nhận, giải thích rằng danh mục và liên kết sản phẩm vẫn được giữ.
- Responsive: sidebar thu gọn thành menu điều khiển được bằng bàn phím; bảng chuyển sang cuộn ngang có chủ đích hoặc hàng dạng danh sách trên màn nhỏ; không để tràn toàn trang.
- Tuân theo token màu, typography, focus, tương phản và hit area trong `DESIGN.md`; giữ giao diện Admin tiết chế, đọc nhanh và không dùng số liệu mẫu như dữ liệu thật.
