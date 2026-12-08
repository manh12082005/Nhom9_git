# Đặc tả tính năng: Đăng ký Customer

**Feature ID:** `feat-auth-register`  
**FR gốc:** FR-01  
**Trạng thái:** TARGET; luồng đăng ký chưa có trong ứng dụng hiện tại.

## 1. Tổng quan tính năng và bối cảnh nghiệp vụ

Khách mua hoa cần tạo tài khoản Customer để sở hữu giỏ hàng và đơn hàng. Feature này tạo tài khoản bằng họ tên, email và mật khẩu; vai trò được cấp là `CUSTOMER`. Tính năng không đăng nhập người dùng và không cấp quyền Admin.

## 2. Phạm vi

- Backend/API: nhận và kiểm tra dữ liệu đăng ký, tạo Customer, từ chối email trùng hoặc dữ liệu sai.
- Frontend: form đăng ký, trạng thái gửi/hoàn tất/lỗi và hướng dẫn sửa lỗi.
- Tích hợp: dùng cùng User model và response contract đã duyệt trong plan; chuyển người đăng ký thành công sang luồng đăng nhập theo điều hướng được duyệt.
- Dữ liệu: lưu User; mật khẩu phải được băm trước khi lưu.
- Nghiệm thu: xác nhận tạo đúng một Customer, không tạo khi input sai/trùng và không lộ thông tin xác thực.

## 3. Ngoài phạm vi

- Đăng nhập, token và đăng xuất: `feat-auth-session`.
- Phân quyền endpoint và ownership: `feat-auth-access-control`.
- Đăng ký và đăng nhập bằng Google: `feat-auth-google`.
- Khôi phục/đặt lại mật khẩu, xác minh email qua thư/OTP, OAuth nhà cung cấp khác và tài khoản Admin: ngoài phạm vi đã xác nhận trong `.sdd/requirements.md`.

## 4. Tác nhân và tóm tắt phân quyền

| Tác nhân | Quyền trong feature |
|---|---|
| Visitor | Gửi form đăng ký công khai. |
| Customer | Không áp dụng thao tác đăng ký sau khi đã có tài khoản. |
| Admin | Không dùng luồng đăng ký công khai; cấp Admin theo quy trình nhóm chưa đặc tả. |

Không tạo role mới. Backend, không phải form, quyết định role tài khoản mới.

## 5. Câu chuyện người dùng và kiểm thử độc lập

### Story REG-1 — Tạo tài khoản Customer

Với tư cách Visitor, tôi muốn đăng ký bằng họ tên, email và mật khẩu để dùng giỏ và đặt hoa gắn với tài khoản của mình.

**Kiểm thử độc lập:** gửi dữ liệu hợp lệ tới luồng đăng ký, kiểm tra một User được tạo với role `CUSTOMER` và mật khẩu dạng rõ không được lưu/trả về.

**Kịch bản chấp nhận:**

- **Given** họ tên, email chưa tồn tại và mật khẩu hợp lệ theo chính sách đã duyệt, **When** Visitor gửi form, **Then** tài khoản Customer được tạo đúng một lần và giao diện báo thành công.
- **Given** email đã tồn tại, **When** Visitor gửi form, **Then** không tạo tài khoản mới và form báo lỗi tại trường phù hợp.
- **Given** input thiếu hoặc sai định dạng, **When** Visitor gửi form, **Then** Backend từ chối và giao diện chỉ rõ cách sửa.
- **Given** người đăng ký cố gửi role Admin, **When** Backend xử lý request, **Then** role công khai vẫn không thể được cấp là `ADMIN`.

## 6. Trường hợp biên

- Hai request đăng ký cùng email gần như đồng thời: chỉ một tài khoản được tạo; lỗi unique được chuyển thành lỗi phù hợp.
- Email có khác biệt hoa/thường hoặc khoảng trắng: quy tắc chuẩn hóa chính xác cần được nêu trong plan; model hiện lowercase/trim.
- Lỗi database hoặc kết nối: không báo đăng ký thành công và không trả chi tiết nội bộ.
- Request bị gửi lại sau khi thành công: không tạo tài khoản trùng.

## 7. Quy tắc nghiệp vụ

- **BR-REG-001 [TARGET]**: Đăng ký công khai tạo role `CUSTOMER`, không cho phép client tự chọn `ADMIN`. Nguồn: FR-01, FR-03.
- **BR-REG-002 [TARGET]**: Email tài khoản không được trùng. Nguồn: FR-01.
- **BR-REG-003 [TARGET]**: Không lưu hoặc trả mật khẩu dạng rõ. Nguồn: NFR-01, NFR-04.
- **BR-REG-004 [AS-BUILT]**: User model hiện có `fullName`, `email`, `password`, `phone`, `address`, `role`; email có `lowercase`, `trim`, `unique`; model băm mật khẩu bằng bcryptjs trước khi lưu. Đây là dữ kiện code, chưa chứng minh API đăng ký đã tồn tại.

## 8. Yêu cầu chức năng

- **FR-REG-001 [TARGET | FR-01]**: Visitor có thể gửi họ tên, email và mật khẩu để tạo Customer.
- **FR-REG-002 [TARGET | FR-01]**: Backend từ chối email trùng và input không hợp lệ; không tạo User khi từ chối.
- **FR-REG-003 [TARGET | FR-01, FR-03]**: Backend gán role `CUSTOMER` cho đăng ký công khai, bất kể role không tin cậy gửi từ client.
- **FR-REG-004 [TARGET | NFR-04]**: Response đăng ký không chứa mật khẩu dạng rõ hoặc hash.

## 9. Yêu cầu phi chức năng

- **NFR-REG-001 [TARGET]**: Mật khẩu không được lưu hoặc trả về dạng rõ; truyền lỗi không để lộ stack trace hoặc chi tiết database. Nguồn: NFR-01, NFR-04.
- **NFR-REG-002 [TARGET]**: Form có nhãn, thông báo lỗi dễ hiểu, hỗ trợ bàn phím. Nguồn: NFR-06, NFR-07.
- Không đặt giới hạn hiệu năng số học; ngưỡng chưa được thống nhất.

## 10. Thực thể chính

- **User [AS-BUILT]:** Mongoose model hiện có các trường `fullName`, `email`, `password`, `phone`, `address`, `role`; role hiện gồm `CUSTOMER`/`ADMIN`.
- **Field validation [TARGET/NEEDS CLARIFICATION]:** Email, họ tên và mật khẩu bắt buộc theo FR-01; độ dài tối thiểu và chính sách mật khẩu cụ thể cần nhóm xác nhận.
- Không tạo collection hoặc field mới trong spec này.

## 11. Tiêu chí thành công

- **SC-REG-001 [TARGET]**: Dữ liệu hợp lệ tạo một User role `CUSTOMER`.
- **SC-REG-002 [TARGET]**: Email trùng hoặc dữ liệu sai không tạo User.
- **SC-REG-003 [TARGET]**: Không có response đăng ký nào chứa password/hash.
- **SC-REG-004 [TARGET]**: Request công khai không thể cấp role `ADMIN`.

## 12. Giả định

- **[AS-BUILT]** MongoDB/Mongoose và User model đã có trong repository.
- **[TARGET]** Customer cần tài khoản để dùng giỏ hàng theo requirements.
- **[NEEDS CLARIFICATION]** Đăng ký thành công có tự tạo phiên hay yêu cầu đăng nhập riêng; không chọn hành vi tại spec này.

## 13. Phụ thuộc

- Hạ tầng MongoDB và User model hiện có.
- `feat-auth-session` dùng cùng User/email/password contract; xác nhận điều hướng sau đăng ký trước khi lập plan.
- `feat-auth-access-control` sở hữu quy tắc role/authorization dùng chung.

## 14. Câu hỏi mở

- **Q-REG-001 [NEED -Tối thiểu 8 ký tự, tối đa 64 ký tự (đếm theo ký tự Unicode) và không quá 72 byte UTF-8.-Không bắt buộc chữ hoa, số hay ký tự đặc biệt.
S CLARIFICATION]** Chính sách độ dài/phức tạp mật khẩu là gì? Ảnh hưởng validation Frontend và Bac
Chuyển sang trang đăng nhập, kèm thông báo "Đăng ký thành công, vui lòng đăng nhập". Có thể điền sẵn email vào form login để đỡ thao tác. kend.
- **Q-REG-002 [NEEDS CLARIFICATION]** Đăng ký thành công tự đăng nhập hay chuyển sang trang login?
- **Q-REG-003 [NEEDS CLARIFICATION]** Có cần xác minh email không? Hiện FR-01 không yêu cầu và `.sdd/requirements.md` liệt kê xác minh email ngoài phạm vi.
