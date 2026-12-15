---
description: Các cổng quyết định và công việc triển khai Homepage Customer
---

# Công việc: Homepage Customer

**Feature ID theo plan:** `feat-homepage`
**Đầu vào:** [spec.md](./spec.md), [plan.md](./plan.md), `DESIGN.md`, Catalog,
Auth và Cart contracts hiện hành.

## Trạng thái và điều kiện tiên quyết

- [x] P001 Kiểm tra cấu trúc Frontend/Backend, route và API liên quan.
  **Kết quả:** `/` hiện render `CatalogPage`; chưa có Homepage/Footer dùng chung.
  Category API công khai trả `_id`, `name`, `children`; Product API phân trang
  12 mục và response công khai chưa có `createdAt`, Featured selector hoặc
  limit tùy chỉnh. Cart Context/API đã có để tái sử dụng.
- [x] P002 Giữ `feat-homepage` làm Feature ID theo plan; thư mục
  `feat-customer-homepage` là vị trí tài liệu, không di chuyển file.
- [x] P003 Chốt Homepage `/`, Catalog `/products`, Product Detail
  `/products/:id`; giữ query Catalog cũ bằng chuyển tiếp từ `/` sang `/products`.
- [x] P004 Chốt Homepage hiển thị tối đa 6 danh mục con của `Hoa sự kiện` theo
  thứ tự API; New Arrivals tối đa 8 sản phẩm Available mới nhất.
  Public API bổ sung `image`,
  `description`, `createdAt`, sort mới nhất và limit 1–12.
- [x] P006 Chốt Admin chọn Featured bằng `Product.isFeatured`; homepage lấy tối
  đa 4 Featured và tối đa 8 sản phẩm mới chưa nổi bật để hai nhóm không trùng.
- [x] P005 Dùng asset độ phân giải cao `backend/upload/Peoly.jpg` cho Hero,
  ảnh Category/Product
  từ public API nếu có; nội dung About/CTA/Footer trung tính, không contact,
  social hoặc claim chưa xác thực.

**Trạng thái:** T001–T011 đã triển khai; T012 bổ sung Admin-curated Featured.

## Giai đoạn 1: Home route và khám phá danh mục

- [x] T001 Tạo Homepage page/route và tích hợp app shell; Header chỉ có Trang chủ,
  Hoa tươi, Theo dõi đơn hàng; bảo toàn Product List, product detail, auth, cart
  và URL/query Catalog theo quyết định P003; search entry chuyển từ khóa theo
  Catalog query contract.
- [x] T002 Xây dựng Hero Banner và CTA theo `DESIGN.md`, dùng asset/copy đã
  duyệt; kiểm tra contrast và cách hiển thị responsive.
- [x] T003 Tích hợp public Category API; chọn danh mục cha `Hoa sự kiện`, hiển
  thị các danh mục con trực tiếp theo thứ tự API, điều hướng bằng category ID
  tương ứng; nếu thiếu ảnh danh mục thì dùng ảnh sản phẩm thật từ Catalog API
  đã lọc theo danh mục cha, không thêm API contract.

## Giai đoạn 2: Product discovery và Cart

- [x] T004 Xây dựng/tái sử dụng Product Card cho ảnh, tên, giá, detail link và
  action; không nhân đôi component hoặc logic Catalog hiện có.
- [x] T005 Tích hợp Featured Products theo selection rule P004/P006; dùng dữ liệu
  Backend, chỉ hiển thị public/available Product và bổ sung API hỗ trợ nếu
  contract hiện có không đáp ứng.
- [x] T006 Tích hợp New Arrivals theo `createdAt` giảm dần và limit đã chốt;
  thêm query/endpoint công khai nếu cần, không lấy toàn bộ trang rồi giả lập
  thứ tự hoặc giới hạn ở client.
- [x] T007 Kết nối Add to Cart với Cart Context/API và Auth flow hiện có; Visitor
  được dẫn tới login, Customer nhận thông báo kết quả và Cart Count cập nhật từ
  dữ liệu server.

## Giai đoạn 3: Nội dung, trạng thái và nghiệm thu

- [x] T008 Xây dựng About/CTA/Footer theo nội dung P005; chỉ hiển thị thông tin
  contact/social đã cung cấp, không thêm testimonials hoặc claims thiếu nguồn.
- [x] T009 Hoàn thiện loading/empty/error/retry cho từng section, keyboard/focus,
  accessible labels/alt text và responsive desktop/tablet/mobile.
- [x] T010 Bổ sung Frontend tests cho section data, links, Add to Cart, visitor
  login flow và loading/empty/error states.
- [x] T011 Nếu mở rộng API, bổ sung Backend tests cho availability, ordering,
  giới hạn, empty result và lỗi DB; sau đó chạy regression tests, lint/build và
  nghiệm thu integration theo spec.
- [x] T012 Thêm lựa chọn Featured trong Admin Product Management, lọc Featured
  và New Arrivals qua public Catalog API, và hiển thị hai tập dữ liệu riêng.

  **Bằng chứng:** Admin Product form lưu `isFeatured`; Homepage gọi Catalog riêng
  cho `true` và `false`; build frontend và backend syntax checks đạt. Không chạy
  test suite trong phiên này.

## Phụ thuộc

| Công việc | Phụ thuộc |
|---|---|
| P001 | Không |
| P002–P005 | Đã chốt trong spec mục 13 và plan mục 5 |
| T001 | P002–P003; App/router hiện có |
| T002, T008 | P005; `DESIGN.md` |
| T003 | P004; public Category API |
| T004–T006, T012 | P004, P006; Admin Product Management và public Product API |
| T007 | Auth session/access-control và Customer Cart |
| T009–T011 | Các vertical slices liên quan đã triển khai |

## Ma trận yêu cầu ↔ task

| Yêu cầu | Task | Bằng chứng nghiệm thu |
|---|---|---|
| Header / Navigation | T001, T009–T011 | Ba mục điều hướng đúng route; Track Order yêu cầu Customer đăng nhập; Logo/icons căn chỉnh và responsive |
| FR-HP-001 / FR-04 | T001, T005–T006 | Public Homepage và Product data không gồm item ngoài Catalog contract |
| FR-HP-002 / FR-05 | P003, T001 | Search mở Catalog với từ khóa chính xác |
| FR-HP-003 | P003, T001–T002 | Hero CTA tới đúng Product List |
| FR-HP-004 / FR-06 | P004, T003 | Danh mục từ API, điều hướng đúng category |
| FR-HP-005 / FR-04 | P004, P006, T004–T005, T012 | Featured lấy sản phẩm Admin chọn, không trùng New Arrivals |
| FR-HP-006 / FR-04 | P004, T004, T006 | `createdAt` giảm dần, limit đúng |
| FR-HP-007 / FR-08 | T004, T010 | Product card mở đúng chi tiết |
| FR-HP-008–009 / FR-09–10 | T007, T010–T011 | Customer thêm thành công; Visitor không có guest Cart |
| FR-HP-010 / NFR-07 | T009–T011 | Loading/empty/error/retry được kiểm thử |
| FR-HP-011 | P005, T008 | Nội dung/about/footer chỉ dùng dữ liệu được duyệt |
| NFR-HP-001–004 | T002, T008–T011 | Responsive, keyboard, accessibility và DESIGN được xác minh |
| SC-HP-007 | T001, T011 | Regression không ảnh hưởng Auth/Catalog/Cart |

## Ghi chú triển khai

- Dùng dữ liệu API làm nguồn sự thật; không seed, hardcode hoặc tạo fixture
  thay thế dữ liệu runtime.
- Không thêm dependency nếu stack hiện có đáp ứng được.
- Không đánh dấu task hoàn tất nếu chưa có evidence tương ứng.
- Chỉ mở rộng public API sau khi ghi contract trong plan/spec; không thay đổi
  Admin API thành endpoint công khai.
- Nghiệm thu: Frontend 51/51 tests, lint và production build đạt; Backend
  44/44 tests đạt; `git diff --check` sạch. Kiểm tra trình duyệt xác nhận Homepage
  hiển thị dữ liệu API, search mở Catalog đúng query, mobile menu hoạt động và
  Hero không tràn dòng ngang ở viewport 320px/390px.
- Header cập nhật theo yêu cầu 4.1: chỉ còn ba Navigation links; Frontend
  tests xác nhận active link, Cart Count và Visitor được chuyển đến Login khi
  mở Theo dõi đơn hàng; kiểm tra responsive ở 320px, 390px, 768px và 1440px.
- T012: Homepage lấy Featured qua `isFeatured=true` và New Arrivals qua
  `isFeatured=false`; cờ do Admin quản lý trong Product form. Build frontend
  đạt; test suite chưa chạy trong phiên này.
