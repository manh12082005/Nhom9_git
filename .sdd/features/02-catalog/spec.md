# Spec: 02 – Catalog công khai

**Bao phủ:** FR-04, FR-05, FR-06, FR-07, FR-08  
**Phụ thuộc:** `00-foundation`; có thể làm song song với `03-admin-category`

## Câu chuyện người dùng

Là Visitor hoặc Customer, tôi muốn duyệt, tìm kiếm, lọc và xem chi tiết sản phẩm hoa để chọn được mẫu phù hợp trước khi đăng nhập mua hàng.

## Phạm vi lát cắt

Xây dựng API catalog/list/detail và các trang React công khai có kết nối Axios. Hỗ trợ tìm theo tên, lọc danh mục, sắp xếp giá tăng/giảm, trạng thái tải/rỗng/lỗi và hiển thị hết hàng. Dữ liệu sản phẩm do các lát cắt Admin quản lý; slice này không tạo hoặc sửa sản phẩm.

## Tiêu chí nghiệm thu

- **Với** sản phẩm đang kinh doanh, **khi** khách mở catalog, **thì** mỗi mục hiển thị tên, ảnh và giá hiện tại.
- **Với** một phần tên sản phẩm, **khi** khách tìm kiếm, **thì** kết quả khớp tên không phân biệt hoa/thường.
- **Với** danh mục và thứ tự giá được chọn, **khi** áp dụng đồng thời, **thì** kết quả thuộc danh mục đó và đúng thứ tự giá.
- **Với** một sản phẩm, **khi** mở trang chi tiết, **thì** trang hiển thị tên, ảnh, mô tả, giá, danh mục và trạng thái tồn.
- **Với** từ khóa không khớp hoặc sản phẩm không khả dụng, **khi** trang tải, **thì** khách thấy trạng thái rỗng/không tìm thấy dễ hiểu và đường quay về catalog.
- **Với** màn hình hẹp hoặc thao tác bàn phím, **khi** dùng bộ điều khiển catalog, **thì** các điều khiển vẫn truy cập được và không phụ thuộc hover.

## Quyết định còn mở

Phân trang, gallery nhiều ảnh, định dạng tiền tệ và việc tìm trong mô tả hay chỉ tên cần được thống nhất trong plan.

