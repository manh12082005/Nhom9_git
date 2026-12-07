# Kế hoạch triển khai: Checkout và đơn hàng Customer

**Feature ID:** `feat-customer-order` | **Ngày:** 2026-12-07
**Đặc tả:** `spec.md`
**Trạng thái kế hoạch:** Các quyết định nghiệp vụ đã được xác nhận; implementation
BLOCKED cho tới khi các feature Auth/Cart phụ thuộc được triển khai và tích hợp.

## 1. Mục tiêu

Triển khai lát cắt dọc để Customer đã xác thực có thể checkout cart, tạo Order
`PENDING` với snapshot bất biến, và xem danh sách/chi tiết/trạng thái đơn của
chính mình. Backend là nguồn quyết định cuối cùng cho identity, ownership,
availability, giá và tổng tiền.

Các quyết định đã xác nhận được ghi ở mục 5 và trong Clarifications của spec.
Không triển khai dependency Auth/Cart trong feature order.

## 2. Hiện trạng đã xác minh

- Backend hiện dùng Express 5, Mongoose và CommonJS; `server.js` chỉ mount
  route catalog (`/api/products`, `/api/categories`). Chưa có order/cart/auth
  route, controller, service hoặc auth middleware.
- Frontend hiện chỉ có route catalog và product detail; chưa có checkout,
  order history/detail, auth context hay cart UI/API service.
- `Cart` model hiện có `user` unique và `items[{ product, quantity }]`;
  chưa có giá snapshot, version, hoặc giới hạn số lượng tối đa.
- `Order` model hiện có `user`, item snapshot (`product`, `name`, `price`,
  `quantity`), `totalAmount`, một field `shippingAddress` kiểu String và
  status enum mặc định `PENDING`. Chưa có idempotency key hoặc audit/history
  fields. Thay đổi schema giao hàng/idempotency đã được duyệt trong clarifications.
- `Product` có `price` và `status` (`Available`/`Unavailable`); không dùng
  `stock` cho nghiệp vụ.
- User model có `CUSTOMER`/`ADMIN`, nhưng chưa có API cấp phiên hoặc middleware
  chứng minh identity đã được xác thực.
- `config/db.js` kết nối qua `mongoose.connect`; chưa có bằng chứng cấu hình
  MongoDB replica set/transaction trong môi trường phát triển hay triển khai.
- Backend dùng `node:test`; Frontend dùng Vitest/Testing Library. Không cần
  thêm dependency cho hướng triển khai dự kiến.

## 3. Phạm vi và nguyên tắc

### Trong phạm vi

- Tạo Order từ cart server-side sau khi xác minh Customer, cart, address,
  availability và giá; chặn tạo đơn nếu giá khác giá Customer đã xem.
- Lưu snapshot theo model Order hiện có; thay đổi Product sau đó không sửa
  snapshot. Lưu người nhận, điện thoại và địa chỉ thành các field riêng.
- Cho Customer xem danh sách/chi tiết/trạng thái mới nhất chỉ thuộc tài khoản
  của họ; giữ cart sau khi đặt thành công.
- Tích hợp với auth, cart và Admin order status lifecycle theo contract của
  các feature sở hữu đó.

### Ngoài phạm vi

- Payment gateway, COD, hoàn tiền, phí giao hàng, discount, thông báo hoặc
  giao vận bên thứ ba.
- Admin order listing/status/cancellation; thuộc
  `feat-admin-order-management`.
- Tồn kho số lượng, sửa/xóa snapshot đơn đã tạo hoặc thay đổi Order status
  ngoài lifecycle do Admin order management sở hữu.
- Tự triển khai lại auth/cart hoặc tự tạo role/session contract riêng.

### Nguyên tắc dữ liệu

- Không nhận `userId`, giá, tổng tiền hoặc item snapshot làm nguồn tin cậy từ
  client. `userId` lấy từ identity đã được auth middleware xác thực; dòng hàng,
  tên, giá, số lượng và tổng được đọc/tính server-side.
- Chỉ tạo snapshot từ Product còn `Available` tại thời điểm checkout.
- Nếu checkout bị từ chối do cart rỗng, giá thay đổi, Product không tồn tại/
  `Unavailable`, hoặc address không hợp lệ, không tạo Order.
- Đọc history/detail từ Order snapshot và status hiện tại; không populate giá/
  tên Product hiện tại để ghi đè snapshot.
- Lọc Order theo authenticated user ngay trong truy vấn. Không trả dữ liệu
  khác biệt cho ID không tồn tại và ID thuộc Customer khác nếu khác biệt đó
  có thể tiết lộ ownership.

## 4. Phụ thuộc và điều kiện chặn

1. `feat-auth-session` phải cung cấp phiên và identity contract.
   `feat-auth-access-control` phải cung cấp middleware/ownership pattern;
   endpoint Customer dùng actor đã xác thực, không tin ID trong body.
2. `feat-customer-cart` phải chốt persistence/API, quantity limit và cách báo
   cart có Product unavailable hoặc giá đã thay đổi. Để áp dụng chính sách
   stale-price mà không tin giá client, Cart API phải cung cấp giá/revision
   được lưu hoặc xác minh server-side tại lần Customer xem lại. Cart hiện chưa
   có API; user đã chọn chờ feature này, không mở rộng scope.
3. `feat-admin-product-management` phải cung cấp trạng thái Product khả dụng;
   `feat-admin-order-management` phải dùng chung Order status contract.
4. Chưa code API/UI checkout cho tới khi Auth/Cart dependencies sẵn sàng; xác
   minh contract và environment replica set trước khi bắt đầu transaction tests.

## 5. Quyết định đã xác nhận

| ID | Quyết định | Trạng thái |
|---|---|---|
| Q-ORD-001 | Không thanh toán/COD; checkout chỉ tạo Order `PENDING`. | Đã duyệt |
| Q-ORD-002 | Tách `recipientName`, `recipientPhone`, `shippingAddress`; không thêm phí ship/discount. | Đã duyệt |
| Q-CART-003 | Nếu giá đổi so với giá Customer đã xem, chặn checkout và yêu cầu xem lại; Cart feature phải cung cấp dữ liệu để phát hiện stale price. | Chính sách đã duyệt; dependency Cart còn thiếu |
| Q-ORD-003 | Nhận `Idempotency-Key`; lưu trên Order với unique compound index theo Customer; retry cùng key/payload trả lại Order cũ. | Đã duyệt |
| Q-ORD-004 | Dùng MongoDB transaction; môi trường phải chạy replica set. | Đã duyệt; cần xác minh environment |
| API history | `GET /api/orders` không phân trang, mới nhất trước, response `{ orders: [...] }`; checkout/detail trả order object. | Đã duyệt |
| Cart sau checkout | Giữ nguyên cart sau khi Order tạo thành công. | Đã duyệt |
| Dependency scope | Không triển khai Auth/Cart trong feature này; chờ các feature đó cung cấp API/middleware. | Đã duyệt |

## 6. API contract

Các route dưới đây đã được chọn cho feature; tích hợp auth/error middleware
phải theo contract của feature sở hữu.

### `POST /api/orders`

- Auth: Customer đã xác thực; từ chối Visitor/Admin theo contract access-control.
- Header: `Idempotency-Key` bắt buộc cho request checkout.
- Body: `{ recipientName, recipientPhone, shippingAddress }`. Không nhận
  `userId`, `items`, `price` hoặc `totalAmount` như nguồn dữ liệu order.
- Backend: nạp cart của actor; kiểm tra không rỗng; kiểm tra từng Product tồn
  tại, `Available`, và giá theo chính sách Q-CART-003; tạo item snapshot và
  tính `totalAmount`; lưu status `PENDING`.
- Idempotency: khóa lưu trên Order và unique theo Customer; replay cùng key và
  cùng checkout payload trả Order đã tạo, key reuse với payload khác trả `409`.
- Transaction: đọc Cart/Product, xác minh availability/giá và tạo Order trong
  MongoDB transaction. Cart không bị xóa/sửa sau khi đặt.
- Thành công: HTTP `201`; body là Order object (public fields đã chọn).
- Lỗi dự kiến: `400` input/address/cart không hợp lệ; `401` chưa xác thực;
  `403` sai role theo auth contract; `404` Order không tồn tại/không thuộc
  Customer; `409` stale price/availability hoặc key được dùng với payload
  khác. Lỗi thường dùng `{ message }`; stale conflict thêm
  `changedItems: [{ productId, name, currentPrice, reason }]` để UI hướng dẫn
  xem lại cart. Status auth phải đồng bộ middleware.

### `GET /api/orders`

- Auth: Customer đã xác thực.
- Backend lọc `{ user: authenticatedUserId }`; trả Order snapshot và status
  hiện tại, ưu tiên đơn mới nhất trước.
- Không phân trang; response `200 { orders: [...] }`.

### `GET /api/orders/:id`

- Auth: Customer đã xác thực.
- Query đồng thời theo `_id` và authenticated user; ID sai/không thuộc Customer
  trả cùng response `404` để không tiết lộ ownership.
- Trả Order object với snapshot đã lưu và status hiện tại, không lấy lại giá/tên
  từ Product.

## 7. Data flow đề xuất

```text
Customer checkout
  → auth middleware xác thực identity/role
  → controller validate address và idempotency contract
  → service đọc Cart theo authenticated user
  → service kiểm tra cart, Product Available và chính sách giá hiện hành
  → tính total từ Product server-side; tạo PENDING Order snapshot
  → transaction ghi idempotency key và Order; giữ nguyên Cart
  → trả response cho Frontend

Customer history/detail
  → auth middleware xác thực Customer
  → service query Order theo authenticated user
  → trả snapshot và status đã lưu
```

## 8. Kiến trúc dự kiến

### Backend

- Tạo `backend/routes/orderRoutes.js`, `backend/controllers/orderController.js`
  và `backend/services/orderService.js` theo layer hiện có.
- Mount `/api/orders` trong `backend/server.js` sau khi auth middleware sẵn
  sàng; dùng middleware được feature auth sở hữu, không tự parse token riêng.
- Giữ logic cart, Product validation, giá/tổng, snapshot, idempotency và
  persistence trong service; controller chỉ điều phối HTTP.
- Cập nhật `Order` schema để lưu `recipientName`, `recipientPhone` và
  `idempotencyKey`; thêm unique compound index theo Customer/key dùng partial
  filter để không xung đột với Order cũ chưa có key. Giữ `shippingAddress`.
- Dùng MongoDB transaction; kiểm tra ứng dụng kết nối được replica set trước
  khi bật checkout. Không có fallback bỏ transaction.
- Cart giữ nguyên sau checkout; không gọi clear/remove trên success.

### Frontend

- Mở rộng `App.jsx` bằng routes checkout, order history và order detail theo
  auth/navigation contract đã có; không dựng auth/cart state song song.
- Tạo `frontend/src/services/orderService.js` cho request checkout/list/detail.
- Tạo pages/components theo convention hiện có: checkout review/address,
  history list và detail; giữ loading/empty/error/success states, label, focus
  bàn phím và responsive theo `DESIGN.md`.
- Cart UI hiển thị lỗi giá/availability theo cart API; checkout không tự sửa
  line/giá phía client. Sau thành công hiển thị Order và thông báo cart còn
  nguyên theo quyết định đã chốt.

## 9. Kiểm thử và nghiệm thu

- Backend service/controller: cart rỗng; address invalid; Product missing/
  unavailable; giá stale; total và snapshot server-side; status PENDING;
  retry cùng key và simultaneous duplicate theo idempotency contract.
- Transaction/integrity: lỗi ở từng bước không để Order/cart ở trạng thái
  một phần theo semantics đã được duyệt; cần môi trường MongoDB phù hợp.
- Authorization/privacy: Visitor/Admin bị từ chối ở customer endpoint; Customer
  A không đọc Order của B; response không tiết lộ password/hash/token hoặc
  ownership.
- Snapshot: thay đổi Product price/name/status sau đặt không đổi history/detail;
  status Admin cập nhật hiển thị mới ở lần tải sau.
- Frontend: submit address, review cart, success/error, unavailable/stale
  conflict, order history/detail, loading/empty/error, keyboard/responsive.
- Tích hợp: checkout tạo đúng một Order và xử lý cart theo contract; reload
  history/detail chỉ hiển thị đơn của actor.
- Dùng `node:test`, Vitest/Testing Library và lệnh lint/build hiện có; không
  thêm dependency nếu chưa có nhu cầu đã duyệt.

## 10. Ngoài phạm vi/không được tự suy diễn

- Payment/COD/fees/discount/refund và payment schema.
- Currency/rounding policy ngoài cách tính tổng từ giá hiện có; không thêm quy
  tắc nếu requirements chưa định nghĩa.
- Re-auth, token storage/expiry, account disable policy hoặc authorization
  pattern thuộc auth features.
- Admin status transition/cancellation và audit fields thuộc
  `feat-admin-order-management`.
