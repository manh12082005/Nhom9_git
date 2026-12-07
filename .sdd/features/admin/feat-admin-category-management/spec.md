# Đặc tả tính năng: Quản lý danh mục

**Feature ID:** `feat-admin-category-management`  
**FR gốc:** FR-15  
**Trạng thái:** TARGET; chính sách catalog cho category Inactive đã chọn phương án A.

## 1. Tổng quan tính năng và bối cảnh nghiệp vụ
Admin quản lý nhóm hoa và có thể ngừng sử dụng danh mục mà không làm đứt liên kết của sản phẩm cũ.

## 2. Phạm vi
- Admin tạo, xem, sửa, chuyển trạng thái danh mục.
- Inactive là soft-disable; giữ nguyên liên kết `category_id`.
- Admin vẫn xem/sửa sản phẩm đang thuộc danh mục Inactive, nhưng không tạo sản phẩm mới vào đó.
- Bộ lọc công khai chỉ liệt kê danh mục Active.
- Sản phẩm Available thuộc danh mục Inactive vẫn hiện trong catalog tổng/tìm kiếm.

## 3. Ngoài phạm vi
- Xóa vật lý danh mục hoặc chuyển hàng loạt sản phẩm.

## 4. Tác nhân và tóm tắt phân quyền
| Tác nhân | Quyền |
|---|---|
| Admin | Quản lý danh mục và trạng thái. |
| Visitor/Customer | Chỉ dùng danh mục Active trong bộ lọc catalog. |

## 5. Câu chuyện người dùng và kiểm thử độc lập
- **SC-CAT-001 (TARGET):** Admin tạo/sửa và xem danh sách danh mục.
- **SC-CAT-002 (TARGET):** chuyển sang Inactive giữ liên kết của sản phẩm tham chiếu.
- **SC-CAT-003 (TARGET):** bộ lọc công khai không liệt kê danh mục Inactive.

## 6. Trường hợp biên
- Sản phẩm hiện hữu giữ `category_id` khi danh mục đổi trạng thái.
- Từ chối tạo sản phẩm mới vào danh mục Inactive.
- Danh mục Inactive được kích hoạt lại thì trở về lựa chọn lọc.

## 7. Quy tắc nghiệp vụ
- **BR-CAT-001 (TARGET):** chỉ Active/Inactive; Inactive không phải xóa vật lý.
- **BR-CAT-002 (TARGET):** chuyển Inactive không xóa hoặc đổi liên kết sản phẩm.
- **BR-CAT-003 (TARGET):** không tạo sản phẩm mới vào danh mục Inactive.
- **BR-CAT-004 (TARGET):** bộ lọc khách chỉ hiển thị danh mục Active.
- **BR-CAT-005 (RESOLVED):** Product Available thuộc danh mục Inactive vẫn hiện trong catalog tổng/tìm kiếm; category Inactive chỉ bị bỏ khỏi bộ lọc.

## 8. Yêu cầu chức năng
- **FR-CAT-001 (TARGET):** Admin tạo, xem, sửa và chuyển trạng thái danh mục.
- **FR-CAT-002 (TARGET):** chuyển Inactive vẫn giữ khóa liên kết sản phẩm.
- **FR-CAT-003 (TARGET):** trả danh sách Active cho bộ lọc công khai.

## 9. Yêu cầu phi chức năng
- **NFR-CAT-001 (TARGET):** chỉ Admin được thay đổi danh mục.
- **NFR-CAT-002 (TARGET):** thay đổi trạng thái phải nhất quán giữa quản trị sản phẩm và catalog.

## 10. Thực thể chính
- **Category (AS-BUILT):** model hiện tại chưa có trạng thái Active/Inactive.
- **Product.category (AS-BUILT):** liên kết danh mục hiện có; phải được bảo toàn khi danh mục Inactive.
- **Category status (TARGET):** Active hoặc Inactive.

## 11. Tiêu chí thành công
- **SC-CAT-004 (TARGET):** Admin chuyển trạng thái mà không mất liên kết sản phẩm.
- **SC-CAT-005 (TARGET):** danh mục Inactive không được đề xuất cho sản phẩm mới.

## 12. Giả định
- **A-CAT-001 (TARGET):** kích hoạt lại danh mục khôi phục khả năng dùng trong bộ lọc và tạo sản phẩm.

## 13. Phụ thuộc
- `feat-auth-access-control` cho quyền Admin.
- `feat-admin-product-management` tiêu thụ trạng thái danh mục.
- `feat-catalog-search-filter-sort` tiêu thụ danh sách danh mục Active.

## 14. Câu hỏi mở
- **Q-CAT-001 (RESOLVED — A):** Product Available thuộc danh mục Inactive vẫn hiện trong catalog tổng/tìm kiếm; category không xuất hiện trong bộ lọc.
