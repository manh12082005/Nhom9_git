# Spec: 05 – Giỏ hàng

**Bao phủ:** FR-09, FR-10, FR-11  
**Phụ thuộc:** `01-auth`, `02-catalog`

## Câu chuyện người dùng

Là Customer đã đăng nhập, tôi muốn gom sản phẩm hoa, điều chỉnh số lượng và xem tổng tiền trước khi checkout.

## Phạm vi lát cắt

Triển khai API giỏ hàng và giao diện React, tích hợp xác thực, catalog và Axios. Backend tính giá từ dữ liệu sản phẩm hiện tại và xác minh quyền sở hữu/khả dụng. Cần thống nhất cách xử lý giỏ khách vãng lai khi họ đăng nhập.

## Tiêu chí nghiệm thu

- **Với** Customer đã đăng nhập chọn sản phẩm còn hàng, **khi** thêm vào giỏ, **thì** sản phẩm xuất hiện trong giỏ của đúng tài khoản với tên, giá và số lượng hiện tại.
- **Với** thao tác đổi số lượng hoặc xóa hợp lệ, **khi** lưu, **thì** thành tiền dòng và tổng giỏ được cập nhật.
- **Với** số lượng không dương, có phần thập phân hoặc vượt tồn, **khi** lưu, **thì** API từ chối và giao diện hướng dẫn sửa.
- **Với** tài khoản khác yêu cầu giỏ, **khi** kiểm tra quyền sở hữu, **thì** không tiết lộ dữ liệu giỏ.
- **Với** sản phẩm trở nên không khả dụng, **khi** mở giỏ, **thì** dòng sản phẩm được đánh dấu rõ và không thể âm thầm đưa vào checkout.

## Quyết định còn mở

Hỗ trợ giỏ ẩn danh, thời hạn lưu giỏ và có yêu cầu khách xác nhận lại khi giá đổi hay không cần được quyết định trong plan.

