# Spec: 01 – Xác thực

**Bao phủ:** FR-01, FR-02, FR-03  
**Phụ thuộc:** `00-foundation`

## Câu chuyện người dùng

- Là khách truy cập, tôi muốn tạo tài khoản Customer để giỏ hàng và đơn hàng gắn với đúng tài khoản.
- Là người dùng đã đăng ký, tôi muốn đăng nhập/đăng xuất để khu vực Customer và Admin được bảo vệ.
- Là Admin, tôi muốn hệ thống nhận đúng role để sử dụng chức năng vận hành mà không mở quyền đó cho Customer.

## Phạm vi lát cắt

Triển khai API đăng ký/đăng nhập/đăng xuất, xác minh user/phiên và middleware phân quyền cùng màn hình React, bảo vệ route, tích hợp Axios và phản hồi an toàn cho người dùng. Đăng ký công khai chỉ tạo role `CUSTOMER`. Tài khoản Admin được cấp theo quy trình phát triển/quản trị mà nhóm thống nhất.

## Tiêu chí nghiệm thu

- **Với** họ tên, email chưa tồn tại và mật khẩu hợp lệ, **khi** khách đăng ký, **thì** tài khoản Customer được tạo và không lưu/trả mật khẩu dạng rõ.
- **Với** email trùng hoặc dữ liệu không hợp lệ, **khi** gửi form đăng ký, **thì** giao diện báo lỗi tại trường phù hợp và không tạo tài khoản.
- **Với** thông tin đăng nhập hợp lệ, **khi** người dùng đăng nhập, **thì** phiên xác thực được cấp và giao diện điều hướng theo role.
- **Với** thông tin đăng nhập sai, **khi** gửi form, **thì** không cấp phiên và thông báo không tiết lộ email có tồn tại hay không.
- **Với** Customer gọi route/API của Admin, **khi** Backend kiểm tra quyền, **thì** truy cập bị từ chối.
- **Với** người dùng đã đăng nhập, **khi** đăng xuất hoàn tất, **thì** phiên đó không còn được chấp nhận cho thao tác cần đăng nhập.

## Quyết định còn mở

Cách lưu token (cookie/header), thời hạn access/refresh, CSRF, chính sách mật khẩu, khóa đăng nhập và khôi phục mật khẩu cần được thống nhất trong plan của slice này trước khi triển khai.

