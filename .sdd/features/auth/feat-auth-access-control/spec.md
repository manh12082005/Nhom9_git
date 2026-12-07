# Đặc tả tính năng: Phân quyền Customer/Admin

**Feature ID:** `feat-auth-access-control`  
**FR gốc:** FR-03  
**Trạng thái:** TARGET; role field có trong User model nhưng chưa xác minh middleware/API phân quyền hoàn chỉnh.

## 1. Tổng quan tính năng và bối cảnh nghiệp vụ

Bloomify có luồng mua hoa cho Customer và khu vận hành cho Admin. Feature bảo đảm quyền được kiểm tra ở Backend trên mọi thao tác cần đăng nhập/role; ẩn nút hoặc trang ở React không thay thế phân quyền API. Ownership của cart/order phải được kiểm tra cùng role.

## 2. Phạm vi

- Backend/API: xác thực identity từ phiên `feat-auth-session`, kiểm tra role và quyền sở hữu tài nguyên theo contract từng feature.
- Frontend: dùng trạng thái phiên/role để điều hướng hoặc ẩn điều khiển; không coi UI là hàng rào bảo mật.
- Tích hợp: các API admin kiểm tra `ADMIN`; cart/order kiểm tra `CUSTOMER` và ownership.
- Dữ liệu: dùng role `CUSTOMER`/`ADMIN` trong User; không tạo role mới.
- Nghiệm thu: API trả từ chối cho người chưa đăng nhập/sai role và không rò dữ liệu cross-customer.

## 3. Ngoài phạm vi

- Cấp phiên/login/logout: `feat-auth-session`.
- Đăng ký: `feat-auth-register`.
- Quy tắc nghiệp vụ chi tiết của từng API (CRUD sản phẩm, trạng thái đơn) thuộc feature sở hữu API đó.
- Role, nhóm quyền hoặc policy engine mới không nằm trong requirements.

## 4. Tác nhân và tóm tắt phân quyền

| Tác nhân | Quyền tổng quát đã xác nhận |
|---|---|
| Visitor | Catalog công khai; không có thao tác Customer/Admin cần đăng nhập. |
| Customer | Giỏ và đơn của chính tài khoản; không truy cập chức năng Admin. |
| Admin | Chức năng quản trị được FR-14 đến FR-18 quy định. |

## 5. Câu chuyện người dùng và kiểm thử độc lập

### Story ACL-1 — Chặn truy cập trái quyền

Với tư cách chủ cửa hàng, tôi muốn Backend kiểm tra role và ownership để dữ liệu giỏ/đơn được bảo vệ dù request được gửi trực tiếp.

**Kiểm thử độc lập:** gọi một admin endpoint bằng Visitor/Customer, một customer endpoint bằng Visitor, và yêu cầu tài nguyên của Customer khác.

**Kịch bản chấp nhận:**

- **Given** Customer gửi request tới chức năng Admin, **When** Backend xử lý, **Then** request bị từ chối và không trả dữ liệu Admin.
- **Given** Visitor gọi endpoint yêu cầu đăng nhập, **When** Backend xử lý, **Then** request bị từ chối theo HTTP authentication contract.
- **Given** Customer A yêu cầu giỏ/đơn của Customer B, **When** Backend kiểm tra ownership, **Then** dữ liệu B không bị tiết lộ.
- **Given** UI ẩn một nút Admin nhưng Customer gọi endpoint trực tiếp, **When** request tới Backend, **Then** Backend vẫn chặn.

## 6. Trường hợp biên

- JWT thiếu/sai/hết hạn hoặc role claim không hợp lệ.
- Người dùng có token hợp lệ nhưng không đủ role.
- Resource không tồn tại và resource tồn tại nhưng thuộc người khác: response không được làm lộ dữ liệu.
- Role bị thay đổi hoặc account bị vô hiệu hóa sau khi token được cấp: policy hiệu lực cần nhóm chốt.
- Endpoint mới bị bỏ sót middleware: cần acceptance/review checklist theo API.

## 7. Quy tắc nghiệp vụ

- **BR-ACL-001 [TARGET]**: Backend kiểm tra quyền; UI guard không thay thế API authorization. Nguồn: FR-03, NFR-01.
- **BR-ACL-002 [TARGET]**: Customer không truy cập chức năng Admin. Nguồn: FR-03.
- **BR-ACL-003 [TARGET]**: Customer chỉ truy cập cart/order thuộc tài khoản của mình. Nguồn: NFR-04 và requirements phần vai trò.
- **BR-ACL-004 [AS-BUILT]**: User model enum hiện gồm `CUSTOMER` và `ADMIN`; chưa có bằng chứng middleware phân quyền đã tồn tại.

## 8. Yêu cầu chức năng

- **FR-ACL-001 [TARGET | FR-03]**: Backend từ chối Customer khi truy cập chức năng Admin.
- **FR-ACL-002 [TARGET | FR-03]**: Backend từ chối request chưa xác thực vào endpoint cần đăng nhập.
- **FR-ACL-003 [TARGET | NFR-01, NFR-04]**: Backend xác minh ownership cho dữ liệu cart/order theo actor hiện tại.
- **FR-ACL-004 [TARGET | FR-03]**: Đăng ký công khai không thể cấp role Admin; chi tiết thực thi thuộc `feat-auth-register`.

## 9. Yêu cầu phi chức năng

- **NFR-ACL-001 [TARGET]**: Mọi endpoint được bảo vệ phải có kiểm tra quyền ở Backend. Nguồn: NFR-01.
- **NFR-ACL-002 [TARGET]**: Lỗi authorization không để lộ dữ liệu cá nhân hoặc chi tiết nhạy cảm. Nguồn: NFR-04.
- Status code 401/403 và response envelope cụ thể chưa được chốt; không định nghĩa contract tại spec.

## 10. Thực thể chính

- **User [AS-BUILT]:** model có `role` enum `CUSTOMER`/`ADMIN`.
- **JWT identity [TARGET/NEEDS CLARIFICATION]:** nguồn identity/role sẽ do `feat-auth-session` cấp; claim và hiệu lực khi role đổi chưa rõ.
- **Cart/Order ownership [AS-BUILT]:** shared context ghi nhận cart/order gắn user; code contract chi tiết phải kiểm tra trước plan.

## 11. Tiêu chí thành công

- **SC-ACL-001 [TARGET]**: Customer không thực hiện được request Admin trực tiếp qua API.
- **SC-ACL-002 [TARGET]**: Visitor không thực hiện được request yêu cầu phiên.
- **SC-ACL-003 [TARGET]**: Customer không đọc được cart/order của Customer khác.
- **SC-ACL-004 [TARGET]**: Mọi API dùng trong acceptance feature có kiểm tra role/ownership.

## 12. Giả định

- **[AS-BUILT]** Chỉ có hai role `CUSTOMER`, `ADMIN` trong User model hiện tại.
- **[TARGET]** Server là nguồn quyết định về quyền.
- **[NEEDS CLARIFICATION]** Cách xử lý account bị vô hiệu hóa hoặc role đổi khi JWT còn hiệu lực.

## 13. Phụ thuộc

- `feat-auth-session` cấp identity/role đã xác thực.
- Cart/order/admin features khai báo endpoint và ownership cụ thể trong plan.
- Không tạo role hoặc endpoint ngoài FR đã duyệt.

## 14. Câu hỏi mở

- **Q-ACL-001 [RESOLVED]** Role và trạng thái account được đọc lại từ User trong DB trên mỗi request; Customer `INACTIVE` bị từ chối ngay dù JWT cũ còn hạn.
- **Q-ACL-002 [NEEDS CLARIFICATION]** API trả 401/403 và body lỗi theo contract nào? Chốt trong plan dùng chung.
- **Q-
có hiệu lực ngay ở mức quyền, nhờ nạp user từ DB ở mỗi request được bảo vệ. Không thu hồi token, không thêm field hay collection. ACL-001 [NEEDS CLARIFICATION]** Role thay đổi/account bị khóa có thu hồi ngay phiên đang tồn tại không?
- **Q-A M-ọi nguyên nhân 401 dùng cùng một body, nên người gọi không biết token hết hạn hay sai chữ ký. Nguyên nhân thật chỉ ghi log server, kèm user id, route và lý do từ chối.
-Không trả dữ liệu cá nhân hay tên role cần có trong response lỗi (NFR-ACL-002).-
Request không có Origin (curl, Postman) cho qua, vì CSRF cần trình duyệt và trình duyệt gửi Origin với method ghi. Nhóm cần xác nhận điểm này.
t| HTTP | error.code          | Khi nào                                                                           | message                                    |
| ---- | ------------------- | --------------------------------------------------------------------------------- | ------------------------------------------ |
| 401  | UNAUTHENTICATED     | Thiếu cookie, JWT sai chữ ký/hết hạn/hỏng, user không còn tồn tại                 | Vui lòng đăng nhập để tiếp tục.            |
| 403  | FORBIDDEN           | Đã đăng nhập nhưng sai role                                                       | Bạn không có quyền thực hiện thao tác này. |
| 403  | ACCOUNT_UNAVAILABLE | Role không hợp lệ (bước 4 ở trên)                                            Tài khoản hiện không thể đăng nhập. Vui lòng liên hệ cửa hàng để được hỗ trợ.ư login                                  |
| 403  | INVALID_ORIGIN      | Method ghi có Origin không nằm trong danh sách cho phép (CSRF, đã chốt ở session) | Yêu cầu không hợp lệ.                      |
| 404  | NOT_FOUND           | Tài nguyên không tồn tại hoặc không thuộc về actor                                | Không tìm thấy dữ liệu.                    |
| 500  | INTERNAL_ERROR      | Lỗi DB hoặc lỗi không lường trước                                         Đã xảy ra lỗi. Vui lòng thử lại sau.ư register                               |ract nào? Chốt trong plan dùng chung.
