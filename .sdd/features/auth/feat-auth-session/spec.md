# Đặc tả tính năng: Đăng nhập và phiên Customer/Admin

**Feature ID:** `feat-auth-session`  
**FR gốc:** FR-02  
**Trạng thái:** TARGET; code hiện tại chưa có luồng login/session trong Backend/API hoặc giao diện.

## 1. Tổng quan tính năng và bối cảnh nghiệp vụ

Customer đăng nhập để truy cập giỏ và đơn của mình; Admin đăng nhập để vận hành cửa hàng. Feature xác thực thông tin tài khoản và cấp/hoàn tất phiên JWT theo contract sẽ được chốt. Authorization theo role và ownership thuộc `feat-auth-access-control`.

## 2. Phạm vi

- Backend/API: kiểm tra thông tin đăng nhập, cấp JWT cho thông tin hợp lệ, từ chối thông tin sai.
- Frontend: form login, trạng thái lỗi/loading, điều hướng theo phiên/role khi contract được duyệt.
- Tích hợp: dùng User model hiện có và chuyển identity tới authorization layer.
- Dữ liệu: xác minh mật khẩu bằng cơ chế của User model; nơi lưu token và cách kết thúc phiên chưa xác định.
- Nghiệm thu: login hợp lệ cấp phiên, sai không cấp phiên, logout kết thúc trải nghiệm phiên theo chính sách đã chốt.

**Contract được chốt cho Admin integration:** `POST /api/v1/auth/login` nhận `{ email, password }`; thành công trả safe user DTO và JWT để Frontend gửi `Authorization: Bearer <token>`. Frontend giữ token trong `sessionStorage`, access token hết hạn sau 8 giờ và logout xóa session phía client. Server-side token revoke và refresh token không được triển khai.

## 3. Ngoài phạm vi

- Đăng ký Customer: `feat-auth-register`.
- Định nghĩa quyền và chặn endpoint theo role/ownership: `feat-auth-access-control`.
- Đăng nhập và liên kết tài khoản bằng Google: `feat-auth-google`.
- Refresh token, quên mật khẩu, khôi phục tài khoản, OAuth nhà cung cấp khác và xác minh email qua thư/OTP chưa được xác nhận.

## 4. Tác nhân và tóm tắt phân quyền

| Tác nhân | Hành vi |
|---|---|
| Customer | Đăng nhập/đăng xuất tài khoản Customer. |
| Admin | Đăng nhập/đăng xuất tài khoản Admin đã được cấp qua quy trình riêng. |
| Visitor | Gửi thông tin đăng nhập nhưng chưa có quyền phiên khi xác thực thất bại. |

Vai trò hợp lệ hiện được xác nhận là `CUSTOMER` và `ADMIN`; chi tiết lưu trữ/thu hồi phiên chưa rõ.

## 5. Câu chuyện người dùng và kiểm thử độc lập

### Story SES-1 — Đăng nhập

Với tư cách Customer hoặc Admin đã có tài khoản, tôi muốn đăng nhập để truy cập các luồng theo đúng vai trò của mình.

**Kiểm thử độc lập:** xác thực một tài khoản thử nghiệm hợp lệ và một cặp thông tin sai; kiểm tra cấp/không cấp phiên và không tiết lộ email tồn tại.

**Kịch bản chấp nhận:**

- **Given** tài khoản và mật khẩu hợp lệ, **When** người dùng gửi login, **Then** hệ thống cấp phiên JWT và phản hồi không chứa mật khẩu/hash.
- **Given** thông tin sai, **When** người dùng gửi login, **Then** không cấp phiên và thông báo không tiết lộ email có tồn tại hay không.
- **Given** người dùng đăng xuất, **When** logout hoàn tất, **Then** giao diện không còn dùng phiên đó cho thao tác đăng nhập; hiệu lực server-side của JWT sau logout cần theo chính sách được chốt.

## 6. Trường hợp biên

- Tài khoản không tồn tại và mật khẩu sai có thông báo tương đương về mặt tiết lộ thông tin.
- Token thiếu, sai chữ ký, hết hạn hoặc bị thu hồi (nếu có cơ chế thu hồi) bị từ chối bởi authorization layer.
- Lỗi kết nối khi login không tạo trạng thái phiên giả ở Frontend.
- Yêu cầu nhiều lần hoặc double-submit không tạo nhiều phiên có hiệu lực khác chính sách.

## 7. Quy tắc nghiệp vụ

- **BR-SES-001 [TARGET]**: Chỉ thông tin đăng nhập hợp lệ mới được cấp phiên JWT. Nguồn: FR-02.
- **BR-SES-002 [TARGET]**: Lỗi đăng nhập không tiết lộ tài khoản có tồn tại. Nguồn: tiêu chí xác thực hiện có trong bộ requirements.
- **BR-SES-003 [RESOLVED]**: Logout xóa JWT ở client; token stateless có thể còn hiệu lực đến hết 8 giờ, trừ khi tài khoản bị INACTIVE hoặc role/status bị từ chối khi xác thực request.
- **BR-SES-004 [AS-BUILT]**: User model có `comparePassword` dựa trên bcryptjs; sự tồn tại của model không chứng minh API login đã dùng được.

## 8. Yêu cầu chức năng

- **FR-SES-001 [TARGET | FR-02]**: Người dùng có thể gửi thông tin đăng nhập để nhận kết quả xác thực.
- **FR-SES-002 [TARGET | FR-02]**: Backend cấp JWT khi thông tin hợp lệ và không cấp phiên khi sai.
- **FR-SES-003 [TARGET | FR-02]**: Người dùng có thao tác đăng xuất.
- **FR-SES-004 [NEEDS CLARIFICATION | FR-02]**: Hành vi thu hồi token server-side sau logout phụ thuộc quyết định lưu token/refresh/CSRF.

## 9. Yêu cầu phi chức năng

- **NFR-SES-001 [TARGET]**: Không trả password/hash/token nhạy cảm ngoài JWT được cấp theo contract. Nguồn: NFR-01, NFR-04.
- **NFR-SES-002 [TARGET]**: API login dùng HTTPS trong môi trường triển khai; chi tiết môi trường chưa mô tả.
- **NFR-SES-003 [TARGET]**: Form hỗ trợ bàn phím và báo lỗi dễ hiểu. Nguồn: NFR-06, NFR-07.
- Không đặt thời hạn token hoặc SLA chưa được duyệt.

## 10. Thực thể chính

- **User [AS-BUILT]:** `email`, `password`, `role`; password được bcryptjs hash trong model.
- **JWT session [TARGET]:** claim `sub` chứa user id; expiry 8 giờ; token dùng Bearer header và sessionStorage; không có refresh/revoke endpoint.
- Không tự thêm collection session hoặc refresh token entity.

## 11. Tiêu chí thành công

- **SC-SES-001 [TARGET]**: Login hợp lệ cấp phiên cho Customer/Admin.
- **SC-SES-002 [TARGET]**: Login sai không tạo phiên và không tiết lộ email tồn tại.
- **SC-SES-003 [TARGET]**: Người dùng có thể logout theo contract được duyệt.

## 12. Giả định

- **[AS-BUILT]** User model lưu email/password hash/role và có phương thức so sánh mật khẩu.
- **[TARGET]** JWT là cơ chế phiên theo FR-02.
- **[NEEDS CLARIFICATION]** Nơi lưu token, thời hạn, refresh, CSRF và server-side revocation.

## 13. Phụ thuộc

- User model/DB hiện có; `feat-auth-register` cung cấp luồng tạo Customer.
- `feat-auth-access-control` tiêu thụ identity/role do session xác thực cấp.
- Phải chốt contract token với các feature cart/admin trước khi triển khai tích hợp.

## 14. Câu hỏi mở

- **Q-SES-001 [RESOLVED]** Login trả JWT dùng header Bearer; Frontend lưu access token trong `sessionStorage` và xóa khi logout. Không dùng cookie.
- **Q-SES-002 [RESOLVED]** Access JWT hết hạn sau 8 giờ; hết hạn yêu cầu đăng nhập lại. Không triển khai refresh token. Logout xóa phiên phía client; token không bị revoke server-side.
- **Q-SES-003 [RESOLVED cho Customer status]** Customer INACTIVE bị từ chối login và authenticated API ngay; login lỗi không tiết lộ email tồn tại. Middleware đọc role/status hiện tại từ DB.
- **Q-SES-001 [NEEDS C
cookie HttpOnly, không để token trong localStorage hay JavaScript LARIFICATION]** JWT lưu bằng cookie hay header/client storage? Ảnh hưởng CSRF và frontend integration.
- **Q-SES-
Chỉ một access JWT, không refresh token (spec đã xếp refresh token ngoài phạm vi).-
Claims: sub (user id), role, iat, exp. Ký HS256 bằng JWT_SECRET lấy từ biến môi trường (ít nhất 32 byte ngẫu nhiên, thiếu thì app không khởi động). Khi verify phải ghim algorithms: ['HS256'].-
Thời hạn: Customer 7 ngày, Admin 8 giờ, cấu hình qua env-.
Logout: Backend xóa cookie, Frontend xóa state user. Không thu hồi JWT phía server ở phiên bản này. 002 [NEEDS CLARIFICATION]** Access/refresh token có tồn tại, thời hạn bao lâu và logout thu hồi thế nào?
- **
Phiên bản này không có khái niệm khóa tài khoản: User model không có trường trạng thái và spec không cho thêm.-Chỉ kiểm tra role sau khi mật khẩu đúng. Nếu role ngoài CUSTOMER/ADMIN (dữ liệu hỏng), không cấp phiên, trả 403 ACCOUNT_UNAVAILABLE với thông báo "Tài khoản hiện không thể đăng nhập. Vui lòng liên hệ cửa hàng để được hỗ trợ." Chi tiết chỉ ghi log server.
-Mã ACCOUNT_UNAVAILABLE cũng dùng được nếu sau này thêm trạng thái khóa.
 Q-SES-003 [NEEDS CLARIFICATION]** Khi role không hợp lệ hoặc account bị khóa, thông báo/login behavior là gì?
