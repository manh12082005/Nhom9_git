# Đặc tả tính năng: Quản lý tài khoản khách hàng

**Feature ID:** `feat-admin-customer-management`  
**FR gốc:** FR-16  
**Trạng thái:** TARGET; nhóm đã chốt trạng thái `ACTIVE`/`INACTIVE`; tài khoản Inactive bị từ chối đăng nhập và API ngay.

## 1. Tổng quan tính năng và bối cảnh nghiệp vụ
Admin cần tra cứu thông tin cơ bản và quản lý trạng thái tài khoản Customer để vận hành cửa hàng, đồng thời không được xem thông tin xác thực.

## 2. Phạm vi
- Admin tra cứu Customer và thay đổi trạng thái theo chính sách được nhóm chốt.
- Bảo vệ dữ liệu xác thực và giới hạn quyền truy cập.

## 3. Ngoài phạm vi
- Xem mật khẩu, hash mật khẩu, JWT hay thông tin xác thực.
- Xóa tài khoản vật lý (chưa được yêu cầu).
- Không xóa tài khoản vật lý; account status và tác động login/API theo BR-USER-003.

## 4. Tác nhân và tóm tắt phân quyền
| Tác nhân | Quyền |
|---|---|
| Admin | Tra cứu thông tin cơ bản và quản lý trạng thái theo chính sách. |
| Customer | Không truy cập công cụ quản trị khách hàng. |

## 5. Câu chuyện người dùng và kiểm thử độc lập
- **SC-USER-001 (TARGET):** Admin tìm và xem thông tin cơ bản của Customer.
- **SC-USER-002 (TARGET):** Admin chuyển Customer sang ACTIVE/INACTIVE; INACTIVE bị chặn ở login và API.
- **SC-USER-003 (TARGET):** dữ liệu xác thực không xuất hiện trong phản hồi hay giao diện quản trị.

## 6. Trường hợp biên
- Tài khoản Admin không được xử lý như Customer.
- Tài khoản bị vô hiệu hóa đang có phiên đăng nhập: API request tiếp theo bị từ chối khi middleware đọc status hiện hành.
- Tài khoản đã có đơn hàng: không xóa lịch sử đơn do đổi trạng thái.

## 7. Quy tắc nghiệp vụ
- **BR-USER-001 (TARGET):** chỉ Admin được quản lý tài khoản Customer.
- **BR-USER-002 (TARGET):** không hiển thị thông tin xác thực.
- **BR-USER-003 (TARGET):** status gồm ACTIVE/INACTIVE; chỉ Admin thay đổi; INACTIVE bị chặn login và mọi API yêu cầu xác thực; ACTIVE có thể được mở lại.

## 8. Yêu cầu chức năng
- **FR-USER-001 (TARGET):** Admin tra cứu thông tin cơ bản Customer.
- **FR-USER-002 (TARGET):** Admin chuyển status Customer giữa ACTIVE/INACTIVE theo endpoint quản trị; INACTIVE bị chặn tại login và API.
- **FR-USER-003 (TARGET):** loại trừ trường xác thực khỏi dữ liệu quản trị.

## 9. Yêu cầu phi chức năng
- **NFR-USER-001 (TARGET):** giới hạn truy cập theo vai trò Admin.
- **NFR-USER-002 (TARGET):** phản hồi quản trị không chứa password/hash hoặc bí mật xác thực.

## 10. Thực thể chính
- **User (AS-BUILT/TARGET):** model có thông tin người dùng, xử lý mật khẩu và status ACTIVE/INACTIVE.
- **Customer account status (TARGET):** `ACTIVE` hoặc `INACTIVE`; Inactive bị từ chối tại login và request xác thực.

## 11. Tiêu chí thành công
- **SC-USER-004 (TARGET):** Admin tra cứu được thông tin cơ bản mà không thấy dữ liệu xác thực.
- **SC-USER-005 (TARGET):** trạng thái tài khoản thực thi đúng policy ACTIVE/INACTIVE đã chốt.

## 12. Giả định
- **A-USER-001 (TARGET):** tài khoản Customer được giữ lại để bảo toàn lịch sử đơn.

## 13. Phụ thuộc
- `feat-auth-access-control` để xác thực và phân quyền Admin.
- `feat-admin-dashboard` đọc số lượng tài khoản theo trạng thái đã thống nhất.

## 14. Câu hỏi mở
- **Q-USER-001: RESOLVED:** status ACTIVE/INACTIVE; Admin được khóa và mở lại Customer.
- **Q-USER-002: RESOLVED:** INACTIVE bị từ chối đăng nhập và API ngay; middleware kiểm tra status hiện tại từ DB theo mỗi request.
- **Q-USER-003:** Admin được xem những trường cơ bản nào?
