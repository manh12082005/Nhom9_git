# Spec: 07 – Vận hành Admin

**Bao phủ:** FR-16, FR-17, FR-18  
**Phụ thuộc:** `01-auth`, `06-order`

## Câu chuyện người dùng

- Là Admin, tôi muốn xem Dashboard và tình hình tồn kho để ưu tiên công việc cửa hàng.
- Là Admin, tôi muốn xem đơn mới và cập nhật trạng thái để khách theo dõi quá trình xử lý.
- Là Admin, tôi muốn tra cứu tài khoản khách và quản lý trạng thái hoạt động mà không để lộ thông tin xác thực.

## Phạm vi lát cắt

Triển khai API Admin và màn hình React cho Dashboard, danh sách/chi tiết đơn, cập nhật trạng thái, xem/điều chỉnh tồn kho và tra cứu/trạng thái tài khoản khách. Bảo vệ mọi endpoint bằng phân quyền Admin. Kết nối trạng thái đơn với trang theo dõi Customer và tình trạng tồn với catalog/giỏ hàng.

## Tiêu chí nghiệm thu

- **Với** Admin đã đăng nhập, **khi** mở Dashboard, **thì** thấy lối tắt và số liệu vận hành có nguồn, đúng dữ liệu; trạng thái đang tải/lỗi/rỗng rõ ràng.
- **Với** Admin điều chỉnh tồn kho, **khi** gửi số nguyên không âm hợp lệ, **thì** tồn mới được lưu và ghi nhận người thực hiện.
- **Với** đơn được tạo từ checkout, **khi** Admin tìm/lọc và mở chi tiết, **thì** thấy thông tin giao hàng và snapshot tại thời điểm đặt.
- **Với** Admin gửi chuyển trạng thái hợp lệ, **khi** lưu thành công, **thì** Customer thấy trạng thái mới; chuyển không hợp lệ bị từ chối.
- **Với** Admin tra cứu khách hàng, **khi** mở kết quả, **thì** chỉ thấy thông tin liên hệ/tài khoản được phép, không thấy password/hash/token.
- **Với** Customer hoặc Visitor chưa đăng nhập gọi API Admin, **khi** Backend kiểm tra quyền, **thì** truy cập bị từ chối.
- **Với** tài khoản bị vô hiệu hóa, **khi** Customer đăng nhập lần sau, **thì** chính sách tài khoản đã thống nhất được áp dụng mà không xóa đơn lịch sử.

## Quyết định còn mở

Cần thống nhất chỉ số Dashboard/ngưỡng tồn thấp, lịch sử kiểm kê, luồng chuyển trạng thái, chính sách hủy/hoàn tồn và khóa/vô hiệu hóa tài khoản. Model hiện chưa lưu lịch sử điều chỉnh tồn, lịch sử trạng thái đơn hoặc trạng thái tài khoản.

