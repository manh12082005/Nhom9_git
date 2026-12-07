# Kế hoạch triển khai: Duyệt Catalog và Chi tiết Hoa (Catalog Browsing)

**Ngữ cảnh Speckit**: `feat-catalog-browsing` \| **Ngày**: 2026-12-07 \|
**Đặc tả**: `spec.md`

**Đầu vào**: Đặc tả tính năng, mã nguồn as-built hiện có và
Product/Category Mongoose models.

## Tóm tắt

Triển khai catalog công khai và trang chi tiết hoa cho Bloomify, phục vụ
Visitor và Customer. Phần backend cung cấp khả năng đọc danh sách
Product khả dụng, cây Category cha/con và lọc sản phẩm theo Category;
phần frontend hiển thị ba nhóm `Hoa thả bình`, `Hoa thành phẩm`,
`Hoa sự kiện` cùng các mục con đã thống nhất. API/UI công khai không
được trả thông tin của Product `Unavailable` hoặc Category `Inactive`.
Giao diện phân biệt loading, empty, error và not-found.

Feature chỉ đọc Product/Category công khai. Availability dùng
`Product.status` (`Available`/`Unavailable`); Category có
`parentCategory` để lưu phân cấp. FR-15 đã chọn phương án B: ẩn Product
thuộc Category `Inactive`.

## Bối cảnh kỹ thuật

**Frontend hiện trạng**: Starter Vite; chưa có catalog Bloomify. Cần
kiểm tra cấu trúc React, routing, component và cách gọi API hiện có
trước khi quyết định vị trí triển khai cụ thể.

**Backend hiện trạng**: Đặc tả xác nhận Product/Category Mongoose models
đang tồn tại. Framework, cấu trúc route/controller/service, cách xử lý
lỗi và API response envelope cần được đối chiếu mã nguồn as-built; không
giả định thêm công nghệ hoặc cấu trúc chưa được xác nhận.

**Dữ liệu**: Product có `name`, `description`, `price`, `image`,
`stock`, `status`, `category`. Category có `name`, `description`,
`image`, `status`, `parentCategory`; nhóm cha dùng `parentCategory: null`.

**Kiểm thử**: Dùng framework và quy ước test đang có trong repository
sau khi kiểm tra. Cần có kiểm thử backend cho điều kiện lọc availability
và kiểm thử frontend cho các trạng thái tải dữ liệu.

**Nền tảng đích**: Frontend Vite hiện có và backend/API hiện hữu của
Bloomify; chi tiết kiến trúc phải theo mã nguồn thực tế.

## Kiểm tra ràng buộc và quyết định cần xác nhận

  ----------------------------------------------------------------------------------
  Điều khoản / yêu cầu    Trạng thái              Ghi chú
  ----------------------- ----------------------- ----------------------------------
  FR-CB-001 --- Catalog   TARGET                  Chỉ trả Product được Admin đánh
  hoa Available                                   dấu `Available`; cần availability
                                                  contract từ feature Admin.

  FR-CB-002 --- Chi tiết  TARGET                  Chỉ trả chi tiết của Product khả
  hoa Available                                   dụng.

  FR-CB-003 --- Không     TARGET                  Áp dụng cho cả endpoint danh sách
  tiết lộ Unavailable                             và endpoint chi tiết truy cập trực
                                                  tiếp.

  FR-CB-004 --- Trạng     TARGET                  Phân biệt loading, empty, error và
  thái giao diện                                  not-found.

  NFR-CB-001 --- Catalog  TARGET                  Không yêu cầu role; không trả dữ
  công khai                                       liệu Admin/nhạy cảm.

  NFR-CB-002 --- Khả năng TARGET                  Màn hình nhỏ, bàn phím và nhãn
  sử dụng                                         chữ.

  FR-15 --- Category      RESOLVED                Chọn B; danh mục Inactive và
  Inactive                                        sản phẩm thuộc danh mục đó bị ẩn.

  Product availability    CONTRACT SET            Dùng `status` enum `Available` /
                                                  `Unavailable`.

  Category API / filter   APPROVED                `GET /api/categories` trả cây;
                                                  `GET /api/products?categoryId=`
                                                  lọc theo nhóm cha/con.

  Gallery, fallback,      OUT OF ACCEPTANCE /     Q-CB-002; không tự bổ sung thành
  pagination, currency    OPEN                    tiêu chí nghiệm thu.
  ----------------------------------------------------------------------------------

## Cấu trúc dự án

### Mã nguồn dự kiến (cần điều chỉnh theo repository thực tế)

Cây thư mục dưới đây là đề xuất phân chia trách nhiệm, không khẳng định
các thư mục hoặc quy ước này đã tồn tại trong starter.

``` text
frontend/
└── src/
    ├── pages/
    │   ├── CatalogPage.jsx             # Trang catalog công khai
    │   └── ProductDetailPage.jsx       # Trang chi tiết hoa
    ├── components/
    │   └── catalog/
    │       ├── ProductCard.jsx          # Thẻ hoa trong catalog
    │       ├── CatalogState.jsx         # Loading / empty / error
    │       └── ProductImage.jsx         # Hiển thị ảnh và fallback theo UI plan
    └── services/
        └── catalog.service.js           # Hàm gọi API catalog và product detail

backend/
└── src/
    ├── routes/                          # Route công khai theo convention hiện có
    ├── controllers/
    │   └── catalog.controller.js        # Xử lý yêu cầu list/detail
    └── services/
        └── catalog.service.js           # Truy vấn Product/Category và áp dụng visibility rule
```

Category hierarchy dùng field `parentCategory` đã được duyệt và migration
chỉ ánh xạ danh mục demo. Không thay đổi luồng CRUD của Admin.

## Thiết kế xử lý chính

### 1. Lấy catalog công khai

``` text
Visitor / Customer mở CatalogPage
  → catalog.service gọi API danh sách công khai
  → Public catalog endpoint
  → Catalog controller
  → Catalog service
  → Đọc Product và thông tin Category cần thiết
  → Áp dụng điều kiện Product availability theo contract đã thống nhất
  → Chỉ trả Product Available
  → Frontend nhận dữ liệu và hiển thị ProductCard

Các trạng thái frontend:
  ├── Đang tải       → Loading state
  ├── Thành công, có dữ liệu → Danh sách hoa
  ├── Thành công, rỗng → Empty state
  └── API / kết nối lỗi → Error state và thao tác thử lại
```

### 2. Lấy chi tiết hoa

``` text
Visitor / Customer mở URL chi tiết Product
  → catalog.service gọi API chi tiết
  → Public product detail endpoint
  → Catalog controller
  → Catalog service
  → Tìm Product theo định danh
  → Kiểm tra availability theo contract
      ├── Available → Lấy thông tin Category và trả dữ liệu công khai
      └── Unavailable / không tồn tại → Không trả dữ liệu Product
  → Frontend:
      ├── Đang tải → Loading state
      ├── Có dữ liệu → ProductDetailPage
      ├── Không tìm thấy / không khả dụng → Not-found state
      └── API / kết nối lỗi → Error state
```

Tên endpoint, HTTP method, response envelope, tham số định danh và
response fields phải tuân theo API contract được plan duyệt và
convention hiện hữu. Sơ đồ trên mô tả luồng trách nhiệm, không phải
tuyên bố về endpoint đã tồn tại.

## Kế hoạch triển khai

### Backend/API

1. Lưu phân cấp Category bằng `parentCategory` self-reference.
2. `GET /api/categories` trả các nhóm Active và mục con trực tiếp.
3. `GET /api/products?categoryId={id}` lọc theo danh mục đã chọn; nhóm
   cha bao gồm các mục con trực tiếp.
4. Chỉ trả Product `Available` thuộc Category Active; Category cha
   Inactive cũng ẩn các mục con và sản phẩm liên quan.
5. Chi tiết trả tên nhóm cha/con, không tiết lộ Product unavailable.
6. Migration giữ nguyên ID của bốn danh mục demo được ánh xạ và liên kết
   Product hiện có; script có thể chạy lặp lại.
7. Kiểm thử cây danh mục, bộ lọc, availability và category reference lỗi.

### Frontend

1. Tải cây Category công khai; ban đầu chỉ hiển thị “Tất cả hoa” và ba nhóm cha.
2. Chọn nhóm cha để lọc toàn bộ sản phẩm thuộc nhóm; di chuột hoặc focus
   bàn phím mở các mục con để chọn. Cung cấp nút disclosure cho màn hình
   cảm ứng; vẫn hỗ trợ lọc theo mục con hoặc tất cả hoa.
3. Giữ loading/empty/error, ảnh fallback, responsive và hỗ trợ bàn phím.
4. Hiển thị đường dẫn nhóm cha/con trên chi tiết sản phẩm.
5. Kiểm thử category navigation và các trạng thái trang.

### Tích hợp

1. Áp dụng lựa chọn B của FR-15 cho cây Category, catalog và detail.
2. Kiểm tra catalog và detail sử dụng cùng visibility rule để tránh
    trường hợp Product bị ẩn ở list nhưng vẫn lộ qua URL detail.
3. Xác minh dữ liệu category/list/detail khớp nguồn.
4. Kiểm tra thay đổi availability được phản ánh ở lần truy vấn tiếp
    theo. Việc xác minh lại trước thao tác mua thuộc cart/checkout và
    không được xem là trách nhiệm của feature catalog.

## Kiểm thử và tiêu chí nghiệm thu

  -----------------------------------------------------------------------
  ID                      Trường hợp              Kết quả mong đợi
  ----------------------- ----------------------- -----------------------
  CAT-BROWSE-1            Có Product Available và Catalog chỉ chứa
                          Unavailable             Product Available.

  CAT-BROWSE-1            Không có Product khả    Hiển thị empty state rõ
                          dụng                    ràng.

  CAT-BROWSE-1            Product Available       Mỗi mục có tên, ảnh và
                                                  giá; dữ liệu khớp
                                                  nguồn.

  CAT-BROWSE-2            Mở Product Available    Chi tiết có tên, mô tả,
                                                  giá, ảnh và danh mục.

  CAT-BROWSE-2            Mở trực tiếp ID Product API không trả dữ liệu
                          Unavailable             Product; UI hiển thị
                                                  not-found.

  CAT-BROWSE-2            ID Product không tồn    UI hiển thị not-found.
                          tại

  FR-CB-004               API đang xử lý          Hiển thị loading.

  FR-CB-004               API trả danh sách rỗng  Hiển thị empty.

  FR-CB-004               API lỗi / mất kết nối   Hiển thị error và hỗ
                                                  trợ thử lại.

  Edge case               Ảnh rỗng hoặc URL ảnh   Tên và thông tin còn
                          hỏng                    lại vẫn đọc được.

  Edge case               Category reference      Catalog không bị lỗi
                          thiếu/không tồn tại     toàn bộ; biểu diễn theo
                                                  contract đã chốt.

  NFR-CB-001              Truy cập không có role  Có thể đọc catalog công
                                                  khai; không lộ dữ liệu
                                                  Admin/nhạy cảm.

  NFR-CB-002              Màn hình nhỏ và bàn     Nội dung và điều khiển
                          phím                    sử dụng được, có nhãn
                                                  chữ.
  -----------------------------------------------------------------------

## Phụ thuộc và rủi ro

  ----------------------------------------------------------------------------------
  Phụ thuộc / rủi ro      Ảnh hưởng               Hướng xử lý
  ----------------------- ----------------------- ----------------------------------
  Admin CRUD chưa có      Chưa thể thay đổi       Catalog chỉ đọc status hiện có;
                          availability từ UI      quản trị availability thuộc
                                                  `feat-admin-product-management`.

  Danh mục cũ             Product có thể tham     Migration đổi tên theo mapping,
                          chiếu danh mục legacy   giữ ID và cập nhật parent.

  API contract            Đã thống nhất          API public trả cây Category và
                                                  lọc bằng `categoryId`.

  Ảnh URL rỗng/hỏng       Có thể ảnh hưởng trải   Có fallback theo UI plan; không
                          nghiệm hiển thị         chặn hiển thị thông tin chữ.

  Category reference lỗi  Có thể gây lỗi khi dựng Xử lý an toàn theo contract, không
                          dữ liệu catalog/detail  làm hỏng toàn bộ danh sách.

  Product đổi sang        Dữ liệu đang hiển thị   Cart/checkout phải xác minh lại
  Unavailable khi trang   có thể cũ               trước thao tác mua; thuộc feature
  đang mở                                         liên quan.
  ----------------------------------------------------------------------------------

## Ngoài phạm vi

-   Tìm kiếm và sắp xếp giá: `feat-catalog-search-filter-sort`.
-   CRUD và thay đổi availability: `feat-admin-product-management`.
-   Quản trị CRUD Category: `feat-admin-category-management`.
-   Giỏ hàng và đặt hàng: `feat-customer-cart`, `feat-customer-order`.
-   Gallery nhiều ảnh, pagination và quy tắc currency format: chưa được
    chốt trong Q-CB-002.
-   Không tự bổ sung tìm kiếm, sắp xếp, pagination hoặc gallery.

## Câu hỏi cần chốt trước khi hoàn tất tích hợp

1.  **Q-CB-002**: Gallery nhiều ảnh, ảnh dự phòng, pagination và
    currency format có được xác định ở UI plan hoặc contract khác không?

## Tiêu chí hoàn thành

-   Catalog và detail chỉ trả Product `Available`; Product `Unavailable`
    không bị tiết lộ qua API công khai.
-   Dữ liệu list/detail khớp Product/Category nguồn và đáp ứng các
    trường FR-CB-001/002.
-   Public catalog hiển thị ba nhóm cha và lọc đúng Product khi chọn
    nhóm cha hoặc mục con.
-   Loading, empty, error và not-found đều quan sát và kiểm thử được.
-   Ảnh lỗi không làm mất khả năng đọc thông tin chữ.
-   Truy cập catalog công khai không yêu cầu role và không trả dữ liệu
    Admin/nhạy cảm.
-   Giao diện đáp ứng yêu cầu sử dụng trên màn hình nhỏ và bằng bàn
    phím.
-   Áp dụng FR-15 phương án B, availability contract và category mapping
    theo các quyết định đã chốt.
