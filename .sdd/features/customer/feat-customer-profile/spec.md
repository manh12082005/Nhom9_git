# Đặc tả tính năng: Hồ sơ tài khoản khách hàng (`feat-customer-profile`)

**Feature ID:** `feat-customer-profile`
**FR gốc:** FR-21
**Ngày tạo:** 2026-12-13
**Trạng thái:** TARGET; route `/account` hiện chỉ là màn hình tạm `SessionOverviewPage`, chưa có API đọc/sửa hồ sơ và đổi mật khẩu.
**Phân loại:** Mỗi mục quy chuẩn được gắn nhãn `AS-BUILT`, `TARGET`, hoặc `NEEDS CLARIFICATION`.

## 1. Tổng quan tính năng và bối cảnh nghiệp vụ

Customer trên Bloomify cần một trang hồ sơ tài khoản tại `/account` để quản lý thông tin cá nhân (`fullName`, `phone`, `address`), theo dõi phương thức đăng nhập đang liên kết, đổi mật khẩu (nếu tài khoản có mật khẩu) và đi tới lịch sử đơn hàng. Thông tin giao hàng mặc định đã lưu trong hồ sơ sẽ được tự động điền sẵn vào form `CheckoutPage` (khi các ô đang trống) giúp rút ngắn thao tác đặt hoa.

## 2. Phạm vi

- **Backend/API (chỉ `CUSTOMER`, cookie `HttpOnly`):**
  - `GET /api/account/profile`: lấy thông tin hồ sơ của chính Customer đang đăng nhập.
  - `PATCH /api/account/profile`: cập nhật `fullName`, `phone`, `address` (chỉ whitelist 3 trường này).
  - `PATCH /api/account/password`: đổi mật khẩu cho tài khoản Customer có mật khẩu hiện tại.
- **Frontend:**
  - Thay `SessionOverviewPage` tại `/account` bằng `AccountProfilePage` đặt bên trong `CatalogLayout`, tuân thủ [DESIGN.md](../../../../DESIGN.md).
  - Tích hợp tự động điền sẵn `recipientName`, `recipientPhone`, `shippingAddress` vào `CheckoutPage` từ hồ sơ Customer (không ghi đè dữ liệu người dùng đang gõ).
- **Dữ liệu:** Tái sử dụng 100% trường có sẵn trong `User` model (`fullName`, `email`, `phone`, `address`, `password`, `googleId`, `role`, `status`, `createdAt`). Không tạo field hay collection mới.
- **Nghiệm thu:** Unit tests Backend (`accountService.test.js`), Frontend (`AccountProfilePage.test.jsx`), `npm run lint`, `npm run build` và toàn bộ test hiện có đều pass.

## 3. Ngoài phạm vi

- Hồ sơ quản trị viên (`ADMIN` quản lý trong khu vực `/admin`, không truy cập `/account` và `/api/account/*`).
- Đổi email, xóa tài khoản, tải ảnh đại diện (avatar upload), sổ nhiều địa chỉ giao hàng.
- Đặt mật khẩu lần đầu cho tài khoản chỉ đăng nhập Google (chưa có mật khẩu), quên mật khẩu, gỡ liên kết Google.

## 4. Tác nhân và tóm tắt phân quyền

| Tác nhân | Hành vi được phép |
|---|---|
| Customer | Truy cập `/account`, xem và cập nhật `fullName`, `phone`, `address` của chính mình, đổi mật khẩu (nếu tài khoản có mật khẩu), đăng xuất. |
| Admin | Không truy cập `/account` và `/api/account/*`; API trả `403 FORBIDDEN`, Frontend hiển thị `ForbiddenPage`. |
| Visitor | Không truy cập; API trả `401 UNAUTHENTICATED`, Frontend chuyển hướng tới `/login`. |

Backend luôn lấy danh tính từ `req.user.id` (qua `authenticate` + `requireRole("CUSTOMER")`), không tin `userId` hoặc `role`/`status`/`email` do client gửi.

## 5. Câu chuyện người dùng và kiểm thử độc lập

### Câu chuyện 1 — Xem và cập nhật thông tin cá nhân (Ưu tiên: P1)

Với tư cách Customer, tôi muốn xem và cập nhật họ tên, số điện thoại và địa chỉ giao hàng mặc định để giữ hồ sơ chính xác.

**Kiểm thử độc lập:** Gọi `GET /api/account/profile` nhận đủ thông tin an toàn (không có `password`/`googleId`), gọi `PATCH /api/account/profile` với `{ fullName, phone, address }` hợp lệ và gửi kèm `{ role: "ADMIN", email: "hack@example.com" }`; xác minh chỉ `fullName`, `phone`, `address` được lưu, `role` và `email` không đổi.

**Kịch bản chấp nhận:**

1. **Cho trước** Customer đã đăng nhập mở `/account`, **Khi** tải trang, **Thì** hiển thị họ tên, email (chỉ đọc), số điện thoại, địa chỉ, ngày tham gia, phương thức đăng nhập (`hasPassword`, `hasGoogleLinked`), nút đi tới `/orders` và nút Đăng xuất.
2. **Cho trước** Customer sửa `fullName` (2–100 ký tự), `phone` (rỗng hoặc 8–30 ký tự), `address` (rỗng hoặc 5–300 ký tự) và bấm "Lưu thay đổi", **Khi** Backend xác thực hợp lệ, **Thì** lưu DB, trả `200`, đồng bộ state `AuthProvider` và hiển thị thông báo thành công inline.
3. **Cho trước** input không hợp lệ (ví dụ `fullName` < 2 ký tự hoặc `phone` 3 ký tự), **Khi** gửi `PATCH /api/account/profile`, **Thì** trả `400 VALIDATION_ERROR` kèm `errors` chi tiết từng trường và không cập nhật DB.

### Câu chuyện 2 — Đổi mật khẩu (Ưu tiên: P1)

Với tư cách Customer có mật khẩu, tôi muốn đổi mật khẩu bằng cách xác nhận mật khẩu hiện tại để bảo vệ tài khoản.

**Kiểm thử độc lập:** Gọi `PATCH /api/account/password` với mật khẩu hiện tại sai (`401 INVALID_CREDENTIALS`), mật khẩu mới sai quy tắc (`400 VALIDATION_ERROR`), mật khẩu mới trùng mật khẩu cũ (`400 VALIDATION_ERROR`), tài khoản chỉ Google không có mật khẩu (`400 PASSWORD_NOT_SET`), và thông tin hợp lệ (`200` + mật khẩu mới băm trong DB đăng nhập được).

**Kịch bản chấp nhận:**

1. **Cho trước** Customer có mật khẩu nhập đúng mật khẩu hiện tại và mật khẩu mới (8–64 ký tự Unicode, ≤ 72 byte UTF-8, khác mật khẩu cũ), **Khi** gửi yêu cầu, **Thì** Backend băm và lưu mật khẩu mới, trả `200`, xóa trắng form mật khẩu và báo thành công.
2. **Cho trước** Customer nhập sai mật khẩu hiện tại, **Khi** gửi yêu cầu, **Thì** Backend trả `401 INVALID_CREDENTIALS` và không thay đổi mật khẩu.
3. **Cho trước** Customer đăng ký chỉ bằng Google (`hasPassword = false`), **Khi** mở mục Bảo mật trên `/account`, **Thì** không hiện form đổi mật khẩu mà hiện ghi chú rõ tài khoản đăng nhập bằng Google; nếu gọi API trực tiếp, Backend trả `400 PASSWORD_NOT_SET`.

### Câu chuyện 3 — Tự động điền thông tin giao hàng ở Checkout (Ưu tiên: P2)

Với tư cách Customer đã lưu thông tin trong hồ sơ, tôi muốn trang Checkout tự động điền sẵn tên người nhận, số điện thoại và địa chỉ mặc định để đặt hoa nhanh hơn.

**Kiểm thử độc lập:** Mở `CheckoutPage` khi hồ sơ có `fullName`, `phone`, `address`; xác minh các ô trống được điền sẵn và người dùng vẫn chỉnh sửa được bình thường cho đơn hiện tại mà không làm vỡ checkout nếu API profile lỗi.

**Kịch bản chấp nhận:**

1. **Cho trước** Customer có `fullName`, `phone`, `address` trong hồ sơ, **Khi** mở `/checkout`, **Thì** các ô tương ứng đang trống được tự động điền sẵn.
2. **Cho trước** người dùng đã bắt đầu gõ vào một ô trước khi API profile trả về, **Khi** dữ liệu profile về tới, **Thì** không ghi đè ô người dùng đã nhập.
3. **Cho trước** API profile tạm lỗi khi mở `/checkout`, **Khi** người dùng tự nhập tay thông tin giao hàng, **Thì** vẫn đặt hàng bình thường.

## 6. Trường hợp biên

- `phone` hoặc `address` gửi chuỗi rỗng `""` (hoặc toàn khoảng trắng): hợp lệ — xóa giá trị cũ về `""` để khách có thể gỡ số điện thoại/địa chỉ mặc định.
- `fullName` toàn khoảng trắng hoặc < 2 ký tự hoặc > 100 ký tự: từ chối `400 VALIDATION_ERROR`.
- `newPassword` có emoji/Unicode dài > 72 byte UTF-8 dù ≤ 64 ký tự: từ chối `400 VALIDATION_ERROR` (khớp `feat-auth-register`).
- Client gửi thêm `email`, `role`, `status`, `googleId`, `emailVerified`, `password` vào `PATCH /api/account/profile`: bị bỏ qua hoàn toàn.
- Tài khoản bị Admin đổi sang `INACTIVE` trong lúc đang mở `/account`: `authenticate` chặn ngay với `403 ACCOUNT_UNAVAILABLE`.
- Origin lạ gửi `PATCH /api/account/*`: bị `verifyOrigin` chặn `403 INVALID_ORIGIN`.
- Bấm gửi lặp (double-submit): khóa nút submit trong lúc `isSubmitting`.

## 7. Quy tắc nghiệp vụ

- **BR-PRF-001 [TARGET]**: Chỉ `CUSTOMER` đã xác thực mới truy cập được `/account` và `/api/account/*`. Nguồn: FR-03, FR-21.
- **BR-PRF-002 [TARGET]**: Customer chỉ đọc và cập nhật đúng hồ sơ của `req.user.id`; không cho sửa `email`, `role`, `status`, `googleId`, `emailVerified`. Nguồn: FR-21, NFR-04.
- **BR-PRF-003 [TARGET]**: Không bao giờ trả `password`, password hash hay `googleId` về client; chỉ trả cờ boolean `hasPassword` và `hasGoogleLinked`. Nguồn: NFR-04.
- **BR-PRF-004 [TARGET]**: Chính sách mật khẩu mới khớp `feat-auth-register`: 8–64 ký tự Unicode, tối đa 72 byte UTF-8, và phải khác mật khẩu hiện tại. Nguồn: FR-01, FR-21.
- **BR-PRF-005 [TARGET]**: Tài khoản chỉ đăng nhập Google (`!hasPassword`) không dùng luồng đổi mật khẩu. Nguồn: FR-20, FR-21.

## 8. Yêu cầu chức năng

- **FR-PRF-001 [TARGET | FR-21]**: `GET /api/account/profile` trả `200` với `{ user: { id, fullName, email, phone, address, role, createdAt, hasPassword, hasGoogleLinked } }`.
- **FR-PRF-002 [TARGET | FR-21]**: `PATCH /api/account/profile` nhận `{ fullName, phone, address }`, kiểm tra hợp lệ và trả `200` với `{ message, user }`.
- **FR-PRF-003 [TARGET | FR-21]**: `PATCH /api/account/password` nhận `{ currentPassword, newPassword }`, xác minh mật khẩu hiện tại, kiểm tra rule mật khẩu mới, lưu hash mới và trả `200` với `{ message }`.
- **FR-PRF-004 [TARGET | NFR-07]**: Mọi lỗi dùng format `{ message, error: { code }, errors? }`:

| Tình huống | HTTP | `error.code` |
|---|---|---|
| Input không hợp lệ hoặc mật khẩu mới trùng mật khẩu cũ | 400 | `VALIDATION_ERROR` |
| Tài khoản Google chưa có mật khẩu gọi đổi mật khẩu | 400 | `PASSWORD_NOT_SET` |
| Chưa đăng nhập / cookie hết hạn | 401 | `UNAUTHENTICATED` |
| Mật khẩu hiện tại không đúng | 401 | `INVALID_CREDENTIALS` |
| Sai role (`ADMIN`) | 403 | `FORBIDDEN` |
| Tài khoản `INACTIVE` | 403 | `ACCOUNT_UNAVAILABLE` |
| Origin lạ (CSRF) | 403 | `INVALID_ORIGIN` |
| Lỗi DB / lỗi hệ thống | 500 | `INTERNAL_ERROR` |

- **FR-PRF-005 [TARGET | FR-21]**: `AccountProfilePage` đặt trong `CatalogLayout`, hiển thị 2 tab/khối ("Thông tin cá nhân" và "Bảo mật") cùng lối tắt tới `/orders` và nút Đăng xuất.
- **FR-PRF-006 [TARGET | FR-21]**: `CheckoutPage` tự điền sẵn `recipientName`, `recipientPhone`, `shippingAddress` từ hồ sơ Customer vào các ô còn trống.

## 9. Yêu cầu phi chức năng

- **NFR-PRF-001 [TARGET]**: Không lộ `password`, hash, `googleId` hay stack trace trong response hoặc log. Nguồn: NFR-01, NFR-04.
- **NFR-PRF-002 [TARGET]**: Giao diện tuân thủ `DESIGN.md` (nền `#FFFFFF`, chữ `#171614`, serif cho tiêu đề, sans-serif cho điều khiển, nút/input tối thiểu 44 × 44 px, hỗ trợ bàn phím, `aria-invalid`/`aria-describedby`/`role="alert"`/`role="status"`, responsive desktop/tablet/mobile). Nguồn: NFR-05, NFR-06, `DESIGN.md`.
- **NFR-PRF-003 [TARGET]**: Không thêm dependency ngoài `package.json`, không sửa đổi schema DB. Nguồn: `AGENTS.md`.

## 10. Thực thể chính

- **User [AS-BUILT]:** Dùng nguyên các trường hiện có: `fullName`, `email`, `password`, `googleId` (`select: false`), `phone`, `address`, `role`, `status`, `createdAt`.
- Không tạo collection hay field mới.

## 11. Tiêu chí thành công

- **SC-PRF-001 [TARGET]**: Customer xem và cập nhật được `fullName`, `phone`, `address`; dữ liệu mới lưu trong DB và đồng bộ trên giao diện.
- **SC-PRF-002 [TARGET]**: Customer có mật khẩu đổi mật khẩu thành công; sai mật khẩu hiện tại trả `401`; tài khoản Google không có mật khẩu trả `400 PASSWORD_NOT_SET`.
- **SC-PRF-003 [TARGET]**: Visitor nhận `401`, Admin nhận `403`; không response nào chứa `password`, hash hay `googleId`.
- **SC-PRF-004 [TARGET]**: `CheckoutPage` tự điền sẵn thông tin giao hàng từ hồ sơ mà không ghi đè ô người dùng đã nhập và không làm hỏng các test checkout hiện có.
- **SC-PRF-005 [TARGET]**: `npm run lint`, `npm run build` và toàn bộ test (backend + frontend) đều pass.

## 12. Giả định

- **[AS-BUILT]** `authenticate`, `requireRole`, `verifyOrigin`, `User` model, `AuthProvider`, `CatalogLayout` và `CheckoutPage` đã hoạt động.

## 13. Phụ thuộc

- `feat-auth-session`, `feat-auth-access-control`, `feat-auth-google`: xác thực cookie `HttpOnly`, phân quyền `CUSTOMER`, cờ `googleId`/`password`.
- `feat-customer-order`: `CheckoutPage` nhận dữ liệu prefill và link từ `/account` sang `/orders`.

## 14. Quyết định đã giải quyết

1. **Đổi mật khẩu:** Nằm trong phạm vi feature (`PATCH /api/account/password`), chỉ áp dụng cho tài khoản có mật khẩu; tài khoản chỉ Google hiển thị ghi chú rõ.
2. **Tích hợp Checkout:** `CheckoutPage` tự điền sẵn `recipientName`, `recipientPhone`, `shippingAddress` từ hồ sơ vào các ô còn trống.
3. **Vai trò:** Chỉ `CUSTOMER` truy cập `/account` và `/api/account/*`.
4. **Cập nhật `requirements.md`:** Đã bổ sung `FR-21` và `feat-customer-profile` trước khi lập plan.
