---
description: Các cổng quyết định và công việc triển khai checkout, order history/detail
---

# Công việc: Checkout và đơn hàng Customer

**Feature ID:** `feat-customer-order`

**Đầu vào:** `spec.md`, `plan.md`, Order/Cart model hiện tại và contract auth/cart
được nhóm xác nhận.

## Trạng thái và điều kiện tiên quyết

- [x] P001 Rà soát spec, requirements, model và cấu trúc code hiện tại.
  **Kết quả:** Cart/Order model tồn tại; chưa có auth/cart/order API, middleware
  hoặc frontend flow. `Order.shippingAddress` hiện là một String; transaction
  support chưa được xác minh.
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
- [ ] P009 Xác minh các dependency Auth/Cart đã được triển khai và tích hợp;
  xác nhận môi trường test/triển khai hỗ trợ MongoDB replica set.

**BLOCKED:** T001–T016 chưa bắt đầu cho tới khi P009 hoàn tất. Hiện source chưa
có auth/cart API hoặc middleware; không tạo order endpoint tạm, không bỏ qua
ownership, và không thay thế transaction bằng best-effort writes.

## Giai đoạn 1: Checkout vertical slice

- [ ] T001 Tạo order route/controller/service và nối middleware Customer đã
  được auth/access-control sở hữu; không nhận user identity từ request body.
- [ ] T002 Implement checkout service: nạp cart server-side, chặn cart rỗng,
  validate address và Product; chỉ nhận Product còn `Available`.
- [ ] T003 Tính giá/tổng từ dữ liệu server; xử lý stale price theo Q-CART-003;
  tạo Order `PENDING` với item snapshot và không dùng `stock`.
- [ ] T004 Implement idempotency/transaction theo Q-ORD-003/004; giữ nguyên Cart
  sau checkout và không tạo partial Order khi transaction thất bại.
- [ ] T005 Bổ sung backend tests cho cart/address/Product/price invalid, snapshot,
  total, PENDING, duplicate retry/concurrency và transaction failure.
- [ ] T006 Implement checkout/review/address UI và order service; hiển thị
  success, validation, stale-price/unavailable, loading và server error; thông
  báo rõ Cart được giữ sau khi đặt thành công.
- [ ] T007 Bổ sung frontend tests cho submit, keyboard, validation, success,
  retry/error và giữ cart khi checkout thất bại.

## Giai đoạn 2: Customer order history/detail vertical slice

- [ ] T008 Implement `GET /api/orders` với query chỉ theo authenticated user;
  trả `{ orders: [...] }` không phân trang, sắp xếp mới nhất trước.
- [ ] T009 Implement `GET /api/orders/:id` lọc theo `_id` và authenticated user;
  trả cùng `404` cho ID không tồn tại/không thuộc Customer.
- [ ] T010 Bổ sung backend tests cho history/detail, Customer A/B, ID invalid/
  không tồn tại, status hiện tại và dữ liệu snapshot.
- [ ] T011 Implement history/detail pages và order service; hiển thị trạng thái
  mới nhất từ Order, snapshot bất biến, loading/empty/error.
- [ ] T012 Bổ sung frontend tests cho history/detail, empty/error, trạng thái và
  responsive/keyboard essentials.

## Giai đoạn 3: Tích hợp và nghiệm thu

- [ ] T013 Tích hợp auth → cart → checkout → Order; xác minh các API dùng chung
  identity, ownership và error contract.
- [ ] T014 Tích hợp Admin order status lifecycle; xác minh Customer thấy status
  mới ở lần tải tiếp theo và snapshot không đổi.
- [ ] T015 Kiểm thử retry cùng key, double-submit/requests đồng thời và lỗi giữa
  transaction; xác nhận không tạo đơn trùng theo NFR-03.
- [ ] T016 Chạy backend/frontend tests, lint, production build và integration
  acceptance; ghi bằng chứng trước khi đánh dấu hoàn thành.

## Phụ thuộc

| Công việc | Phụ thuộc |
|---|---|
| P002–P008 | P001; các lựa chọn đã được người dùng xác nhận |
| P009 | Auth session/access-control/Cart APIs được triển khai; MongoDB replica set sẵn sàng |
| T001–T007 | P009 và checkout contract trong `plan.md` |
| T008–T010 | P009; Order snapshot/status contract |
| T011–T012 | P009 và history/detail API contract |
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
| NFR-ORD-002/003 | T005–T007, T010–T016 | Snapshot integrity, error rõ ràng, không lộ dữ liệu nội bộ |

## Ghi chú thực hiện

- Chỉ thêm schema/index đã được duyệt trong `plan.md`; không thêm payment,
  phí hoặc discount.
- Chỉ đánh dấu task implementation hoàn thành sau khi có test evidence.
- Nếu dependency/transaction support thiếu, giữ task liên quan BLOCKED và ghi rõ
  lý do; không tạo fallback success-shaped hoặc bỏ kiểm tra ownership.
