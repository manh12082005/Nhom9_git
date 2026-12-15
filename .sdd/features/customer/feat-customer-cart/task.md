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
- [x] P009 Xác nhận Auth session/access-control đã triển khai `authenticate`,
  `requireRole` và `req.user` để Cart tích hợp; dùng middleware Auth sẵn có.
- [x] P010 Chốt lỗi API `{ message, error: { code } }`, status 400/404/409
  và contract Product ref thiếu: trả `product: null`, `isMissing: true`, totals
  null, giữ khả năng remove.

**Trạng thái hiện tại:** T001–T011 hoàn tất; T012–T014 BLOCKED tới khi
`feat-customer-order` sẵn sàng. Không tự triển khai auth và không dùng giá
client làm nguồn tin cậy.

## Giai đoạn 1: Cart backend vertical slice

- [x] T001 Tạo Cart routes/controller/service và mount sau middleware Customer
  đã được Auth/Access-Control sở hữu.
- [x] T002 Implement `GET /api/cart`: query theo authenticated user, populate
  line details, availability, stale-price state và server-calculated totals.
- [x] T003 Implement add line; validate Product Available, ObjectId, integer
  quantity 1..N và semantics duplicate product đã duyệt.
- [x] T004 Implement update quantity/remove với ownership, max N và concurrency
  contract; giữ line khi Product chuyển Unavailable.
- [x] T005 Implement server-side price review/confirm theo schema/API đã duyệt;
  không nhận giá từ client để tính hoặc xác nhận.
- [x] T006 Bổ sung backend tests cho ownership, validation, availability,
  stale price, totals, duplicate line, missing Product và concurrent updates.

## Giai đoạn 2: Cart UI/API integration vertical slice

- [x] T007 Tạo `cartService.js` để đọc/add/update/remove/confirm price theo
  contract API đã duyệt.
- [x] T008 Tạo cart page/component và route; hiển thị line items, quantity,
  subtotal/total, loading/empty/error và action xóa; quantity tự lưu khi rời ô
  nhập, không cần nút cập nhật.
- [x] T009 Thêm cart action/count ở header theo `DESIGN.md`, giữ count không lệch
  wordmark (count là tổng quantity) và thao tác được bằng keyboard/touch.
- [x] T010 Hiển thị rõ `Unavailable` và `price requires review`; ngăn checkout
  khi Cart còn Product unavailable hoặc giá stale.
- [x] T011 Bổ sung frontend tests cho load/empty/error, quantity/remove, total,
  tự lưu quantity, stale-price confirmation, unavailable state và keyboard actions.

## Giai đoạn 3: Checkout handoff và nghiệm thu

- [ ] T012 **BLOCKED** Tích hợp `feat-customer-order`: checkout server-side reject
  cart
  unavailable/stale; giữ Cart nguyên sau khi Order thành công theo quyết định
  đã xác nhận.
- [ ] T013 **BLOCKED** Kiểm thử end-to-end: add → price/state change → reload/review →
  checkout handoff; xác nhận không dùng giá client.
- [ ] T014 **BLOCKED** Hoàn tất nghiệm thu integration sau T012–T013; ghi
  evidence và chỉ đánh dấu task hoàn thành sau khi pass.

**Validation đã chạy cho T001–T011:** backend `npm test` (24/24 pass);
frontend `npm test` (27/27 pass), `npm run lint` (không cảnh báo) và
`npm run build` pass.

**Blocker T012–T013:** Order API/checkout chưa được triển khai; không bật hoặc
giả lập checkout trong Cart UI. Theo dõi dependency tại
`.sdd/features/customer/feat-customer-order/task.md`.

## Phụ thuộc

| Công việc | Phụ thuộc |
|---|---|
| P002–P008 | P001; các lựa chọn đã được người dùng xác nhận |
| P009–P010 | Auth middleware đã triển khai; contract API đã được xác nhận |
| T001–T006 | P002–P010 |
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
