# Đặc tả tính năng: Dashboard quản trị

**Feature ID:** `feat-admin-dashboard`  
**FR gốc:** FR-18  
**Trạng thái:** TARGET; định nghĩa doanh thu còn NEEDS CLARIFICATION.

## 1. Tổng quan tính năng và bối cảnh nghiệp vụ
Dashboard giúp Admin nắm nhanh số liệu sản phẩm, đơn hàng và tài khoản Customer.

## 2. Phạm vi
- Lối tắt tới các chức năng quản trị.
- Đếm Available/Unavailable; đơn theo từng trạng thái; Customer hoạt động/vô hiệu hóa.
- Doanh thu chỉ được đưa vào sau khi quy tắc tính được chốt.

## 3. Ngoài phạm vi
- Báo cáo tài chính, dự báo doanh số, phân tích nâng cao.
- Tự suy diễn doanh thu trước khi xác nhận định nghĩa.

## 4. Tác nhân và tóm tắt phân quyền
| Tác nhân | Quyền |
|---|---|
| Admin | Xem dashboard và đi tới các công cụ quản trị. |
| Customer/Visitor | Không truy cập dashboard. |

## 5. Câu chuyện người dùng và kiểm thử độc lập
- **SC-DASH-001 (TARGET):** Admin thấy số sản phẩm theo hai trạng thái khả dụng.
- **SC-DASH-002 (TARGET):** Admin thấy số đơn ở từng trạng thái.
- **SC-DASH-003 (TARGET):** Admin thấy số tài khoản Customer hoạt động/vô hiệu hóa.
- **SC-DASH-004 (TARGET):** các lối tắt mở đúng chức năng quản trị.

## 6. Trường hợp biên
- Không có bản ghi ở một trạng thái thì hiển thị số 0.
- Trạng thái tài khoản chưa được định nghĩa; chỉ tổng hợp sau khi chốt FR-16.
- Doanh thu không được tính cho tới khi kỳ, ngày, phí và giảm giá được thống nhất.

## 7. Quy tắc nghiệp vụ
- **BR-DASH-001 (TARGET):** đếm Available và Unavailable riêng biệt.
- **BR-DASH-002 (TARGET):** đếm đơn theo PENDING, CONFIRMED, SHIPPING, COMPLETED, CANCELLED.
- **BR-DASH-003 (TARGET):** đếm Customer hoạt động/vô hiệu hóa theo trạng thái FR-16.
- **BR-DASH-004 (NEEDS CLARIFICATION):** doanh thu, phí vận chuyển/giảm giá, ngày ghi nhận và múi giờ.

## 8. Yêu cầu chức năng
- **FR-DASH-001 (TARGET):** hiển thị tổng sản phẩm theo trạng thái khả dụng.
- **FR-DASH-002 (TARGET):** hiển thị tổng đơn theo từng trạng thái.
- **FR-DASH-003 (TARGET):** hiển thị tổng Customer theo trạng thái hoạt động.
- **FR-DASH-004 (TARGET):** cung cấp lối tắt quản trị.
- **FR-DASH-005 (NEEDS CLARIFICATION):** doanh thu nếu nhóm quyết định đưa vào dashboard.

## 9. Yêu cầu phi chức năng
- **NFR-DASH-001 (TARGET):** dashboard chỉ dành cho Admin.
- **NFR-DASH-002 (TARGET):** số liệu phản ánh dữ liệu nghiệp vụ hiện hành; ngưỡng độ mới cần xác định ở plan.

## 10. Thực thể chính
- **Product availability (TARGET):** nguồn đếm theo trạng thái.
- **Order (AS-BUILT):** model có trạng thái; phải hỗ trợ đủ năm trạng thái đã chốt.
- **Customer status (NEEDS CLARIFICATION):** model User hiện chưa có trạng thái hoạt động.

## 11. Tiêu chí thành công
- **SC-DASH-005 (TARGET):** các số đếm khớp với bản ghi theo từng trạng thái.
- **SC-DASH-006 (TARGET):** khách không thể xem dashboard.

## 12. Giả định
- **A-DASH-001 (TARGET):** dashboard hiển thị số tổng quan, không thay thế báo cáo chi tiết.

## 13. Phụ thuộc
- `feat-auth-access-control` cho quyền Admin.
- `feat-admin-product-management`, `feat-admin-customer-management`, `feat-admin-order-management` cung cấp nguồn số liệu.

## 14. Câu hỏi mở
- **Q-DASH-001:** doanh thu tính từ COMPLETED theo thành tiền nào, có gồm ship/giảm giá không?
- **Q-DASH-002:** tính theo ngày hoàn thành hay ngày đặt; dùng múi giờ nào?
