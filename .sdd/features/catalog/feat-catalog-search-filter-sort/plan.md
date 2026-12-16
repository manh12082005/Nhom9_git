# Kế hoạch triển khai: Tìm kiếm, lọc và sắp xếp catalog

**Ngữ cảnh Speckit**: `feat-catalog-search-filter-sort` | **Ngày**: 2026-12-07
**Đặc tả**: `spec.md`

**Đầu vào**: Đặc tả tính năng và mã nguồn as-built của `feat-catalog-browsing`.

## Tóm tắt

Mở rộng API catalog công khai hiện có để tìm theo tên, lọc Category và sắp
xếp theo giá. Giao diện catalog cung cấp các điều khiển tương ứng và gửi
các tiêu chí đồng thời lên API. Tất cả kết quả tiếp tục tuân theo visibility
rule của catalog browsing; không thay đổi schema hoặc dữ liệu Product/Category.

Contract query dưới đây đã được duyệt cùng các quyết định trong mục
Clarifications của spec.

## Bối cảnh kỹ thuật as-built

- Backend dùng Express/Mongoose. `GET /api/products` nhận criteria tìm kiếm,
  category, sort và page; controller validate query và trả response phân trang.
- `productService.getPublicCatalog` kết hợp search tên, category cha/con,
  visibility, sort ổn định và server pagination trước khi ánh xạ public fields.
- Frontend `getCatalog(criteria)` gọi API; `CatalogPage` quản lý search,
  category, sort, page cùng trạng thái loading/empty/error.
- Catalog browsing đã chọn phương án B của FR-15: ẩn Product thuộc Category
  `Inactive`. Feature này phải tái sử dụng rule hiện có, không tạo visibility
  rule thứ hai.
- Backend và frontend đã có test runner; không cần thêm dependency.

## Phạm vi và quyết định kỹ thuật đề xuất

| Chủ đề | Đề xuất | Trạng thái |
|---|---|---|
| Search | Khớp một phần, không phân biệt hoa thường trên `Product.name`; tên Category khớp duy nhất chọn Category đó | Điều chỉnh theo yêu cầu người dùng |
| Search rỗng/whitespace | Trim; chuỗi rỗng tương đương không áp dụng search | Đã duyệt |
| Category | Dùng `categoryId` hiện có; nhóm cha gồm sản phẩm ở nhóm con trực tiếp | As-built |
| Sort | `price_asc` hoặc `price_desc`; không truyền thì giữ thứ tự hiện tại | Đã duyệt |
| Giá bằng nhau | Dùng `_id` tăng dần làm thứ tự phụ ổn định | Đã duyệt |
| Pagination | Server-side, page mặc định 1, cố định 12 sản phẩm/trang | Đã duyệt |
| Category Inactive | Tái sử dụng phương án B đã được chốt trong catalog browsing | Đã đồng bộ |
| Response | `{ items, pagination: { page, pageSize, totalItems, totalPages } }` | Đã duyệt |

## Contract API đề xuất

```text
GET /api/products?q=<term>&categoryId=<id>&sort=price_asc|price_desc&page=<number>
```

- `q` tùy chọn; trim khoảng trắng và tìm chuỗi con không phân biệt hoa thường
  trên `Product.name`. Ký tự regex phải được escape. Không tìm trong mô tả.
- `categoryId` giữ nguyên hành vi lọc hiện có; `sort` chỉ nhận `price_asc`
  hoặc `price_desc`.
- `page` là số nguyên dương, mặc định 1; page size cố định 12 và không nhận
  từ client.
- Nếu cùng lúc có nhiều tham số, kết quả phải thỏa đồng thời search và
  category filter rồi được sắp theo giá và `_id` tăng dần để tie-break.
- Khi bỏ `sort`, giữ thứ tự hiện tại của catalog.
- Nhóm cha tiếp tục bao gồm các Category con theo logic hiện tại.
- Visibility theo `Available` và Category `Active` được áp dụng cho mọi tổ
  hợp query; không trả Product `Unavailable` hoặc thuộc Category bị ẩn.
- Trả HTTP 400 cho `categoryId`, `sort` hoặc `page` không hợp lệ; trả thông
  điệp lỗi theo convention controller. Page vượt `totalPages` trả `items: []`
  và metadata; `totalPages` bằng 0 khi không có kết quả.
- Response giữ public fields hiện có trong `items`, không thêm stock/status.
- Không thêm endpoint, database field, index hay URL persistence.

## Luồng xử lý

### Backend

```text
GET /api/products
  → validate q, categoryId, sort và page
  → tìm Visible Category IDs; áp dụng category cha/con
  → tạo một query AND gồm name, category và Product Available
  → đếm tổng kết quả, áp dụng sort ổn định, skip/limit 12
  → populate Category và ánh xạ public product mapper hiện có
  → trả items cùng pagination metadata
```

Tập trung logic truy vấn trong `backend/services/productService.js`;
`productController.js` chỉ đọc/validate query và chuyển lỗi theo convention
hiện hữu. Kết hợp điều kiện bằng AND; không lọc/sắp xếp lại một tập dữ liệu
không công khai ở frontend. Khi tạo truy vấn phân trang, chỉ đưa vào tập
Category khả dụng cả Category con có cha đang Active; giữ kiểm tra
`isPubliclyVisible` cuối cùng để phòng tham chiếu bị thiếu/thay đổi.

### Frontend

1. Mở rộng `frontend/src/services/productService.js` để truyền criteria query
   và nhận response `{items, pagination}`.
2. Thêm form tìm theo tên/category, select thứ tự giá và pagination trên `CatalogPage`;
   dùng label rõ ràng, Enter gửi search, 12 sản phẩm/trang; xóa nội dung tìm kiếm tự tải trang 1 và bỏ nút xóa riêng.
3. Dùng một criteria state cho search/category/sort/page; khi search/category/
   sort đổi, đưa page về 1 và giữ các criteria còn lại.
4. Khi API trả kết quả, hiển thị danh sách, empty state hoặc điều hướng trang;
   giữ loading/error/retry và criteria khi request lỗi.
5. Không lưu filter vào URL.

## Kiểm thử

- Backend service/controller: match tên đầy đủ/một phần không phân biệt hoa
  thường, whitespace, ký tự regex, sort hai chiều, tie-break, page boundaries,
  page size, category đơn/cha, kết hợp tiêu chí và availability.
- Frontend service/page: query params/response metadata, search submit, sort,
  pagination Previous/Next, giữ criteria khi đổi điều khiển, empty/error/loading
  và thao tác bàn phím.
- Tích hợp: dùng dữ liệu fixture có giá và tên khác nhau; xác minh kết quả
  vừa khớp tên/category vừa đúng thứ tự giá, không lộ Product unavailable.
- Chạy backend tests, frontend tests, lint và production build; ghi kết quả
  vào `task.md`.

## Ngoài phạm vi

- Search trong mô tả, URL persistence, thay đổi schema hoặc visibility rule
  khác không được tự thêm.
- Không thêm index/performance target mới khi spec chưa có ngưỡng hoặc dữ liệu
  đo đạc yêu cầu.
