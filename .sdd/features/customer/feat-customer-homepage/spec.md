# Đặc tả tính năng: Homepage Customer

**Feature ID theo `plan.md`:** `feat-homepage`
**Vị trí tài liệu:** `.sdd/features/customer/feat-customer-homepage/`
**FR gốc:** FR-04, FR-05, FR-06, FR-08, FR-09, FR-10
**Trạng thái:** Approved for implementation; các quyết định trong mục 13 đã được chốt.

> **Lưu ý tên feature:** Feature ID trong plan là `feat-homepage`, nhưng thư
> mục đang dùng tên `feat-customer-homepage`. Cần thống nhất trước khi triển
> khai hoặc thêm liên kết phụ thuộc.

## 1. Bối cảnh và mục tiêu

Homepage là điểm bắt đầu để Visitor và Customer khám phá hoa đang được chào
bán, tìm danh mục và đi đến thông tin sản phẩm. Homepage sử dụng dữ liệu công
khai từ Catalog và Category; Customer đã đăng nhập có thể thêm sản phẩm vào
Cart bằng luồng Cart hiện có.

Homepage cần trình bày Bloomify theo hướng hiện đại, tối giản, thanh lịch và
gần gũi với thiên nhiên; không được đưa ra tuyên bố kinh doanh chưa có căn cứ.

## 2. Phạm vi

- Trang Homepage công khai, bố cục theo `DESIGN.md`.
- Hero banner, CTA và search entry point đi đến luồng xem sản phẩm.
- Khám phá danh mục/occasion bằng dữ liệu Category từ Backend.
- Khu vực sản phẩm nổi bật và sản phẩm mới, lấy dữ liệu từ Backend.
- Product Card có đường dẫn tới chi tiết và thao tác thêm vào Cart dành cho
  Customer.
- Phần giới thiệu Bloomify và CTA khám phá sản phẩm.
- Tích hợp header/footer dùng chung nếu đã có; không tạo bản sao giao diện
  toàn cục.
- Loading, empty, error/retry; responsive, keyboard và accessibility.

## 3. Ngoài phạm vi

- Quản lý banner, nội dung marketing hoặc chương trình khuyến mãi bằng Admin.
- Payment, checkout, tạo hoặc quản lý Order.
- Tạo lại Authentication, Catalog, Category, Product hay Cart.
- Guest/local-storage Cart hoặc thay đổi Cart API.
- Đánh giá, số liệu bán hàng, nội dung chứng thực hoặc cam kết chất lượng,
  nguồn gốc, giao hàng khi chưa có dữ liệu được xác nhận.

## 4. Tác nhân và quyền

| Tác nhân | Quyền trong Homepage |
|---|---|
| Visitor | Xem nội dung, danh mục và sản phẩm công khai; mở trang chi tiết. |
| Customer | Có quyền của Visitor và có thể thêm sản phẩm khả dụng vào Cart của mình. |
| Admin | Xem Homepage công khai như Visitor; việc quản trị nằm ngoài feature này. |

Homepage không yêu cầu đăng nhập để xem. Visitor không có guest Cart; nếu chọn
thêm sản phẩm, giao diện phải đưa họ tới luồng đăng nhập phù hợp thay vì lưu
giỏ cục bộ.

## 5. User stories và kịch bản chấp nhận

### HP-US1 — Khám phá Bloomify

Với tư cách Visitor, tôi muốn xem lời giới thiệu và các lối vào mua sắm để biết
cách khám phá hoa.

- **Given** Visitor mở Homepage, **When** trang tải thành công, **Then** hero
  và CTA hiển thị và CTA mở đúng luồng xem sản phẩm.
- **Given** Visitor tìm theo tên hoa từ Homepage, **When** gửi từ khóa,
  **Then** Product List mở với từ khóa được chuyển theo Catalog query contract.
- **Given** nội dung thương hiệu chưa có dữ liệu xác thực, **When** Homepage
  hiển thị, **Then** không bịa địa chỉ, số điện thoại, tài khoản mạng xã hội,
  đánh giá hoặc cam kết kinh doanh.

### HP-US2 — Khám phá danh mục

Với tư cách Visitor, tôi muốn xem các danh mục đang được cung cấp để tìm nhóm
hoa phù hợp.

- **Given** Category API trả danh mục công khai, **When** section danh mục
  hiển thị, **Then** tên và liên kết danh mục dùng dữ liệu Backend, không dùng
  danh sách hardcode thay thế.
- Homepage chọn danh mục cha `Hoa sự kiện` từ Category API và hiển thị các
  danh mục con trực tiếp theo thứ tự API; tên các dịp không được hardcode.
- Liên kết "Xem tất cả hoa sự kiện" dùng ID danh mục cha; mỗi thẻ dịp dùng
  đúng ID danh mục con.
- **Given** Customer chọn một danh mục, **When** điều hướng đến Product List,
  **Then** danh mục được chọn truyền theo contract Catalog đã duyệt.
- Ảnh/mô tả danh mục hiển thị nếu public API có dữ liệu; không giả lập nội
  dung hoặc lấy dữ liệu Admin bằng cách bỏ qua authorization.

### HP-US3 — Xem sản phẩm và sản phẩm mới

Với tư cách Visitor, tôi muốn xem các sản phẩm được chọn và các sản phẩm mới
nhất để mở chi tiết hoa mình quan tâm.

- **Given** Backend trả các Product công khai, **When** các section sản phẩm
  hiển thị, **Then** thông tin và giá lấy từ response Backend.
- Chỉ sản phẩm được Catalog API xác nhận là công khai/khả dụng mới xuất hiện.
- New Arrivals hiển thị tối đa 8 sản phẩm Available chưa được Admin đánh dấu
  nổi bật, theo `createdAt` giảm dần.
- Featured Products hiển thị tối đa 4 bó hoa thành phẩm Available do Admin
  đánh dấu nổi bật; hai khu vực không có sản phẩm trùng nhau.
- **Given** Customer chọn một Product Card, **When** chọn View Details,
  **Then** trang chi tiết của đúng Product được mở.

### HP-US4 — Thêm hoa vào Cart

Với tư cách Customer, tôi muốn thêm hoa khả dụng từ Homepage vào Cart và nhận
biết kết quả thao tác.

- **Given** Customer đã đăng nhập và Product khả dụng, **When** chọn Add to Cart,
  **Then** Homepage gọi Cart Context/API hiện có và Cart Count được đồng bộ.
- **Given** thao tác thành công hoặc thất bại, **When** API trả kết quả,
  **Then** giao diện thông báo đúng trạng thái, không giả báo thành công.
- **Given** Visitor chọn Add to Cart, **When** chưa đăng nhập, **Then** được
  hướng dẫn tới đăng nhập; không tạo local/guest Cart.
- Backend Cart vẫn là nguồn quyết định cuối cùng về quyền, trạng thái và giá.

## 6. Trường hợp biên

- API Category hoặc Product đang tải, trả danh sách rỗng, hoặc lỗi: section
  tương ứng có trạng thái rõ ràng và không làm hỏng toàn bộ điều hướng trang.
- Ảnh Product/Category rỗng hoặc lỗi: nội dung tên và giá vẫn đọc được; ảnh
  thay thế chỉ dùng asset đã có/được duyệt.
- Product chuyển sang Unavailable sau khi Homepage đã tải: Cart API từ chối
  thao tác; giao diện báo lỗi theo response và không tăng Cart Count giả.
- Không có Featured Product hoặc New Arrival: empty state không hiển thị
  dữ liệu mẫu.
- Người dùng thao tác bằng keyboard/touch: liên kết, CTA, Product Card và
  điều khiển rail đều có thể sử dụng mà không phụ thuộc hover.

## 7. Quy tắc nghiệp vụ

- **BR-HP-001:** Homepage công khai; không yêu cầu đăng nhập để xem.
- **BR-HP-002:** Danh mục và Product lấy từ API hiện có; không hardcode dữ liệu
  nghiệp vụ thay thế database.
- **BR-HP-003:** Không hiển thị Product ngoài tập dữ liệu công khai/khả dụng mà
  Catalog Backend trả về.
- **BR-HP-004:** Featured chỉ lấy Product `isFeatured=true`; New Arrivals chỉ
  lấy Product chưa nổi bật. Cả hai chỉ lấy bó hoa thành phẩm Available; New
  Arrivals sắp xếp `createdAt` giảm dần, tối đa 8 sản phẩm.
- **BR-HP-005:** Add to Cart chỉ dùng Cart Context/API hiện có; không gửi giá
  client làm nguồn tính tiền và không tạo guest Cart.
- **BR-HP-006:** Chỉ trình bày thông tin thương hiệu, liên hệ và hình ảnh có
  nguồn được xác nhận; không tự tạo lời chứng thực hoặc cam kết.

## 8. Yêu cầu chức năng

- **FR-HP-001 [TARGET | FR-04]:** Visitor/Customer mở được Homepage công khai
  và xem sản phẩm được Catalog Backend cho phép hiển thị.
- **FR-HP-002 [TARGET | FR-05]:** Search entry point chuyển từ khóa tới Product
  List theo Catalog query contract.
- **FR-HP-003 [TARGET]:** Hero và CTA điều hướng đến Product List theo route
  được chốt, không làm mất khả năng truy cập Catalog.
- **FR-HP-004 [TARGET | FR-06]:** Homepage hiển thị danh mục từ Category API;
  chọn danh mục điều hướng tới Product List với đúng category identifier.
- **FR-HP-005 [TARGET | FR-04]:** Featured Products lấy dữ liệu từ Backend,
  hiển thị thông tin theo response và tuân thủ contract hiển thị công khai.
- **FR-HP-006 [TARGET | FR-04]:** New Arrivals lấy từ Backend, sắp xếp theo
  `createdAt` giảm dần và giới hạn tối đa 8 sản phẩm.
- **FR-HP-007 [TARGET | FR-08]:** Product Card điều hướng tới trang chi tiết
  đúng sản phẩm.
- **FR-HP-008 [TARGET | FR-09, FR-10]:** Customer thêm được sản phẩm khả dụng
  vào Cart qua API/Context hiện có; hiển thị success/error và cập nhật số lượng
  giỏ theo dữ liệu server.
- **FR-HP-009 [TARGET]:** Visitor không tạo guest Cart; thao tác mua dẫn tới
  đăng nhập theo Auth flow hiện có.
- **FR-HP-010 [TARGET | NFR-07]:** Các section dữ liệu có trạng thái loading,
  empty, error và retry phù hợp.
- **FR-HP-011 [TARGET]:** Phần giới thiệu, CTA và footer không chứa thông tin
  liên hệ hoặc tuyên bố chưa được cung cấp/xác thực.

## 9. Yêu cầu phi chức năng

- **NFR-HP-001 [TARGET | NFR-05]:** Trang hoạt động ở desktop, tablet và mobile;
  không có horizontal overflow.
- **NFR-HP-002 [TARGET | NFR-06]:** Điều khiển chính dùng được bằng keyboard,
  có focus dễ thấy, accessible name/label và alt text phù hợp.
- **NFR-HP-003 [TARGET | NFR-07]:** Loading, empty và error có nội dung phân
  biệt; lỗi Add to Cart không tạo trạng thái thành công giả.
- **NFR-HP-004 [TARGET]:** Tuân theo thứ tự, typography, bố cục và hành vi trong
  `DESIGN.md`, gồm hero campaign, khám phá occasion, product rail, story và
  footer.
- Không đặt SLA, viewport breakpoint mới hoặc thêm dependency ngoài thiết kế
  hiện hành.

## 10. Dữ liệu và API hiện trạng

Contract đã duyệt để triển khai:

- `GET /api/categories` tiếp tục trả cây danh mục công khai; mỗi node bổ sung
  `image` và `description` từ Category model hiện có.
- `GET /api/products` giữ endpoint và phân trang hiện có; bổ sung
  `sort=createdAt_desc`, `limit` tùy chọn từ 1 đến 12 (mặc định 12), và
  `createdAt` trong public Product response cùng filter boolean `isFeatured`.
  Homepage gọi riêng `isFeatured=true` (tối đa 4) và `isFeatured=false`
  (tối đa 8) để phân biệt Featured/New Arrivals.
- Product model lưu cờ `isFeatured`, mặc định `false`; Admin chọn cờ trong form
  tạo/sửa sản phẩm. Chỉ bó hoa thành phẩm được đánh dấu nổi bật.
- Product và Category dùng model/API hiện có; không tạo model trùng.
- Cart được quản lý bởi Cart feature. Homepage không định nghĩa API Cart mới.

Trang chủ dùng `/`; Product List dùng `/products`. Các URL `/` có query
Catalog `q`, `categoryId`, `sort` hoặc `page` được chuyển tiếp sang
`/products` và giữ nguyên query để tương thích bookmark cũ.

## 11. Tiêu chí thành công

- **SC-HP-001:** Visitor vào Homepage tại `/`; CTA và search entry dẫn tới
  Product List tại `/products`, search giữ đúng từ khóa; query Catalog cũ tại
  `/` được chuyển tiếp mà không mất giá trị.
- **SC-HP-002:** Danh mục hiển thị đến từ Category API; click truyền đúng danh mục.
- **SC-HP-003:** Product sections dùng dữ liệu Backend; Featured phản ánh lựa
  chọn Admin và New Arrivals đúng thứ tự/giới hạn, không trùng sản phẩm.
- **SC-HP-004:** Product Card mở đúng chi tiết; Customer thêm hoa khả dụng qua
  Cart API và Cart Count đồng bộ.
- **SC-HP-005:** Không xuất hiện product ngoài public catalog, dữ liệu mẫu giả,
  nội dung liên hệ bịa đặt hoặc success giả.
- **SC-HP-006:** Loading/empty/error, responsive và keyboard/accessibility đạt
  kiểm thử.
- **SC-HP-007:** Auth, Catalog, Product Detail và Cart hiện có không bị hồi quy.

## 12. Phụ thuộc

- `feat-catalog-browsing` và Catalog API công khai cho Product/Category.
- `feat-admin-category-management` và `feat-admin-product-management` là
  nguồn dữ liệu, ảnh, giá và trạng thái.
- `feat-auth-session` / `feat-auth-access-control` cho trạng thái Customer.
- `feat-customer-cart` cho Add to Cart và Cart Count.
- `DESIGN.md` cho bố cục thị giác và responsive.

## 13. Quyết định đã chốt

- **D-HP-001 — Feature ID:** Giữ `feat-homepage` là ID theo plan; thư mục
  `feat-customer-homepage` là vị trí lưu tài liệu, không đổi plan hay di chuyển
  file.
- **D-HP-002 — Routes:** Homepage công khai tại `/`; Catalog tại `/products`.
  Query Catalog cũ ở `/` được chuyển tiếp và giữ nguyên. Product Detail giữ
  nguyên `/products/:id`.
- **D-HP-003 — Featured Products:** Admin đánh dấu sản phẩm nổi bật bằng
  `Product.isFeatured`. Homepage lấy tối đa 4 sản phẩm nổi bật; New Arrivals
  loại trừ chúng bằng filter `isFeatured=false`.
- **D-HP-004 — Categories:** Flatten cây API theo thứ tự trả về và hiển thị tối
  đa 6 mục; hiển thị image/description nếu có trong public response.
- **D-HP-005 — New Arrivals/API:** Hiển thị tối đa 8 sản phẩm theo
  `createdAt` giảm dần; mở rộng `GET /api/products` bằng `sort=createdAt_desc`,
  `limit` từ 1–12, filter `isFeatured` và trường response `createdAt`.
- **D-HP-006 — Nội dung/asset:** Dùng ảnh hiện có trong `backend/upload`
  (`Peoly.jpg`) cho Hero và ảnh Category/Product từ public API nếu có. About,
  CTA và Footer chỉ dùng nội dung trung tính; không thêm contact, social,
  testimonial hay claims không có nguồn.
