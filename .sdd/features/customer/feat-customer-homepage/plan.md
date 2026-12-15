# Kế hoạch triển khai: Homepage – Trang chủ Bloomify

**Feature ID:** `feat-homepage` | **Ngày:** 2026-12-14
**Đặc tả:** `spec.md`
**Trạng thái:** In progress

## 1. Mục tiêu

Xây dựng trang chủ (Homepage) cho website Bloomify – nền tảng thương mại điện tử chuyên cung cấp hoa tươi.

Homepage là trang đầu tiên Customer nhìn thấy khi truy cập website, giúp khách hàng khám phá sản phẩm, tìm kiếm danh mục hoa và truy cập nhanh đến các chức năng mua sắm.

Các mục tiêu chính:

- Giới thiệu thương hiệu Bloomify thông qua banner và nội dung nổi bật.
- Hiển thị các danh mục hoa để Customer dễ dàng lựa chọn.
- Hiển thị sản phẩm nổi bật (Featured Products).
- Hiển thị sản phẩm mới nhất (New Arrivals).
- Cung cấp chức năng tìm kiếm và điều hướng đến trang danh sách sản phẩm.
- Cho phép Customer xem chi tiết và thêm sản phẩm vào Cart.
- Tạo giao diện hiện đại, thân thiện, responsive trên Desktop, Tablet và Mobile.

## 2. Hiện trạng và phụ thuộc

Homepage phụ thuộc vào các feature đã hoặc đang được triển khai:

1. `feat-auth-session`: Cung cấp trạng thái đăng nhập và thông tin người dùng.
2. `feat-catalog-browsing`: Cung cấp danh sách sản phẩm, chi tiết sản phẩm, tìm kiếm và lọc.
3. `feat-admin-product-management`: Cung cấp dữ liệu sản phẩm, hình ảnh, giá và trạng thái.
4. `feat-customer-cart`: Cung cấp Cart API, Cart Context và chức năng thêm sản phẩm vào giỏ hàng.

Nguyên tắc:

- Tái sử dụng các API và component hiện có.
- Không triển khai lại Authentication, Catalog hoặc Cart.
- Không tạo dữ liệu sản phẩm giả để thay thế dữ liệu MongoDB.
- Không tạo API mới nếu API hiện tại đã đáp ứng yêu cầu.

## 3. Phạm vi và nguyên tắc

### Trong phạm vi

- Homepage layout.
- Hero Banner.
- Featured Categories.
- Featured Products.
- New Arrivals.
- About Bloomify.
- Promotional / CTA Section.
- Header và Footer (tái sử dụng component hiện có).
- Search entry point.
- Navigation đến Product List và Product Details.
- Add to Cart từ Product Card.
- Loading, Empty và Error states.
- Responsive Design.

### Ngoài phạm vi

- Quản lý Banner từ Admin.
- Quản lý chương trình khuyến mãi.
- Checkout và thanh toán.
- Tạo và quản lý Order.
- Quản lý sản phẩm và danh mục.
- Tự triển khai Authentication.
- Tự triển khai lại Cart logic.
- Guest Cart hoặc Local Storage Cart.

## 4. Các chức năng chính

### 4.1. Header / Navigation

Hiển thị:

- Bloomify Logo căn giữa ở hàng phía trên.
- Search, Account và Cart icons căn phải ở hàng phía trên.
- Navigation nằm dưới Logo và chỉ có TRANG CHỦ, HOA TƯƠI, THEO DÕI ĐƠN HÀNG.

Yêu cầu:

- TRANG CHỦ điều hướng về Homepage; HOA TƯƠI điều hướng đến Product List.
- THEO DÕI ĐƠN HÀNG điều hướng đến `/orders`, yêu cầu Customer đăng nhập; route
  và API hiện có chỉ trả đơn hàng thuộc tài khoản hiện tại.
- Search mở Product List để tìm kiếm; Account điều hướng đến Login/Register
  hoặc trang tài khoản theo trạng thái đăng nhập; Cart mở Customer Cart.
- Cart Count hiển thị tổng số lượng trong giỏ hàng.
- Không hiển thị Danh mục, Câu chuyện hoặc Liên kết trên Header.
- Navigation căn giữa, có trạng thái Hover/Active và responsive trên Desktop,
  Tablet, Mobile.
- Mở rộng Header hiện có trong app shell, không tạo Header trùng lặp.
- Menu mobile có điều khiển keyboard và đóng được bằng Escape.

### 4.2. Hero Banner

Mục tiêu: Giới thiệu Bloomify và thu hút Customer khám phá sản phẩm.

Nội dung:

- Dùng ảnh độ phân giải cao `backend/upload/Peoly.jpg` làm nền Hero; ảnh được
  crop bằng `object-fit: cover`, không kéo giãn tỷ lệ.
- Tiêu đề: "Mỗi khoảnh khắc, một sắc hoa".
- Mô tả ngắn, trung tính về việc khám phá hoa theo dịp.
- CTA "Khám phá hoa" và tìm kiếm theo tên, cùng điều hướng đến Product List.

Yêu cầu:

- Hình ảnh chất lượng tốt, phù hợp với phong cách thương hiệu.
- CTA điều hướng đến Product List.
- Responsive trên các thiết bị.
- Nội dung dễ đọc và không bị che khuất bởi hình ảnh.

### 4.3. Featured Categories

Chọn danh mục cha `Hoa sự kiện` từ Category API và hiển thị tối đa 6 danh mục
con trực tiếp theo đúng thứ tự API. Không hardcode tên các dịp thay cho dữ liệu
Backend.

Mỗi Category Card gồm:

- Category Image.
- Category Name.
- Short Description (nếu dữ liệu có hỗ trợ).
- View Collection.

Yêu cầu:

- Dữ liệu lấy từ Categories API; public response bổ sung `image` và
  `description` từ Category model hiện có.
- Link "Xem tất cả hoa sự kiện" dùng ID danh mục cha; mỗi thẻ dùng ID danh mục
  con tương ứng để điều hướng đến Product List.
- Không hardcode tên các dịp thay thế dữ liệu Database.
- Nếu danh mục con chưa có ảnh, dùng ảnh sản phẩm thật từ Catalog API đã lọc
  theo danh mục cha `Hoa sự kiện`; không tạo ảnh giả hoặc thêm API contract.
- Chỉ hiển thị danh mục đang hoạt động nếu Category Model có trạng thái.

### 4.4. Featured Products

Mục tiêu: Giới thiệu các sản phẩm nổi bật trên Homepage.

Mỗi Product Card gồm:

- Product Image.
- Product Name.
- Product Price.
- View Details.
- Add to Cart.

Yêu cầu:

- Chỉ hiển thị Product có status `Available`.
- Lấy tối đa 4 sản phẩm `isFeatured=true` và tối đa 8 sản phẩm
  `isFeatured=false` bằng hai Catalog API calls độc lập; New Arrivals sắp xếp
  theo `createdAt` giảm dần.
- Giá sản phẩm lấy từ Database.
- Add to Cart sử dụng Cart Context/API hiện có.
- Sau khi thêm thành công, Cart Count được cập nhật.
- Hiển thị thông báo khi thêm sản phẩm thành công hoặc thất bại.
- Có nút View All để điều hướng đến Product List.
- Dùng cờ `Product.isFeatured` do Admin chọn trong trang quản lý sản phẩm;
  cờ mặc định `false`, chỉ bó hoa thành phẩm được chọn. New Arrivals lọc
  `isFeatured=false` để không lặp Featured.

### 4.5. New Arrivals

Mục tiêu: Giới thiệu những sản phẩm mới được thêm vào Bloomify.

Yêu cầu:

- Lấy dữ liệu Product từ Backend.
- Sắp xếp theo `createdAt` giảm dần.
- Chỉ hiển thị sản phẩm Available.
- Hiển thị tối đa 8 sản phẩm.
- Mỗi Product Card có chức năng xem chi tiết và thêm vào Cart.
- Có nút View All để xem toàn bộ sản phẩm.

### 4.6. About Bloomify

Mục tiêu: Giới thiệu thương hiệu và tạo sự tin tưởng với khách hàng.

Nội dung đề xuất:

Nội dung giới thiệu dùng lời văn trung tính, không khẳng định nguồn cung,
chất lượng, quy trình tuyển chọn hoặc dịch vụ chưa được xác nhận.

### 4.7. Call To Action

Hiển thị khu vực kêu gọi Customer khám phá sản phẩm.

Nội dung CTA dùng lời mời khám phá bộ sưu tập; không thêm chương trình khuyến
mãi hoặc cam kết.

Button điều hướng đến Product List.

### 4.8. Footer

Hiển thị:

- Bloomify Logo.
- Quick Links.
- Copyright.

Footer không thêm contact/social chưa được cung cấp.

## 5. API và dữ liệu

Homepage ưu tiên tái sử dụng endpoint hiện có; các field/query dưới đây được
duyệt bổ sung để hỗ trợ dữ liệu mới nhất và category artwork.

### Categories

- Lấy danh sách danh mục hoa.
- Hiển thị tên và hình ảnh danh mục.
- Điều hướng đến danh sách sản phẩm theo danh mục.

### Products

- Lấy danh sách sản phẩm nổi bật.
- Lấy danh sách sản phẩm mới nhất.
- Lọc sản phẩm có trạng thái `Available`.
- Hỗ trợ giới hạn số lượng sản phẩm trả về.

Contract public được duyệt mở rộng trên endpoint hiện có:

- `GET /api/categories`: mỗi node công khai giữ `_id`, `name`, `children` và
  bổ sung `image`, `description` từ Category model hiện có.
- `GET /api/products`: giữ query cũ; thêm `sort=createdAt_desc`, `limit` số
  nguyên từ 1–12 (mặc định 12), filter `isFeatured=true|false`, và `createdAt`
  trong mỗi public Product. Product legacy thiếu cờ được tính là chưa nổi bật
  khi lọc `false`. Pagination `pageSize` phản ánh `limit`.

Mở rộng Product model với `isFeatured` Boolean mặc định `false`; không tạo
Product Model hoặc Category Model mới.
- Không thêm Featured flag hoặc endpoint mới.

### Cart

- Sử dụng Cart API hiện có.
- Không gửi giá sản phẩm từ Frontend để Backend tính tiền.
- Không tạo Cart logic riêng trong Homepage.

## 6. Data Flow

```text
Customer truy cập Homepage
          |
          v
     HomePage.jsx
          |
          v
    Gọi các API cần thiết
          |
    +-----+------+
    |            |
    v            v
Categories     Products
    |            |
    v            v
MongoDB        MongoDB
    |            |
    +------+-----+
           |
           v
     Render Homepage
           |
    +------+------+
    |      |      |
    v      v      v
Category Product Add to Cart
    |    Details    |
    v      |        v
Product   Product  Cart API
 List     Details    |
                     v
                 Cart Context
                     |
                     v
                Update Cart Count
```

## 7. Kiến trúc triển khai

### Frontend

Cấu trúc triển khai:

```text
frontend/src/
├── pages/
│   ├── HomePage.jsx
│   ├── HomePage.css
│   └── HomePage.test.jsx
├── components/
│   └── ProductCard.jsx (tái sử dụng, hỗ trợ action tùy chọn)
├── services/
│   └── productService.js (Catalog API hiện có)
└── App.jsx / App.css (route và app shell)
```

Không tạo component/service trùng lặp; các section nội bộ được compose trong
`HomePage.jsx`.

### Component responsibilities

- `HomePage.jsx`: Tải Category/Catalog độc lập; compose Hero, Category Cards,
  Product Shelves, About, CTA và Footer.
- `ProductCard.jsx`: Hiển thị product và action Add to Cart tùy chọn; giữ
  Catalog card hiện tại không có action ngoài Homepage.
- `App.jsx`: Homepage `/`, Catalog `/products`, giữ Detail `/products/:id`;
  chuyển tiếp query Catalog cũ tại `/`.

## 8. UI/UX Requirements

### Design Direction

Phong cách thiết kế:

- Modern.
- Minimalist.
- Elegant.
- Nature-inspired.
- Friendly and romantic.

Màu sắc đề xuất:

- Primary: Soft Pink.
- Secondary: Sage Green.
- Background: Warm White / Cream.
- Text: Dark Gray.
- Accent: Rose Pink.

### Responsive Design

Desktop:
- Hero Banner nổi bật.
- Category hiển thị nhiều cột.
- Product Grid khoảng 4 cột tùy kích thước màn hình.

Tablet:
- Category và Product Grid khoảng 2–3 cột.

Mobile:
- Navigation chuyển sang Mobile Menu.
- Product Grid 1–2 cột.
- Hình ảnh và nội dung tự điều chỉnh.
- Không xuất hiện horizontal overflow.

### Accessibility

- Hình ảnh có alt text.
- Button có accessible label.
- Có visible focus.
- Hỗ trợ điều hướng bằng bàn phím.
- Không dùng màu sắc đơn lẻ để thể hiện trạng thái.
- Các nút thao tác có kích thước phù hợp với thiết bị di động.

## 9. Testing & Acceptance Criteria

### Frontend Tests

- Homepage render thành công.
- Hero Banner hiển thị đúng.
- Category Section hiển thị dữ liệu chính xác.
- Featured Products hiển thị đúng.
- New Arrivals hiển thị theo thứ tự mới nhất.
- Product Card điều hướng đúng Product Details.
- Add to Cart hoạt động.
- Cart Count cập nhật chính xác.
- Loading State hoạt động.
- Empty State hoạt động.
- Error State hoạt động.
- Responsive trên Desktop, Tablet và Mobile.
- Keyboard Navigation hoạt động.

### Backend Tests

Nếu bổ sung hoặc mở rộng API:

- Lấy danh sách Featured Products.
- Lấy New Arrivals theo `createdAt`.
- Không trả về Product Unavailable.
- Validate limit.
- Xử lý trường hợp không có sản phẩm.
- Xử lý lỗi Database.

### Integration Tests

- Customer truy cập Homepage thành công.
- Homepage tải dữ liệu Categories và Products.
- Click Category điều hướng đúng.
- Click Product mở đúng Product Details.
- Add Product Available vào Cart thành công.
- Product Unavailable không được thêm vào Cart.
- Cart Count được cập nhật sau khi thêm sản phẩm.

### Acceptance Criteria

Homepage được nghiệm thu khi:

1. Customer có thể truy cập Homepage.
2. Các section hiển thị đúng thiết kế.
3. Categories được lấy từ Database.
4. Featured Products được lấy từ Backend.
5. New Arrivals hiển thị sản phẩm mới nhất.
6. Customer có thể xem Product Details.
7. Customer có thể thêm Product Available vào Cart.
8. Cart Count cập nhật chính xác.
9. Homepage có Loading, Empty và Error states.
10. Giao diện responsive trên Desktop, Tablet và Mobile.
11. Không ảnh hưởng đến Auth, Catalog và Cart hiện có.

## 10. Implementation Tasks

| ID | Task | Priority |
|---|---|---|
| HP-01 | Kiểm tra cấu trúc project hiện tại | High |
| HP-02 | Xây dựng Homepage Layout | High |
| HP-03 | Xây dựng Hero Banner | High |
| HP-04 | Xây dựng Featured Categories | High |
| HP-05 | Tích hợp Categories API | High |
| HP-06 | Xây dựng Featured Products | High |
| HP-07 | Xây dựng Product Card | High |
| HP-08 | Tích hợp Add to Cart | High |
| HP-09 | Xây dựng New Arrivals | Medium |
| HP-10 | Xây dựng About Section | Medium |
| HP-11 | Xây dựng CTA Section | Medium |
| HP-12 | Tích hợp Header và Footer | High |
| HP-13 | Responsive Design | High |
| HP-14 | Loading/Empty/Error States | High |
| HP-15 | Frontend & Backend Testing | High |

## 11. Ngoài phạm vi và không tự suy diễn

- Không triển khai lại Authentication.
- Không tạo Cart logic mới.
- Không tạo Product Model hoặc Category Model trùng lặp.
- Không hardcode dữ liệu sản phẩm thay thế Database.
- Không hiển thị Product Unavailable trong khu vực mua hàng.
- Không thay đổi Catalog contract ngoài các bổ sung ở mục 5 đã được chốt; không
  đổi Cart contract.
- Không thêm chức năng Checkout hoặc Order.
- Không thêm dependency nếu không thực sự cần thiết.
- Không làm ảnh hưởng đến các Feature đã triển khai.

**Kết quả mong đợi:** Homepage Bloomify hoàn chỉnh, có giao diện hiện đại, dữ liệu động từ Backend và tích hợp được với Auth, Catalog và Cart hiện có.
