# Đặc tả tính năng: Quản lý tài khoản khách hàng

**Feature ID:** `feat-admin-customer-management`  
**FR gốc:** FR-16  
**Trạng thái:** NEEDS CLARIFICATION về chính sách khóa/mở tài khoản; model User chưa có trạng thái hoạt động.

## 1. Tổng quan tính năng và bối cảnh nghiệp vụ
Admin cần tra cứu thông tin cơ bản và quản lý trạng thái tài khoản Customer để vận hành cửa hàng, đồng thời không được xem thông tin xác thực.

## 2. Phạm vi
- Admin tra cứu Customer và thay đổi trạng thái theo chính sách được nhóm chốt.
- Bảo vệ dữ liệu xác thực và giới hạn quyền truy cập.

## 3. Ngoài phạm vi
- Xem mật khẩu, hash mật khẩu, JWT hay thông tin xác thực.
- Xóa tài khoản vật lý (chưa được yêu cầu).
- Quy tắc khóa tài khoản và ảnh hưởng đến phiên đăng nhập/đơn hàng (cần xác nhận).

## 4. Tác nhân và tóm tắt phân quyền
| Tác nhân | Quyền |
|---|---|
| Admin | Tra cứu thông tin cơ bản và quản lý trạng thái theo chính sách. |
| Customer | Không truy cập công cụ quản trị khách hàng. |

## 5. Câu chuyện người dùng và kiểm thử độc lập
- **SC-USER-001 (TARGET):** Admin tìm và xem thông tin cơ bản của Customer.
- **SC-USER-002 (NEEDS CLARIFICATION):** Admin thay đổi trạng thái theo chính sách được duyệt.
- **SC-USER-003 (TARGET):** dữ liệu xác thực không xuất hiện trong phản hồi hay giao diện quản trị.

## 6. Trường hợp biên
- Tài khoản Admin không được xử lý như Customer.
- Tài khoản bị vô hiệu hóa đang có phiên đăng nhập: xử lý phiên chưa được chốt.
- Tài khoản đã có đơn hàng: không xóa lịch sử đơn do đổi trạng thái.

## 7. Quy tắc nghiệp vụ
- **BR-USER-001 (TARGET):** chỉ Admin được quản lý tài khoản Customer.
- **BR-USER-002 (TARGET):** không hiển thị thông tin xác thực.
- **BR-USER-003 (NEEDS CLARIFICATION):** tiêu chí, lý do, khả năng mở lại và tác động của vô hiệu hóa.

## 8. Yêu cầu chức năng
- **FR-USER-001 (TARGET):** Admin tra cứu thông tin cơ bản Customer.
- **FR-USER-002 (NEEDS CLARIFICATION):** Admin quản lý trạng thái theo chính sách nhóm xác nhận.
- **FR-USER-003 (TARGET):** loại trừ trường xác thực khỏi dữ liệu quản trị.

## 9. Yêu cầu phi chức năng
- **NFR-USER-001 (TARGET):** giới hạn truy cập theo vai trò Admin.
- **NFR-USER-002 (TARGET):** phản hồi quản trị không chứa password/hash hoặc bí mật xác thực.

## 10. Thực thể chính
- **User (AS-BUILT):** model có thông tin người dùng và xử lý mật khẩu; hiện chưa có trạng thái hoạt động Customer.
- **Customer account status (TARGET):** cần xác định giá trị và hiệu lực.

## 11. Tiêu chí thành công
- **SC-USER-004 (TARGET):** Admin tra cứu được thông tin cơ bản mà không thấy dữ liệu xác thực.
- **SC-USER-005 (NEEDS CLARIFICATION):** trạng thái tài khoản thực thi đúng chính sách được chốt.

## 12. Giả định
- **A-USER-001 (TARGET):** tài khoản Customer được giữ lại để bảo toàn lịch sử đơn.

## 13. Phụ thuộc
- `feat-auth-access-control` để xác thực và phân quyền Admin.
- `feat-admin-dashboard` đọc số lượng tài khoản theo trạng thái đã thống nhất.

## 14. Câu hỏi mở
- **Q-USER-001:** trạng thái nào được hỗ trợ và điều kiện khóa/mở là gì?
- **Q-USER-002:** vô hiệu hóa có chặn đăng nhập ngay và thu hồi JWT hiện tại không?
- **Q-USER-003:** Admin được xem những trường cơ bản nào?
