# Spec: 04 – Quản lý sản phẩm Admin

**Bao phủ:** FR-14  
**Phụ thuộc:** `03-admin-category`

## Câu chuyện người dùng

Là Admin, tôi muốn duy trì thông tin sản phẩm hoa để catalog công khai phản ánh đúng sản phẩm cửa hàng đang bán.

## Phạm vi lát cắt

Triển khai API liệt kê/tạo/cập nhật/ngừng kinh doanh sản phẩm và màn hình/form React cho Admin, gồm ảnh/URL, giá, danh mục và tồn kho ban đầu. Sử dụng danh mục từ `03-admin-category`; cung cấp sản phẩm đang hoạt động cho `02-catalog`. Điều chỉnh tồn kho thường xuyên thuộc `07-admin-order-user`.

## Tiêu chí nghiệm thu

- **Với** dữ liệu sản phẩm hợp lệ và danh mục đang hoạt động, **khi** Admin lưu, **thì** sản phẩm xuất hiện trong màn Admin/catalog phù hợp với trạng thái kinh doanh.
- **Với** tên/danh mục thiếu, giá/tồn âm hoặc danh mục không hợp lệ, **khi** lưu, **thì** API từ chối và giao diện báo lỗi hữu ích.
- **Với** sản phẩm đã được đơn cũ tham chiếu, **khi** ngừng kinh doanh sản phẩm, **thì** snapshot đơn vẫn nguyên vẹn và sản phẩm không được đưa vào đơn mới.
- **Với** người không phải Admin gọi API ghi dữ liệu, **khi** Backend kiểm tra quyền, **thì** thao tác bị từ chối.
- **Với** sản phẩm đã khai báo tồn kho ban đầu, **khi** cần điều chỉnh tồn trong vận hành, **thì** thao tác được xử lý trong slice inventory, không tạo luồng cạnh tranh ở form sản phẩm.

## Quyết định còn mở

Cần thống nhất nhập URL ảnh hay upload, số lượng/loại/kích thước ảnh cho phép và cách biểu diễn active/retired. Product model hiện chỉ có một chuỗi `image`.

