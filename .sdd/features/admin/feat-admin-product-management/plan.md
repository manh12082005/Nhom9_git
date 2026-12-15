# Kế hoạch triển khai: Quản lý sản phẩm và trạng thái khả dụng (Admin Product Management)

**Ngữ cảnh Speckit**: `feat-admin-product-management` | **Đặc tả**: [spec.md](./spec.md)

**Đầu vào**: Đặc tả tính năng, mã nguồn as-built, các model MongoDB/Mongoose và DESIGN.md.

## Tóm tắt

Triển khai CRUD sản phẩm cho Admin, cho phép đặt trạng thái kinh doanh `AVAILABLE`/`UNAVAILABLE` tách biệt với số lượng tồn, giữ danh sách Admin nhìn thấy cả hai trạng thái, và giới hạn catalog công khai chỉ trả sản phẩm Available. Cần từ chối sản phẩm mới nếu danh mục không Active, nhưng cho phép Admin sửa sản phẩm đang gắn danh mục Inactive. Quyết định migrate/bỏ trường `stock` phải được ghi nhận trước khi thay đổi dữ liệu.

## Bối cảnh kỹ thuật

**Ngôn ngữ/Phiên bản**: Node.js CommonJS, Express 5; React 19 + JSX, Vite  
**Phụ thuộc chính**: Mongoose, Axios, React Router DOM, Bootstrap  
**Lưu trữ**: MongoDB; `Product` hiện có `name`, `description`, `price`, `image`, `stock`, `category`  
**Kiểm thử**: Repo chưa cấu hình test runner; thực hiện xác minh thủ công theo tiêu chí nghiệm thu  
**Nền tảng đích**: React SPA + Express REST API.

## Kiểm tra Constitution

| Điều khoản | Tuân thủ | Ghi chú |
|---|---|---|
| Tech Stack | ✅ | Mongoose và các dependency hiện có |
| Coding Standards | ✅ | PascalCase component, camelCase JS, kebab-case API |
| API Format | ✅ | JSON envelope `{ success, data, error, meta }` |
| DB Access | ✅ | Mongoose, không ORM mới |
| Security & RBAC | ✅ | Thao tác Admin được bảo vệ server-side bằng role `ADMIN` |
| Business integrity | ✅ | Backend quyết định availability/category; không dùng stock làm trạng thái |

## Cấu trúc dự án

```text
backend/
├── models/Product.js                  # Availability, validation
├── models/Category.js                 # Đọc status Active
├── routes/                            # Admin CRUD và catalog read routes
├── controllers/                       # Product Admin/catalog handlers
└── middleware/                        # Auth/RBAC dùng chung
frontend/src/
├── pages/admin/ProductManagementPage.jsx
├── services/productService.js
└── App.jsx                            # Route theo router hiện hữu
```

## Sơ đồ luồng xử lý chính

```text
ProductManagementPage → adminProductService → /api/v1/admin/products
→ authenticate → authorize(ADMIN) → controller/model → MongoDB

Product form create → server validate category exists + ACTIVE → save
Product status change → server updates AVAILABLE/UNAVAILABLE
Public catalog → query status AVAILABLE → không trả UNAVAILABLE
```

## Hợp đồng API dự kiến

| Method / Path | Quyền | Hành vi |
|---|---|---|
| `GET /api/v1/admin/products` | ADMIN | Danh sách cả Available/Unavailable, filter/search/pagination |
| `POST /api/v1/admin/products` | ADMIN | Tạo với name, description, price, image, category, availability mặc định và `isFeatured` mặc định false |
| `GET /api/v1/admin/products/:productId` | ADMIN | Chi tiết sản phẩm, kể cả category Inactive |
| `PUT /api/v1/admin/products/:productId` | ADMIN | Cập nhật thông tin và `isFeatured`; hỗ trợ giữ category Inactive hiện tại |
| `PATCH /api/v1/admin/products/:productId/availability` | ADMIN | Đặt availability rõ ràng |
| `GET /api/v1/products` và `GET /api/v1/products/:productId` | Công khai | Chỉ sản phẩm Available |

Envelope `{ success, data, error, meta }`; giá không âm, ObjectId hợp lệ, category tồn tại. Tên endpoint catalog phải được đối chiếu với feature catalog trước triển khai để tránh hợp đồng trùng/lệch.

## Dữ liệu và quy tắc

- Thêm `availability` enum `AVAILABLE`/`UNAVAILABLE`, mặc định `AVAILABLE` để tương thích dữ liệu seed/legacy cho tới khi nhóm quyết định khác.
- Thêm `isFeatured` Boolean mặc định `false`; chỉ cho phép `true` với `READY_MADE_BOUQUET`. Product legacy thiếu giá trị được hiểu là `false`; không cần backfill/migration.
- `stock` hiện tồn tại nhưng không được hiển thị hay dùng để quyết định availability. Q-PROD-001 chưa được chốt: plan yêu cầu inventory audit và migration/backfill có thể rollback; không xóa stock trước quyết định nhóm.
- Q-CAT-001 đã chọn phương án A: Product Available thuộc category Inactive vẫn hiện trong catalog tổng/tìm kiếm; category Inactive bị bỏ khỏi filter.
- Sửa catalog không làm thay đổi snapshot đơn hàng.
- Hình ảnh lưu dưới dạng chuỗi URL/đường dẫn như model hiện tại; định dạng upload chưa được yêu cầu.

## Rủi ro và phụ thuộc

- Phụ thuộc `feat-auth-access-control`, `feat-admin-category-management`, catalog browsing và customer cart.
- Khi sản phẩm chuyển Unavailable, giỏ hiện tại giữ item nhưng checkout phải chặn theo quy tắc cart/order; đồng bộ với spec FR-10.
- Không tạo hàng loạt thay đổi seed hoặc xóa dữ liệu thực khi triển khai migration.

## Giả định cần chốt

- Unavailable là trạng thái “ngừng kinh doanh” (Q-PROD-002), không phải xóa mềm riêng.
- Tiền lưu theo quy ước hiện tại là VND dưới dạng Number; xác nhận quy tắc làm tròn/định dạng với feature cart/order.
- Dữ liệu legacy không có availability được xem là Available khi migration hoàn tất.

## Thiết kế giao diện Admin

- Dùng chung `AdminLayout`/sidebar được dựng ở feature Category; không tạo một shell quản trị thứ hai.
- Trang sản phẩm có tiêu đề và nút “Thêm sản phẩm”, thanh tìm kiếm, lọc trạng thái Available/Unavailable và lọc danh mục, sau đó là bảng hoặc lưới quản trị có ảnh thumbnail, tên, danh mục, giá, trạng thái và thao tác sửa.
- Form tạo/sửa nhóm trường theo thứ tự dễ nhập: ảnh URL/preview, tên, mô tả, giá VND, loại sản phẩm, danh mục, cờ Featured cho bó hoa thành phẩm; form sửa sản phẩm thuộc danh mục Inactive phải hiển thị cảnh báo và cho giữ nguyên danh mục.
- Không hiển thị số lượng `stock`. Availability là nhãn chữ, thao tác đổi trạng thái có feedback; trạng thái rỗng/lỗi/loading và xác nhận thao tác được thiết kế rõ.
- Dùng layout responsive theo `DESIGN.md`: bảng cuộn hoặc chuyển hàng gọn trên mobile, form một cột, ảnh giữ tỷ lệ; hỗ trợ bàn phím, label và focus dễ thấy.
