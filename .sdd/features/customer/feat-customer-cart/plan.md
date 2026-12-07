# Kế hoạch triển khai: Giỏ hàng Customer

**Feature ID:** `feat-customer-cart` | **Ngày:** 2026-12-07
**Đặc tả:** `spec.md`
**Trạng thái:** Chính sách nghiệp vụ đã chốt; còn API details và Auth
prerequisite. Implementation BLOCKED cho tới khi Auth middleware Customer sẵn sàng.

## 1. Mục tiêu

Customer đã đăng nhập có thể thêm hoa đang `Available`, xem/sửa/xóa các dòng
giỏ, kiểm tra subtotal/total và nhận biết hoa không còn khả dụng hoặc có giá
thay đổi. Backend kiểm tra ownership, availability và quantity; checkout bị
chặn khi cart còn dòng unavailable hoặc giá chưa được Customer xem lại.

## 2. Hiện trạng đã xác minh

- Backend Express/Mongoose dùng CommonJS. Hiện `server.js` chỉ mount catalog
  routes; chưa có Cart routes/controller/service hoặc auth middleware.
- Frontend hiện chỉ có catalog/product detail routes; chưa có cart page, cart
  state/provider hoặc API service.
- `Cart` model hiện lưu một document/user duy nhất với `items[{ product,
  quantity }]`; quantity có `min: 1`, chưa có max. Chưa có giá đã xem, trạng
  thái review, version hoặc API semantics.
- `Product` model có `price`, `status: Available|Unavailable` và `stock`.
  Availability đã có trong code; nghiệp vụ không sử dụng `stock`.
- Auth/session/access-control là feature riêng và hiện chưa có API/middleware;
  Customer identity phải đến từ middleware được các feature auth sở hữu.
- Backend có `node:test`; Frontend có Vitest/Testing Library. Không cần thêm
  dependency cho hướng dự kiến.

## 3. Phạm vi và nguyên tắc

### Trong phạm vi

- Cart Customer có kiểm tra ownership ở Backend.
- Thêm Product chỉ khi `Available`; dòng đã thêm được giữ lại nếu Product
  chuyển `Unavailable`, hiển thị nhãn chữ và có thể xóa.
- Cập nhật quantity trong giới hạn 1..20; tính subtotal/total từ
  Product price hiện tại trên server.
- Nếu giá đã đổi so với giá Customer xem, yêu cầu Customer xem lại/xác nhận;
  checkout không được dùng giá client làm giá tính tiền.
- Giao diện có loading/empty/error, responsive và hỗ trợ bàn phím theo
  `DESIGN.md`.

### Ngoài phạm vi

- Guest/local-storage cart, merge cart khi đăng nhập, hoặc cart cho Admin.
- Checkout, tạo Order/history/status; thuộc `feat-customer-order`.
- Quản lý tồn kho số lượng, payment, phí giao hàng, discount.
- Tự triển khai auth/session/authorization trong feature này.

### Quy tắc dữ liệu

- Không nhận `userId` từ body/query; tìm Cart bằng identity đã xác thực.
- Khi thêm, Backend nạp Product từ DB và xác nhận `Available`; chỉ ghi product
  ref và quantity cùng metadata đã được plan duyệt.
- Không tin Product name, price, subtotal hoặc total do Frontend gửi.
- Product chuyển `Unavailable` không bị loại khỏi Cart; vẫn trả đủ thông tin
  snapshot cần để Customer nhận diện và xóa dòng.
- Checkout chỉ được bật khi Cart không rỗng, tất cả Product `Available` và mọi
  giá stale đã được Customer review lại.

## 4. Phụ thuộc và điều kiện chặn

1. `feat-auth-session` và `feat-auth-access-control` phải cung cấp phiên,
   `req.user`/identity và pattern Customer ownership. Không tạo middleware
   token/cart riêng.
2. `feat-catalog-browsing`/`feat-admin-product-management` cung cấp Product
   identity, giá và trạng thái `Available`/`Unavailable`.
3. `feat-customer-order` dùng Cart API/status-price contract để chặn checkout
   khi có dòng unavailable hoặc giá stale. Order spec đã xác nhận stale price
   phải yêu cầu review trước khi đặt.
4. Các quyết định Cart đã chốt; không triển khai endpoint trước khi Auth
   dependencies cung cấp Customer identity/middleware. Schema price review và
   optimistic concurrency theo các lựa chọn đã duyệt.

## 5. Quyết định đã xác nhận

| ID | Quyết định | Trạng thái |
|---|---|---|---|
| Q-CART-001 | N = 20; server reject quantity ngoài 1..20. | Đã duyệt |
| Q-CART-002 | Persist Cart trên server theo Customer; không guest/local/merge và không tự hết hạn. | Đã duyệt |
| Q-CART-003 | Giá đổi so với giá Customer xem thì checkout bị chặn tới khi được review/xác nhận; Backend tính theo Product hiện tại. | Đã duyệt |
| Price review data | Lưu `reviewedPrice` trong Cart item; khởi tạo từ Product DB và chỉ cập nhật qua confirm action lấy giá server-side. | Đã duyệt |
| Q-CART-004 | Optimistic concurrency bằng Mongoose `__v`; stale mutation trả `409` và Frontend reload Cart. | Đã duyệt |
| Add existing Product | Một dòng/Product; add cùng Product cộng quantity hiện tại, reject tổng > 20. | Đã duyệt |
| API details | Add trùng Product cộng quantity đã chốt; envelope/status codes và biểu diễn Cart line có Product bị xóa cần xác nhận trước khi code. | Còn mở |
| Auth dependency | Không tự triển khai Auth; chờ `feat-auth-session` và `feat-auth-access-control`. | Đã duyệt |

Không tự triển khai Auth middleware trong Cart feature.

## 6. API contract

Các path/body dưới đây là đề xuất triển khai. Quy tắc đã xác nhận được đánh
dấu rõ; envelope/status codes và response cho Product ref bị thiếu cần chốt
trước khi code.

### `GET /api/cart`

- Auth: Customer đã đăng nhập.
- Backend tìm Cart theo authenticated user; nếu chưa có Cart, trả response giỏ
  rỗng `{ items: [], totalQuantity: 0, subtotal: 0, total: 0, version: 0 }`.
- Mỗi dòng hiển thị thông tin Product cần cho cart: id, name, image, current
  price/status, `reviewedPrice`, quantity, line subtotal và `requiresPriceReview`.
- Response `{ items, totalQuantity, subtotal, total, version }`. Giá/tổng được
  tính từ Product hiện tại server-side; không trả stock count.
- Dangling Product ref không bị âm thầm bỏ; cách biểu diễn, tính totals và
  status/error response cần chốt trước khi code.

### `POST /api/cart/items`

- Auth: Customer.
- Body đề xuất: `{ productId, quantity }`; không nhận userId hoặc giá.
- Validate ObjectId, quantity integer 1..N và Product `Available`.
- Add cùng Product tăng quantity trên dòng hiện tại; từ chối nếu tổng vượt 20.
- Tạo dòng mới ghi `reviewedPrice` từ Product DB. Product unavailable hoặc
  không tồn tại phải bị từ chối; status/error envelope theo API convention cần
  xác nhận trước khi code.
- Thành công trả Cart response mới nhất.

### `PATCH /api/cart/items/:productId`

- Auth: Customer; truy vấn Cart bằng actor hiện tại.
- Body `{ quantity, version }`; validate integer 1..20, so version với
  `Cart.__v` và tăng version khi ghi.
- Stale version trả `409`; Frontend reload Cart rồi để Customer thử lại.
- Cho phép quantity update khi Product unavailable; không xóa dòng hoặc cho
  phép checkout.

### `DELETE /api/cart/items/:productId`

- Auth: Customer; chỉ xóa dòng thuộc Cart actor hiện tại.
- Dòng unavailable/stale vẫn có thể xóa.
- Mutation thành công trả Cart response mới nhất; error envelope/status theo
  API convention cần xác nhận trước khi code.

### `POST /api/cart/items/:productId/confirm-price`

- Để áp dụng Q-CART-003: server đọc Product price mới nhất và ghi nhận
  Customer đã xem/xác nhận giá đó; body không chứa giá.
- Body `{ version }`; chỉ cập nhật `reviewedPrice` nếu version còn mới.
  Product không tồn tại bị từ chối theo API error contract sẽ chốt; thành công
  trả Cart response mới nhất.

## 7. Data flow đề xuất

```text
Catalog add-to-cart
  → auth middleware xác thực Customer
  → controller validate productId/quantity
  → service đọc Product; reject nếu không Available
  → service upsert Cart line và reviewedPrice lấy từ DB
  → trả Cart totals theo Product hiện tại

Customer mở/cập nhật Cart
  → query Cart theo authenticated user
  → populate Product, giữ dòng kể cả khi Unavailable
  → so current price với reviewedPrice; đánh dấu stale
  → update/remove theo ownership và concurrency contract

Checkout handoff
  → Cart API cung cấp unavailable/stale flags
  → Order API revalidates Cart/Product server-side
  → reject trước khi tạo Order nếu còn unavailable/stale
```

## 8. Kiến trúc dự kiến

### Backend

- Tạo `backend/routes/cartRoutes.js`, `backend/controllers/cartController.js`
  và `backend/services/cartService.js` theo layer hiện có.
- Mount `/api/cart` trong `server.js` sau khi Auth middleware sẵn sàng; dùng
  middleware Customer/access-control được feature auth sở hữu.
- Giữ validation/quantity, Product availability, totals, price-review state,
  ownership và persistence ở service; Controller chỉ điều phối HTTP.
- Bổ sung `reviewedPrice` vào embedded Cart item; bật
  `optimisticConcurrency: true` trên Cart schema và expose version `__v`.
- Persist theo server-side Cart/user, không đặt TTL/auto-expiry.
- Product bị xóa/missing ref phải trả lỗi/đánh dấu theo contract được chốt;
  không giả định dòng đó là Available hoặc silently drop.

### Frontend

- Tạo `frontend/src/services/cartService.js` và cart page/component theo convention.
- Thêm link/cart count ở header theo `DESIGN.md`; cart count chỉ hiển thị khi
  khác 0 (tổng quantity), không làm lệch wordmark.
- Cart layout task-focused: ảnh/tên/giá/số lượng/subtotal, remove action, total
  và nút checkout; unavailable/stale có nhãn chữ và hướng xử lý.
- Dùng control có label/focus visible, target tối thiểu 44px, hỗ trợ keyboard
  và mobile. Không dùng màu đơn lẻ để báo unavailable/error.
- Khi API update thất bại, giữ dữ liệu server gần nhất và hiển thị lỗi; không
  tạo optimistic state giả như đã lưu thành công.

## 9. Kiểm thử và nghiệm thu

- Backend tests: ownership; Product Available/Unavailable/missing; quantity
  null/string/decimal/zero/negative/>N; add/update/remove; duplicate product
  semantics; totals; stale-price detection/confirmation; concurrent updates.
- Frontend tests: cart load/empty/error, line details, quantity, remove,
  unavailable/stale labels, totals, confirmation flow, checkout disabled,
  keyboard and responsive essentials.
- Integration: add Available product, chuyển sang Unavailable, reload Cart và
  xác nhận line còn nguyên/checkout blocked; đổi giá, xác nhận review, sau đó
  Order API nhận lại current server price policy.
- Ownership tests: Customer A không đọc/sửa Cart của B; Visitor/Admin bị chặn
  theo auth contract.
- Chạy test/lint/build hiện có; không thêm dependency hoặc seed/mutate dữ liệu
  môi trường dùng chung.

## 10. Ngoài phạm vi/không tự suy diễn

- Không có guest/local/merge hoặc auto-expiry; không đổi policy nếu chưa có yêu cầu mới.
- Không thêm stock behavior, payment, fees hoặc discount.
- Không mở checkout tạo Order hoặc duplicate Order logic trong cart feature.
- Không triển khai auth/session/access-control.
