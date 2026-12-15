# Đặc tả tính năng: Quản lý sản phẩm và trạng thái khả dụng

**Feature ID:** `feat-admin-product-management`  
**FR gốc:** FR-14  
**Trạng thái:** TARGET; code hiện có `Product.stock` nhưng chưa có trạng thái Available/Unavailable.

## 1. Tổng quan tính năng và bối cảnh nghiệp vụ
Admin quản lý danh mục hoa chào bán và tự quyết định hoa nào đang Available. Trạng thái diễn tả quyết định kinh doanh, không phải số lượng tồn kho.

## 2. Phạm vi
- Backend/API/model, giao diện Admin, tích hợp catalog và nghiệm thu CRUD sản phẩm.
- Admin xem cả hai trạng thái, chủ động đặt Available/Unavailable.
- Chỉ sản phẩm Available được xuất hiện ở catalog khách hàng.
- Admin sửa được sản phẩm thuộc danh mục Inactive; không tạo sản phẩm mới vào danh mục đó.

## 3. Ngoài phạm vi
- Theo dõi số lượng tồn kho, nhập/xuất kho.
- Quy tắc sản phẩm thuộc danh mục Inactive trên catalog tổng thể (NEEDS CLARIFICATION).
- Đặt hàng và giỏ hàng.

## 4. Tác nhân và tóm tắt phân quyền
| Tác nhân | Quyền |
|---|---|
| Admin | Tạo, xem, sửa, ngừng kinh doanh; cập nhật trạng thái khả dụng. |
| Visitor/Customer | Chỉ xem sản phẩm Available qua catalog. |

## 5. Câu chuyện người dùng và kiểm thử độc lập
- Là Admin, tôi muốn xem sản phẩm theo trạng thái để quản lý hàng đang chào bán. **SC-PROD-001 (TARGET):** danh sách Admin có thể phân biệt và lọc hai trạng thái.
- Là Admin, tôi muốn chuyển trạng thái thủ công. **SC-PROD-002 (TARGET):** lưu Available thì catalog công khai đưa sản phẩm vào; lưu Unavailable thì loại khỏi catalog.
- Là Admin, tôi muốn quản lý thông tin sản phẩm. **SC-PROD-003 (TARGET):** tạo/xem/sửa/ngừng kinh doanh tuân thủ trường dữ liệu nghiệp vụ.

## 6. Trường hợp biên
- Sản phẩm trong giỏ đổi sang Unavailable: giỏ giữ dòng và cảnh báo; checkout bị chặn tới khi khách xóa; quy tắc thuộc FR-10.
- Không được tạo sản phẩm mới với danh mục Inactive.
- Danh mục đã Inactive vẫn giữ liên kết của sản phẩm hiện hữu.

## 7. Quy tắc nghiệp vụ
- **BR-PROD-001 (TARGET):** Available/Unavailable do Admin đặt thủ công và không biểu thị lượng hàng.
- **BR-PROD-002 (TARGET):** catalog khách chỉ trả Available.
- **BR-PROD-003 (TARGET):** danh sách Admin bao gồm Available và Unavailable.
- **BR-PROD-004 (TARGET):** không tạo sản phẩm thuộc danh mục Inactive; vẫn cho Admin xem/sửa sản phẩm đang liên kết danh mục đó.

## 8. Yêu cầu chức năng
- **FR-PROD-001 (TARGET):** Admin tạo, đọc, cập nhật, ngừng kinh doanh sản phẩm với tên, mô tả, giá, ảnh, danh mục và trạng thái.
- **FR-PROD-002 (TARGET):** Admin xem và đổi trạng thái Available/Unavailable.
- **FR-PROD-003 (TARGET):** từ chối tạo mới nếu danh mục không Active.
- **FR-PROD-004 (TARGET):** sản phẩm Unavailable không được xuất hiện trong catalog công khai.
- **FR-PROD-005 (TARGET):** Admin có thể bật/tắt cờ `isFeatured` cho bó hoa thành phẩm; sản phẩm mới mặc định không nổi bật. Hoa lẻ không được đánh dấu Featured.

## 9. Yêu cầu phi chức năng
- **NFR-PROD-001 (TARGET):** thao tác quản trị yêu cầu quyền Admin; khách không thể sửa trạng thái qua giao diện hay API.
- **NFR-PROD-002 (TARGET):** lưu tiền theo quy ước tiền tệ thống nhất của dự án; chi tiết định dạng cần xác nhận trong thiết kế.

## 10. Thực thể chính
- **Product (AS-BUILT):** model hiện có name, description, price, image, stock, category và availability.
- **Product.isFeatured (TARGET):** Boolean do Admin quản lý, mặc định `false`, chỉ áp dụng với `READY_MADE_BOUQUET`; dữ liệu legacy không có cờ được xem là `false`.
- **Product availability (TARGET):** trạng thái Available/Unavailable do Admin đặt; không gắn với stock.
- **Category status (TARGET):** tham chiếu Active/Inactive từ FR-15.

## 11. Tiêu chí thành công
- **SC-PROD-004 (TARGET):** Admin xem được cả hai trạng thái và cập nhật thủ công.
- **SC-PROD-005 (TARGET):** khách không nhận được sản phẩm Unavailable ở catalog.
- **SC-PROD-006 (TARGET):** không tạo được sản phẩm mới ở danh mục Inactive.
- **SC-PROD-007 (TARGET):** Admin có thể lưu và xem trạng thái Featured của bó hoa thành phẩm; hoa lẻ không thể được đặt Featured.

## 12. Giả định
- **A-PROD-001 (TARGET):** thao tác “ngừng kinh doanh” giữ dữ liệu sản phẩm để tham chiếu đơn/giỏ hiện hữu; cách lưu cụ thể cần được chốt trong plan.

## 13. Phụ thuộc
- `feat-auth-access-control` để bảo vệ chức năng Admin.
- `feat-admin-category-management` cung cấp trạng thái danh mục.
- Tích hợp với `feat-catalog-browsing` và `feat-customer-cart` qua trạng thái khả dụng.

## 14. Câu hỏi mở
- **Q-PROD-001:** dữ liệu `stock` hiện có được migrate/xử lý thế nào khi chuyển sang trạng thái kinh doanh, không quản lý inventory?
- **Q-PROD-002:** “ngừng kinh doanh” là Unavailable hay một trạng thái riêng?
- **Q-PROD-003:** định dạng ảnh và quy tắc giá/đơn vị tiền cụ thể là gì?
