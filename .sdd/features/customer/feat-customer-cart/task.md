---
description: Các cổng quyết định và công việc triển khai Cart Customer
---

# Công việc: Giỏ hàng Customer

**Feature ID:** `feat-customer-cart`

**Đầu vào:** `spec.md`, `plan.md`, Cart/Product model hiện tại và auth/customer
identity contract được nhóm xác nhận.

## Trạng thái và điều kiện tiên quyết

- [x] P001 Rà soát spec, requirements, Cart/Product model, routes và frontend.
  **Kết quả:** Cart model chỉ có user/items product/quantity; Product đã có
  `Available`/`Unavailable`; chưa có Cart/Auth API, middleware hoặc UI.
- [x] P002 Chốt Q-CART-001: giới hạn quantity N = 20.
- [x] P003 Chốt Q-CART-002: Cart server-side theo Customer; không guest/local/
  merge và không tự hết hạn.
- [x] P004 Chốt Q-CART-003: giá đổi thì checkout bị chặn cho đến khi Customer
  review/xác nhận giá mới; đồng bộ với `feat-customer-order`.
- [x] P005 Duyệt `reviewedPrice` server-side trên Cart line; thêm confirm-price
  action chỉ cập nhật giá từ Product DB.
- [x] P006 Chốt Q-CART-004: optimistic concurrency bằng `Cart.__v`; stale
  mutation trả `409`, Frontend reload Cart.
- [x] P007 Chốt add Product đã có thì cộng quantity trên một line/Product;
  từ chối nếu tổng quantity vượt 20.
- [x] P008 Chốt không mở rộng sang Auth; chờ `feat-auth-session` và
  `feat-auth-access-control`.
- [ ] P009 Xác nhận Auth session/access-control đã triển khai middleware Customer
  và identity contract để Cart tích hợp.
- [ ] P010 Chốt API error envelope/status codes và cách trả Cart line khi
  Product ref bị thiếu, trước khi bắt đầu code.

**BLOCKED:** T001–T014 chưa bắt đầu cho tới khi P009 và P010 hoàn tất. Không
tạo Cart endpoint thiếu ownership, không tự triển khai auth và không dùng giá
client làm nguồn tin cậy.

## Giai đoạn 1: Cart backend vertical slice

- [ ] T001 Tạo Cart routes/controller/service và mount sau middleware Customer
  đã được Auth/Access-Control sở hữu.
- [ ] T002 Implement `GET /api/cart`: query theo authenticated user, populate
  line details, availability, stale-price state và server-calculated totals.
- [ ] T003 Implement add line; validate Product Available, ObjectId, integer
  quantity 1..N và semantics duplicate product đã duyệt.
- [ ] T004 Implement update quantity/remove với ownership, max N và concurrency
  contract; giữ line khi Product chuyển Unavailable.
- [ ] T005 Implement server-side price review/confirm theo schema/API đã duyệt;
  không nhận giá từ client để tính hoặc xác nhận.
- [ ] T006 Bổ sung backend tests cho ownership, validation, availability,
  stale price, totals, duplicate line, missing Product và concurrent updates.

## Giai đoạn 2: Cart UI/API integration vertical slice

- [ ] T007 Tạo `cartService.js` để đọc/add/update/remove/confirm price theo
  contract API đã duyệt.
- [ ] T008 Tạo cart page/component và route; hiển thị line items, quantity,
  subtotal/total, loading/empty/error và action xóa.
- [ ] T009 Thêm cart action/count ở header theo `DESIGN.md`, giữ count không lệch
  wordmark (count là tổng quantity) và thao tác được bằng keyboard/touch.
- [ ] T010 Hiển thị rõ `Unavailable` và `price requires review`; ngăn checkout
  khi Cart còn Product unavailable hoặc giá stale.
- [ ] T011 Bổ sung frontend tests cho load/empty/error, quantity/remove, total,
  stale-price confirmation, unavailable state và keyboard actions.

## Giai đoạn 3: Checkout handoff và nghiệm thu

- [ ] T012 Tích hợp `feat-customer-order`: checkout server-side reject cart
  unavailable/stale; giữ Cart nguyên sau khi Order thành công theo quyết định
  đã xác nhận.
- [ ] T013 Kiểm thử end-to-end: add → price/state change → reload/review →
  checkout handoff; xác nhận không dùng giá client.
- [ ] T014 Chạy backend/frontend tests, lint, production build; ghi evidence và
  chỉ đánh dấu task hoàn thành sau khi pass.

## Phụ thuộc

| Công việc | Phụ thuộc |
|---|---|
| P002–P008 | P001; các lựa chọn đã được người dùng xác nhận |
| P009 | Auth session/access-control middleware và identity contract được triển khai |
| P010 | P001; xác nhận API details còn mở |
| T001–T006 | P002–P007, P009 và P010 |
| T007–T011 | Cart API contract; T001–T006 theo endpoint liên quan |
| T012–T013 | Auth/Cart/Order slices đã tích hợp |
| T014 | T001–T013 và test/build evidence |

## Ma trận yêu cầu ↔ task

| Yêu cầu | Task | Bằng chứng nghiệm thu |
|---|---|---|
| FR-CART-001 / BR-CART-001 | T003, T006, T008, T011 | Chỉ Product Available được thêm |
| FR-CART-002 / BR-CART-002 | P002, T003–T006 | Server chặn quantity ngoài 1..N |
| FR-CART-003 | T002–T004, T008, T011 | Remove và subtotal/total đúng giá server |
| FR-CART-004 / BR-CART-003 | T002, T004, T008, T010–T011 | Unavailable line còn trong Cart và có nhãn |
| FR-CART-005 / BR-CART-004 | P004–P005, T005, T010, T012–T013 | Checkout bị chặn khi unavailable/stale |
| FR-CART-006 / NFR-CART-001 | P008, T001–T006, T013 | Không đọc/sửa Cart Customer khác |
| NFR-CART-002 | T008–T011, T014 | Loading/empty/error rõ, bàn phím/responsive |

## Ghi chú thực hiện

- N là giới hạn nhập liệu nghiệp vụ, không phải số tồn kho.
- Product chuyển Unavailable vẫn giữ lại trong Cart đến khi Customer xóa.
- Chỉ đánh dấu task implementation hoàn thành sau test evidence; nếu Auth hoặc
  Cart dependency thiếu, giữ trạng thái BLOCKED và ghi rõ lý do.
