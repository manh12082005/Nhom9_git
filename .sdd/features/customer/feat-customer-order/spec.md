# Đặc tả tính năng: Checkout và đơn hàng Customer

**Feature ID:** `feat-customer-order`  
**FR gốc:** FR-12, FR-13  
**Trạng thái:** Checkout/history/detail đã được triển khai; bổ sung ghi chú tùy chọn cho cửa hàng trong checkout.

## Clarifications

### Session 2026-12-07

- Q-ORD-001 → Không tích hợp thanh toán/COD trong feature này; checkout chỉ tạo
  Order `PENDING`.
- Q-ORD-002 → Thông tin giao hàng có ba phần: người nhận, số điện thoại và địa
  chỉ giao hàng; cho phép cập nhật Order schema/API để lưu riêng. Phí giao hàng
  và discount tiếp tục ngoài phạm vi.
- Q-CART-003 → Nếu giá hiện tại khác giá Customer đã xem trong cart, checkout
  bị chặn; Customer phải xem lại giá rồi gửi lại. Contract cart phải cung cấp
  dữ liệu cần để Backend phát hiện giá đã đổi, không dùng giá client để tính
  tiền.
- Q-ORD-003 → Dùng `Idempotency-Key` theo Customer, lưu trên Order với unique
  constraint để retry không tạo đơn trùng; cập nhật schema/index được duyệt.
- Q-ORD-004 → Dùng MongoDB transaction và yêu cầu môi trường MongoDB chạy
  replica set. Xóa các sản phẩm khỏi Cart cùng transaction khi Order tạo thành công.
- Customer order history không phân trang trong phạm vi hiện tại; trả danh sách
  mới nhất trước. Checkout/detail trả Order object; history dùng `{ orders }`.
- Auth/session/access-control và Cart API vẫn do các feature tương ứng sở hữu;
  feature order chờ các dependency này, không mở rộng sang triển khai chúng.

## 1. Tổng quan tính năng và bối cảnh nghiệp vụ

Customer gửi thông tin giao hàng để đặt các hoa trong giỏ, sau đó xem danh sách và chi tiết đơn của mình. Checkout lấy giá hiện hành và xác minh lại trạng thái khả dụng tại thời điểm bấm đặt; khi đơn đã tạo, thay đổi availability không sửa snapshot đơn.

## 2. Phạm vi

- Backend/API: kiểm tra cart/customer/address/giá/availability, tạo đơn và cung cấp history/detail theo ownership.
- Frontend: form địa chỉ giao hàng, review cart, phản hồi thành công/lỗi, danh sách/chi tiết/trạng thái đơn.
- Tích hợp: cart, auth, Product availability, Order Admin status lifecycle.
- Dữ liệu: lưu snapshot name/price/quantity, amount, address, status theo model hiện có; metadata bổ sung chỉ theo plan.
- Nghiệm thu: không tạo đơn từ stale/unavailable cart; Customer chỉ đọc đơn mình.

## 3. Ngoài phạm vi

- Thanh toán trực tuyến/COD/hoàn tiền/phí ship/giảm giá chưa xác nhận.
- Admin status/cancellation workflow và Customer actions hủy PENDING/xác nhận nhận hàng SHIPPING: `feat-admin-order-management` sở hữu FR-17.
- Email/SMS/push, cam kết thời gian giao.

## 4. Tác nhân và tóm tắt phân quyền

| Tác nhân | Quyền |
|---|---|
| Customer | Checkout và xem đơn thuộc tài khoản mình. |
| Visitor | Không checkout theo yêu cầu cart cần đăng nhập. |
| Admin | Xử lý trạng thái ở feature Admin; không sở hữu history Customer. |

## 5. Câu chuyện người dùng và kiểm thử độc lập

### Story ORD-1 — Đặt giỏ hàng

Với tư cách Customer, tôi muốn xác nhận giỏ cùng thông tin giao hàng để cửa hàng nhận đơn hoa.

**Kiểm thử độc lập:** tạo cart có product `Available`, gửi địa chỉ hợp lệ theo contract plan, kiểm tra một Order snapshot được tạo; lặp với `Unavailable`.

**Kịch bản chấp nhận:**

- **Given** cart không rỗng, mọi hoa `Available` và thông tin giao hàng hợp lệ, **When** Customer bấm đặt, **Then** tạo một đơn `PENDING` với snapshot và tổng tiền theo contract.
- **Given** giá thay đổi hoặc có hoa `Unavailable`, **When** Backend xác minh tại thời điểm bấm đặt, **Then** không tạo đơn và yêu cầu Customer xử lý lại cart.
- **Given** đơn đã tạo, hoa trong đơn đổi thành `Unavailable`, **When** Customer xem history, **Then** snapshot/đơn không bị thay đổi bởi catalog.

### Story ORD-2 — Xem lịch sử/chi tiết

Với tư cách Customer, tôi muốn xem đơn đã đặt để kiểm tra sản phẩm và trạng thái xử lý.

**Kiểm thử độc lập:** tạo đơn cho Customer A/B; A xem đơn mình và thử ID của B.

**Kịch bản chấp nhận:**

- **Given** Customer có đơn, **When** mở history/detail của mình, **Then** thấy snapshot và trạng thái mới nhất.
- **Given** Customer đã gửi yêu cầu hoa theo yêu cầu, **When** mở mục Theo dõi đơn hàng, **Then** yêu cầu đó xuất hiện cùng các đơn mua thông thường, có trạng thái, tạm tính và liên kết đến chi tiết yêu cầu.
- **Given** history có nhiều loại mục, **When** Customer dùng bộ lọc, **Then** có thể xem tất cả, chỉ đơn mua hoặc chỉ yêu cầu hoa; trang tóm tắt số mục đang xử lý, hoàn thành và đã đóng.
- **Given** Customer khác yêu cầu đơn đó, **When** Backend kiểm tra ownership, **Then** dữ liệu đơn không bị tiết lộ.

## 6. Trường hợp biên

- Cart rỗng, address thiếu/không hợp lệ, Product không tồn tại/Unavailable: không tạo Order.
- Giá/availability thay đổi giữa cart read và commit: Backend kiểm tra lại; atomicity/transaction design cần plan.
- Request retry/time-out: không tạo đơn trùng theo NFR-03; idempotency contract chưa được định nghĩa.
- Customer yêu cầu ID không tồn tại hoặc thuộc người khác: không lộ đơn.
- Order status đổi sau khi tải history: lần truy vấn mới hiển thị trạng thái hiện tại; snapshot không đổi.

## 7. Quy tắc nghiệp vụ

- **BR-ORD-001 [TARGET]**: Checkout xác minh giá và availability server-side ngay lúc đặt. Nguồn: FR-12.
- **BR-ORD-002 [TARGET]**: Không tạo đơn nếu bất kỳ cart line nào `Unavailable`; áp dụng FR-10/12.
- **BR-ORD-003 [TARGET]**: Availability đổi sau tạo đơn không ảnh hưởng đơn đã tạo.
- **BR-ORD-004 [TARGET]**: Customer chỉ đọc đơn của chính mình. Nguồn: FR-13/NFR-04.
- **BR-ORD-005 [ACCEPTED / EXISTING BEHAVIOR]**: Order lưu snapshot tên/giá/số lượng tại checkout; thay đổi catalog không sửa snapshot. Không populate catalog để ghi đè lịch sử đơn.

## 8. Yêu cầu chức năng

- **FR-ORD-001 [TARGET | FR-12]**: Customer gửi checkout với thông tin người nhận/địa chỉ giao hàng.
- **FR-ORD-002 [TARGET | FR-12]**: Backend revalidate giá và `Available` tại lúc đặt; không tạo đơn nếu cart rỗng hoặc có dòng invalid/unavailable.
- **FR-ORD-003 [TARGET | FR-12]**: Đơn tạo thành công có trạng thái ban đầu `PENDING` và snapshot item.
- **FR-ORD-004 [TARGET | FR-13]**: Customer xem danh sách đơn thuộc tài khoản mình.
- **FR-ORD-005 [TARGET | FR-13]**: Customer xem chi tiết/snapshot/trạng thái mới nhất của đơn mình.
- **FR-ORD-006 [TARGET | NFR-03]**: Retry checkout không tạo đơn trùng; cách idempotency được chốt trong plan.
- **FR-ORD-007 [TARGET | FR-12]**: Customer có thể gửi ghi chú tùy chọn tối đa 500 ký tự; ghi chú được lưu trong Order và hiển thị ở chi tiết Customer/Admin. Ghi chú rỗng được chuẩn hóa thành chuỗi rỗng.

## 9. Yêu cầu phi chức năng

- **NFR-ORD-001 [TARGET]**: Backend kiểm tra ownership và dữ liệu/availability; không tin giá/tổng do client cung cấp. Nguồn: NFR-01/03/04.
- **NFR-ORD-002 [ACCEPTED / EXISTING BEHAVIOR]**: Giữ nguyên snapshot name/price/quantity/total khi catalog đổi; order history/detail đọc từ Order snapshot. Nguồn: NFR-03.
- **NFR-ORD-003 [TARGET]**: Các lỗi cart/address/order có thể hướng dẫn xử lý mà không lộ dữ liệu nội bộ. Nguồn: NFR-07.

## 10. Thực thể chính

- **Cart [AS-BUILT]:** user và item product/quantity.
- **Order [AS-BUILT / ACCEPTED]:** model lưu user, snapshot item name/image/price/quantity, total amount, shippingAddress, customerNote tùy chọn và status enum. Product edits trong tương lai không ghi ngược vào Order cũ.
- **Address contract [RESOLVED]:** lưu riêng người nhận, số điện thoại và địa
  chỉ giao hàng; schema hiện có cần cập nhật theo plan đã duyệt.
- **Payment [OUT OF SCOPE]:** không tích hợp thanh toán hoặc COD trong feature
  này; phí giao hàng/discount không thuộc phạm vi hiện tại.

## 11. Tiêu chí thành công

- **SC-ORD-001 [TARGET]**: Checkout hợp lệ tạo đúng một `PENDING` order với snapshot.
- **SC-ORD-002 [TARGET]**: Cart có hoa `Unavailable`, giá invalid hoặc address sai không tạo đơn.
- **SC-ORD-003 [TARGET]**: Catalog state đổi sau tạo không sửa Order snapshot.
- **SC-ORD-004 [TARGET]**: Customer không thể đọc đơn của Customer khác.
- **SC-ORD-005 [TARGET]**: Ghi chú hợp lệ được lưu cùng Order và hiển thị trong chi tiết đơn; ghi chú vượt 500 ký tự bị từ chối ở frontend/backend.

## 12. Giả định

- **[AS-BUILT]** Cart/Order Mongoose models tồn tại.
- **[TARGET]** Cart yêu cầu đăng nhập và checkout dùng cart server-side theo data model; cụ thể API cần plan xác nhận.
- **[RESOLVED]** Payment/COD ngoài phạm vi; address gồm người nhận, số điện
  thoại, địa chỉ giao hàng; idempotency dùng key lưu trên Order; transaction
  yêu cầu MongoDB replica set; sản phẩm trong cart được xóa cùng transaction
  sau khi checkout thành công.
- **[DEPENDENCY]** Contract server-verifiable để phát hiện giá trong cart đã
  thay đổi do `feat-customer-cart` sở hữu.

## 13. Phụ thuộc

- `feat-customer-cart` cung cấp cart contract và availability error state.
- `feat-auth-session`/`feat-auth-access-control` cung cấp Customer identity và ownership.
- `feat-admin-order-management` tiêu thụ Order/status contract để xử lý sau checkout.

## 14. Câu hỏi mở

- **Q-ORD-005 [DEPENDENCY]** `feat-customer-cart` phải cung cấp contract để
  checkout phát hiện giá khác với giá Customer đã xem; Order không được tạo
  trước khi Customer xem lại giá thay đổi.
