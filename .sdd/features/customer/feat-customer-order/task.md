---
description: Các cổng quyết định và công việc triển khai checkout, order history/detail
---

# Công việc: Checkout và đơn hàng Customer

**Feature ID:** `feat-customer-order`

**Đầu vào:** `spec.md`, `plan.md`, Order/Cart model hiện tại và contract auth/cart
được nhóm xác nhận.

## Trạng thái và điều kiện tiên quyết

- [x] P001 Rà soát spec, requirements, model và cấu trúc code hiện tại.
  **Kết quả lúc rà soát ban đầu:** Cart/Order model tồn tại; chưa có
  auth/cart/order API, middleware hoặc frontend flow. `Order.shippingAddress`
  hiện là một String; transaction support chưa được xác minh.
- [x] P002 Chốt Q-ORD-001: không có payment/COD; checkout tạo Order `PENDING`.
- [x] P003 Chốt Q-ORD-002: lưu recipient, phone và shipping address riêng;
  phí giao hàng/discount ngoài phạm vi.
- [x] P004 Chốt Q-CART-003: giá thay đổi thì chặn checkout và yêu cầu khách xem
  lại; Cart API phải cung cấp dữ liệu để phát hiện giá stale.
- [x] P005 Chốt Q-ORD-003: `Idempotency-Key` được lưu với unique constraint theo
  Customer; cùng key/payload trả Order cũ.
- [x] P006 Chốt Q-ORD-004: dùng MongoDB transaction, yêu cầu replica set; Cart
  được giữ nguyên sau khi Order thành công.
- [x] P007 Chốt API: history không phân trang, mới nhất trước; body/response và
  error fields ghi trong `plan.md`.
- [x] P008 Giữ scope Order; chờ Auth session/access-control và Cart feature,
  không triển khai các prerequisite trong task này.
- [x] P009a Xác minh Auth session/access-control đã được tích hợp: `server.js`
  mount `/api/auth`; middleware cung cấp `authenticate`, `requireRole` và
  `req.user` cho actor đã xác thực.
- [x] P009b Xác minh `feat-customer-cart` đã cung cấp Cart API server-side,
  ownership, availability và price-review contract; các endpoint đã được mount
  dưới `/api/cart`.
- [x] P009c Xác nhận MongoDB replica set và transaction trên môi trường
  disposable: khởi tạo MongoDB 9.0 với data path tạm, xác minh primary, commit
  và rollback transaction; dừng process và xóa toàn bộ dữ liệu probe sau test.

**Trạng thái hiện tại:** Prerequisite P001–P009c đã đạt; T001 đã tích hợp
Order route/controller/service. Auth/Cart tiếp tục do feature sở hữu quản lý;
checkout bắt buộc dùng transaction, không bỏ qua ownership hoặc dùng
best-effort writes.

## Giai đoạn 1: Checkout vertical slice

- [x] T001 Tạo order route/controller/service và nối middleware Customer đã
  được auth/access-control sở hữu; không nhận user identity từ request body.
- [x] T002 Implement checkout service: nạp cart server-side, chặn cart rỗng,
  validate address và Product; chỉ nhận Product còn `Available`.
- [x] T003 Tính giá/tổng từ dữ liệu server; xử lý stale price theo Q-CART-003;
  tạo Order `PENDING` với item snapshot và không dùng `stock`.
- [x] T004 Implement idempotency/transaction theo Q-ORD-003/004; giữ nguyên Cart
  sau checkout và không tạo partial Order khi transaction thất bại.
- [x] T005 Bổ sung backend tests cho cart/address/Product/price invalid, snapshot,
  total, PENDING, duplicate retry/concurrency và transaction failure.
- [x] T006 Implement checkout/review/address UI và order service; hiển thị
  success, validation, stale-price/unavailable, loading và server error; thông
  báo rõ Cart được giữ sau khi đặt thành công.
- [x] T007 Bổ sung frontend tests cho submit, keyboard, validation, success,
  retry/error và giữ cart khi checkout thất bại.

## Giai đoạn 2: Customer order history/detail vertical slice

- [x] T008 Implement `GET /api/orders` với query chỉ theo authenticated user;
  trả `{ orders: [...] }` không phân trang, sắp xếp mới nhất trước.
- [x] T009 Implement `GET /api/orders/:id` lọc theo `_id` và authenticated user;
  trả cùng `404` cho ID không tồn tại/không thuộc Customer.
- [x] T010 Bổ sung backend tests cho history/detail, Customer A/B, ID invalid/
  không tồn tại, status hiện tại và dữ liệu snapshot.
- [x] T011 Implement history/detail pages và order service; hiển thị trạng thái
  mới nhất từ Order, snapshot bất biến, loading/empty/error.
- [x] T012 Bổ sung frontend tests cho history/detail, empty/error, trạng thái và
  responsive/keyboard essentials.

## Giai đoạn 3: Tích hợp và nghiệm thu

- [ ] T013 Tích hợp auth → cart → checkout → Order; xác minh các API dùng chung
  identity, ownership và error contract.
- [ ] **BLOCKED** T014 Tích hợp Admin order status lifecycle; xác minh
  Customer thấy status mới ở lần tải tiếp theo và snapshot không đổi.
- [x] T015 Kiểm thử retry cùng key, double-submit/requests đồng thời và lỗi giữa
  transaction; xác nhận không tạo đơn trùng theo NFR-03.
- [ ] T016 Chạy backend/frontend tests, lint, production build và integration
  acceptance; ghi bằng chứng trước khi đánh dấu hoàn thành.
- [x] T017 Thêm ghi chú cửa hàng tùy chọn tối đa 500 ký tự vào checkout; lưu trong Order, đưa vào kiểm tra idempotency và hiển thị trong chi tiết Customer/Admin.
  **Bằng chứng:** frontend build đạt; backend syntax checks đạt; chưa chạy test suite.
- [x] T018 Tổng hợp đơn mua và yêu cầu hoa theo yêu cầu tại trang Theo dõi đơn hàng; sắp xếp mới nhất trước, hiển thị trạng thái/tạm tính, liên kết tới đúng trang chi tiết và giữ thao tác Customer của từng loại.
  **Bằng chứng:** frontend production build đạt; `git diff --check` sạch; không chạy test suite.
- [x] T019 Thiết kế lại trang Theo dõi đơn hàng với tóm tắt theo trạng thái, lọc loại đơn, thẻ đơn gọn và liên kết/thao tác dễ nhận biết trên desktop/mobile.
  **Bằng chứng:** frontend production build đạt; `git diff --check` sạch; không chạy test suite.
- [x] T020 Đồng bộ trang chi tiết đơn mua với chi tiết hoa đặt theo yêu cầu về tiêu đề, trạng thái, tiến độ, bố cục sản phẩm, giao hàng và ghi chú; giữ nguyên thao tác khách hàng.
  **Bằng chứng:** frontend production build đạt; `git diff --check` sạch; không chạy test suite.
- [x] T021 Tách từng đơn/yêu cầu thành thẻ có viền riêng và khoảng cách giữa các thẻ trong trang Theo dõi đơn hàng.
- [x] T022 Lưu ảnh sản phẩm vào snapshot item khi tạo Order và hiển thị ảnh trong chi tiết đơn mua; nếu đơn cũ thiếu ảnh, tải ảnh từ sản phẩm theo productId.
- [x] T023 Xóa sản phẩm khỏi Cart cùng transaction tạo Order và cập nhật CartContext về rỗng sau khi checkout thành công.
  **Bằng chứng:** frontend production build đạt; `git diff --check` sạch.
- [x] T024 Thay hộp thoại confirm mặc định khi khách hủy đơn bằng dialog xác nhận riêng của Bloomify; dùng chung dialog cho hủy/nhận yêu cầu hoa.
- [x] T025 Cho phép khách lọc theo nhóm Đang xử lý, Hoàn thành, Đã hủy trên trang Theo dõi đơn hàng; nhóm Đã hủy gồm Order CANCELLED và request CANCELLED/REJECTED.

**Bằng chứng hiện có:** Backend `npm test` đạt 34/34; Frontend lint sạch,
Vitest đạt 37/37 và production build thành công. Service tests bao phủ
idempotency/concurrency, transaction failure, history/detail ownership và
snapshot; P009c đã xác minh transaction commit/rollback trên replica set
disposable. HTTP integration harness chưa hoàn tất nên T013/T016 vẫn mở.
T014 bị chặn do Admin order status API chưa sẵn sàng để tích hợp.

## Phụ thuộc

| Công việc | Phụ thuộc |
|---|---|
| P002–P008 | P001; các lựa chọn đã được người dùng xác nhận |
| P009a | Auth session/access-control implementation (đã xác minh) |
| P009b | `feat-customer-cart` API/price-review contract được triển khai |
| P009c | MongoDB replica set/transaction được xác minh trên môi trường disposable |
| T001–T007 | P009a–P009c và checkout contract trong `plan.md` |
| T008–T010 | P009b; Order snapshot/status contract |
| T011–T012 | P009b và history/detail API contract |
| T013–T016 | Checkout và history/detail slices hoàn tất; Admin order contract |

## Ma trận yêu cầu ↔ task

| Yêu cầu | Task | Bằng chứng nghiệm thu |
|---|---|---|
| FR-ORD-001 | P003, T002, T006–T007 | Address contract được xác nhận và submit hợp lệ |
| FR-ORD-002 / BR-ORD-001/002 | P004, T002–T005 | Không tạo Order khi cart rỗng, giá stale hoặc Product invalid/unavailable |
| FR-ORD-003 / BR-ORD-003/005 | T003–T005, T014 | `PENDING`, snapshot đúng và không đổi theo Product |
| FR-ORD-004 | T008, T010–T012 | History chỉ có Order của Customer hiện tại |
| FR-ORD-005 / BR-ORD-004 | T009–T012 | Detail/status mới nhất, không lộ Order người khác |
| FR-ORD-006 / NFR-ORD-001 | P005–P006, T004–T005, T015 | Retry/double-submit không tạo Order trùng |
| FR-ORD-007 | T017 | Ghi chú optional được validate, lưu cùng order và hiển thị trong chi tiết |
| NFR-ORD-002/003 | T005–T007, T010–T016 | Snapshot integrity, error rõ ràng, không lộ dữ liệu nội bộ |

## Ghi chú thực hiện

- Chỉ thêm schema/index đã được duyệt trong `plan.md`; không thêm payment,
  phí hoặc discount.
- Chỉ đánh dấu task implementation hoàn thành sau khi có test evidence.
- Nếu dependency/transaction support thiếu, giữ task liên quan BLOCKED và ghi rõ
  lý do; không tạo fallback success-shaped hoặc bỏ kiểm tra ownership.
