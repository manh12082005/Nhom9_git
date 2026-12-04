# Spec: 03 – Quản lý danh mục Admin

**Bao phủ:** FR-15  
**Phụ thuộc:** `00-foundation`; có thể làm song song với `02-catalog`

## Câu chuyện người dùng

Là Admin, tôi muốn tạo, sửa và ngừng sử dụng danh mục hoa để khách hàng duyệt catalog có tổ chức.

## Phạm vi lát cắt

Triển khai API liệt kê/tạo/cập nhật/ngừng sử dụng danh mục, màn hình và form React cho Admin, validation, tích hợp Axios và phân quyền Admin ở Backend. Danh mục công khai mà `02-catalog` sử dụng phải dùng cùng định danh và trạng thái hoạt động.

## Tiêu chí nghiệm thu

- **Với** thông tin danh mục hợp lệ, **khi** Admin tạo hoặc sửa danh mục, **thì** thông tin đã lưu hiển thị phù hợp trong khu Admin và danh sách danh mục công khai.
- **Với** tên danh mục thiếu hoặc bị trùng, **khi** gửi form, **thì** API từ chối và giao diện chỉ rõ vấn đề.
- **Với** sản phẩm đang tham chiếu danh mục, **khi** Admin ngừng/xóa danh mục, **thì** thao tác bảo toàn liên kết và yêu cầu chuyển sản phẩm hoặc xử lý theo chính sách đã thống nhất.
- **Với** Customer/Visitor gọi API ghi dữ liệu, **khi** Backend kiểm tra quyền, **thì** thao tác bị từ chối.

## Quyết định còn mở

Cần thống nhất xóa mềm hay cờ active, cách chuẩn hóa tên trùng và quản lý ảnh danh mục. Model Category hiện có name, description, image nhưng chưa có trường active.

