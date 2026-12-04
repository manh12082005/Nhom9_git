# Spec: 06 – Checkout và đơn hàng khách

**Bao phủ:** FR-12, FR-13  
**Phụ thuộc:** `05-cart`

## Câu chuyện người dùng

- Là Customer, tôi muốn nhập thông tin giao hàng và xác nhận giỏ để cửa hàng xử lý đơn.
- Là Customer, tôi muốn xem lịch sử và trạng thái đơn mới nhất để biết cửa hàng đã xác nhận hay giao hàng chưa.

## Phạm vi lát cắt

Triển khai API checkout/tạo đơn và API lịch sử/chi tiết đơn theo quyền sở hữu Customer, cùng form/trang React tích hợp Axios. Lưu snapshot đơn và trạng thái ban đầu `PENDING`. Admin cập nhật trạng thái trong `07-admin-order-user`.

## Tiêu chí nghiệm thu

- **Với** giỏ có sản phẩm khả dụng và thông tin giao hàng hợp lệ, **khi** Customer xác nhận, **thì** tạo đúng một đơn gồm snapshot item, tổng tiền, thông tin giao và trạng thái `PENDING`.
- **Với** giá/tồn/trạng thái sản phẩm đã thay đổi, **khi** checkout xác thực, **thì** không tạo đơn theo dữ liệu cũ và yêu cầu Customer xem lại thay đổi.
- **Với** thiếu thông tin giao hàng hoặc giỏ rỗng/có sản phẩm không khả dụng, **khi** gửi checkout, **thì** không tạo đơn và báo cách xử lý.
- **Với** một đơn đã tồn tại, **khi** chủ đơn mở lịch sử/chi tiết, **thì** đơn và trạng thái mới nhất được hiển thị.
- **Với** Customer khác yêu cầu đơn đó, **khi** kiểm tra quyền sở hữu, **thì** không tiết lộ chi tiết đơn.
- **Với** Admin cập nhật trạng thái đơn, **khi** Customer tải lại trang theo dõi, **thì** trạng thái mới nhất được hiển thị.

## Quyết định còn mở

Phương thức thanh toán, các trường người nhận, phí giao hàng, thời điểm giữ/trừ tồn, chính sách hủy và cách chống gửi lặp cần được ghi rõ trong plan. Order model hiện có một trường `shippingAddress`.

