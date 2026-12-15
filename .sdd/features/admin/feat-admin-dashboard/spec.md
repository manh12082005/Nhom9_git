# Đặc tả tính năng: Dashboard quản trị

**Feature ID:** `feat-admin-dashboard`  
**FR gốc:** FR-18  
**Trạng thái:** Thống kê vận hành và doanh thu đơn đã giao ACCEPTED theo quyết định ngày 2026-12-15.

## 1. Tổng quan tính năng và bối cảnh nghiệp vụ
Dashboard giúp Admin nắm nhanh số liệu sản phẩm, đơn hàng và tài khoản Customer.

## 2. Phạm vi
- Lối tắt tới các chức năng quản trị.
- Đếm Available/Unavailable; đơn theo từng trạng thái; Customer hoạt động/vô hiệu hóa.
- Doanh thu lũy kế gồm Order `COMPLETED` (đã giao) theo snapshot `totalAmount` và CustomFlowerRequest `COMPLETED` theo snapshot item `unitPrice × quantity`.

## 3. Ngoài phạm vi
- Báo cáo tài chính, dự báo doanh số, phân tích nâng cao.
- Tính lại giá từ catalog hoặc cộng đơn chưa giao; suy diễn phí, hoàn tiền hoặc doanh thu theo kỳ.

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
- Customer status đã xác định là `ACTIVE`/`INACTIVE`; số 0 hiển thị khi một trạng thái không có bản ghi.
- Không có đơn `COMPLETED` thì doanh thu bằng 0; lỗi riêng metric doanh thu hiển thị trạng thái không tải được, không làm ẩn metric vận hành khác.

## 7. Quy tắc nghiệp vụ
- **BR-DASH-001 (TARGET):** đếm Available và Unavailable riêng biệt.
- **BR-DASH-002 (TARGET):** đếm đơn theo PENDING, CONFIRMED, SHIPPING, COMPLETED, CANCELLED.
- **BR-DASH-003 (TARGET):** đếm Customer hoạt động/vô hiệu hóa theo trạng thái FR-16.
- **BR-DASH-004 (ACCEPTED):** cộng `Order.totalAmount` snapshot chỉ cho Order `COMPLETED`; các status `PENDING`, `CONFIRMED`, `SHIPPING`, `CANCELLED` không được tính.
- **BR-DASH-005 (ACCEPTED):** cộng giá trị tạm tính CustomFlowerRequest `COMPLETED` từ snapshot items (`unitPrice × quantity`); không cộng `PENDING`, `CONFIRMED`, `PREPARING`, `REJECTED`; không tính lại từ Product catalog.
- **BR-DASH-008 (ACCEPTED):** tổng doanh thu là lũy kế của hai nguồn trên; phần yêu cầu hoa vẫn là tạm tính, không trừ phí/hoàn tiền chưa có dữ liệu và không phân kỳ thời gian.

## 8. Yêu cầu chức năng
- **FR-DASH-001 (TARGET):** hiển thị tổng sản phẩm theo trạng thái khả dụng.
- **FR-DASH-002 (TARGET):** hiển thị tổng đơn theo từng trạng thái.
- **FR-DASH-003 (TARGET):** hiển thị tổng Customer theo trạng thái hoạt động.
- **FR-DASH-004 (TARGET):** cung cấp lối tắt quản trị.
- **FR-DASH-005 (ACCEPTED):** hiển thị tổng lũy kế Order `COMPLETED` cộng CustomFlowerRequest `COMPLETED`; nêu rõ phần yêu cầu hoa dùng tổng tạm tính snapshot.

## 9. Yêu cầu phi chức năng
- **NFR-DASH-001 (TARGET):** dashboard chỉ dành cho Admin.
- **NFR-DASH-002 (TARGET):** số liệu phản ánh dữ liệu nghiệp vụ hiện hành; ngưỡng độ mới cần xác định ở plan.

## 10. Thực thể chính
- **Product availability (TARGET):** nguồn đếm theo trạng thái.
- **Order (AS-BUILT):** model có trạng thái; phải hỗ trợ đủ năm trạng thái đã chốt.
- **Customer status (AS-BUILT):** User có `ACTIVE`/`INACTIVE`; Dashboard đếm hai trạng thái này.

## 11. Tiêu chí thành công
- **SC-DASH-005 (TARGET):** các số đếm khớp với bản ghi theo từng trạng thái.
- **SC-DASH-006 (TARGET):** khách không thể xem dashboard.
- **SC-DASH-007 (ACCEPTED):** tổng doanh thu bằng Order `COMPLETED` `totalAmount` snapshots cộng các item totals của CustomFlowerRequest `COMPLETED`; status khác không làm tăng tổng.

## 12. Giả định
- **A-DASH-001 (TARGET):** dashboard hiển thị số tổng quan, không thay thế báo cáo chi tiết.

## 13. Phụ thuộc
- `feat-auth-access-control` cho quyền Admin.
- `feat-admin-product-management`, `feat-admin-customer-management`, `feat-admin-order-management` cung cấp nguồn số liệu.

## 14. Câu hỏi mở
- **Q-DASH-001 [RESOLVED — ACCEPTED, 2026-12-15]:** cộng Order `COMPLETED` `totalAmount` và CustomFlowerRequest `COMPLETED` item snapshots `unitPrice × quantity`.
- **Q-DASH-002 [RESOLVED — ACCEPTED, 2026-12-15]:** hiển thị tổng lũy kế, không phân kỳ thời gian; không suy diễn phí/hoàn tiền.
