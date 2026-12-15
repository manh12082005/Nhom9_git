# Đặc tả tính năng: Phân quyền Customer/Admin

**Feature ID:** `feat-auth-access-control`  
**FR gốc:** FR-03  
**Trạng thái:** ACCEPTED / EXISTING BEHAVIOR; backend middleware kiểm tra role và ownership theo API route. Quyết định xác nhận lại ngày 2026-12-15.

## 1. Tổng quan tính năng và bối cảnh nghiệp vụ

Bloomify có luồng mua hoa cho Customer và khu vận hành cho Admin. Feature bảo đảm quyền được kiểm tra ở Backend trên mọi thao tác cần đăng nhập/role; ẩn nút hoặc trang ở React không thay thế phân quyền API. Ownership của cart/order phải được kiểm tra cùng role.

## 2. Phạm vi

- Backend/API: xác thực identity từ phiên `feat-auth-session`, kiểm tra role và quyền sở hữu tài nguyên theo contract từng feature.
- Frontend: dùng trạng thái phiên/role để điều hướng hoặc ẩn điều khiển; không coi UI là hàng rào bảo mật.
- Tích hợp: các API admin kiểm tra `ADMIN`; cart/order kiểm tra `CUSTOMER` và ownership.
- Tất cả Admin endpoints bắt buộc xác thực và kiểm tra role `ADMIN` tại Backend; frontend guard chỉ phục vụ điều hướng, không phải cơ chế bảo mật.
- Customer chỉ đọc/sửa tài nguyên thuộc actor hiện tại; các endpoint order/request truy vấn theo user/customer id đã xác thực.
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
- Account bị vô hiệu hóa sau khi token được cấp: middleware đọc trạng thái User hiện tại và từ chối request tiếp theo.
- Endpoint mới bị bỏ sót middleware: cần acceptance/review checklist theo API.

## 7. Quy tắc nghiệp vụ

- **BR-ACL-001 [ACCEPTED / EXISTING BEHAVIOR]**: Backend kiểm tra quyền; UI guard không thay thế API authorization. Nguồn: FR-03, NFR-01.
- **BR-ACL-002 [ACCEPTED / EXISTING BEHAVIOR]**: Customer không truy cập chức năng Admin. Nguồn: FR-03.
- **BR-ACL-003 [ACCEPTED / EXISTING BEHAVIOR]**: Customer chỉ truy cập cart/order/request thuộc tài khoản của mình. Nguồn: NFR-04 và requirements phần vai trò.
- **BR-ACL-004 [AS-BUILT]**: User role enum gồm `CUSTOMER` và `ADMIN`; Admin routes dùng `authenticateMiddleware` + `authorizeAdminMiddleware` ở Backend.

## 8. Yêu cầu chức năng

- **FR-ACL-001 [ACCEPTED / EXISTING BEHAVIOR | FR-03]**: Backend từ chối Customer khi truy cập chức năng Admin.
- **FR-ACL-002 [ACCEPTED / EXISTING BEHAVIOR | FR-03]**: Backend từ chối request chưa xác thực vào endpoint cần đăng nhập.
- **FR-ACL-003 [ACCEPTED / EXISTING BEHAVIOR | NFR-01, NFR-04]**: Backend xác minh ownership cho dữ liệu cart/order/custom request theo actor hiện tại.
- **FR-ACL-004 [TARGET | FR-03]**: Đăng ký công khai không thể cấp role Admin; chi tiết thực thi thuộc `feat-auth-register`.

## 9. Yêu cầu phi chức năng

- **NFR-ACL-001 [ACCEPTED / EXISTING BEHAVIOR]**: Mọi endpoint được bảo vệ phải có kiểm tra quyền ở Backend; Admin endpoint luôn xác minh role `ADMIN`. Nguồn: NFR-01.
- **NFR-ACL-002 [ACCEPTED]**: Lỗi authorization không để lộ dữ liệu cá nhân hoặc chi tiết nhạy cảm; Admin Customer response dùng allowlist và không trả credentials/tokens. Nguồn: NFR-04.
- Status code 401/403 và response envelope cụ thể chưa được chốt; không định nghĩa contract tại spec.

## 10. Thực thể chính

- **User [AS-BUILT]:** model có `role` enum `CUSTOMER`/`ADMIN`.
- **JWT identity [AS-BUILT]:** Admin APIs dùng Bearer JWT; Customer APIs dùng middleware session của route tương ứng. Backend nạp User hiện hành và kiểm tra trạng thái/role.
- **Cart/Order ownership [AS-BUILT]:** truy vấn Customer giới hạn theo actor hiện tại; order detail dùng `_id` cùng `user` đã xác thực.

## 11. Tiêu chí thành công

- **SC-ACL-001 [TARGET]**: Customer không thực hiện được request Admin trực tiếp qua API.
- **SC-ACL-002 [TARGET]**: Visitor không thực hiện được request yêu cầu phiên.
- **SC-ACL-003 [TARGET]**: Customer không đọc được cart/order của Customer khác.
- **SC-ACL-004 [TARGET]**: Mọi API dùng trong acceptance feature có kiểm tra role/ownership.

## 12. Giả định

- **[AS-BUILT]** Chỉ có hai role `CUSTOMER`, `ADMIN` trong User model hiện tại.
- **[ACCEPTED / EXISTING BEHAVIOR]** Server là nguồn quyết định về quyền; thay đổi role/status được kiểm tra từ User hiện hành ở Backend.
- **[ACCEPTED]** Customer không truy cập dữ liệu Customer khác; Admin APIs bắt buộc role `ADMIN` server-side.

## 13. Phụ thuộc

- `feat-auth-session` cấp identity/role đã xác thực.
- Cart/order/admin features khai báo endpoint và ownership cụ thể trong plan.
- Không tạo role hoặc endpoint ngoài FR đã duyệt.

## 14. Câu hỏi và quyết định

- **Q-ACL-001 [RESOLVED / EXISTING BEHAVIOR]:** role và trạng thái account được đọc từ User hiện tại trên mỗi request được bảo vệ; Customer `INACTIVE` bị từ chối.
- **Q-ACL-002 [RESOLVED / EXISTING BEHAVIOR]:** Backend trả lỗi authorization theo API response contract của route; unauthorized/forbidden request không được trả dữ liệu tài nguyên.
- **Q-ACL-003 [ACCEPTED — 2026-12-15]:** mọi Admin endpoint kiểm tra role `ADMIN` ở Backend; không dựa vào frontend.
- **Q-ACL-004 [ACCEPTED — 2026-12-15]:** Customer chỉ truy cập dữ liệu thuộc quyền sở hữu của mình; Admin Customer response chỉ dùng allowlist đã nêu trong `feat-admin-customer-management/spec.md`.
