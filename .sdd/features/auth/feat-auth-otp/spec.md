# Đặc tả tính năng: Xác minh OTP qua Email cho Đăng ký và Quên mật khẩu

**Feature ID:** `feat-auth-otp`  
**FR gốc:** `FR-22`, `FR-23` (đã cập nhật vào `.sdd/requirements.md`)  
**Ngày tạo:** 2026-12-15  
**Trạng thái:** TARGET; toàn bộ 6 câu hỏi mở đã được chốt, `requirements.md` đã cập nhật `FR-22`/`FR-23`; chờ duyệt `plan.md` và `tasks.md` trước khi triển khai mã nguồn.  
**Phân loại:** Mỗi mục quy chuẩn được gắn nhãn `AS-BUILT`, `TARGET`, hoặc `NEEDS CLARIFICATION`.

## 1. Tổng quan tính năng và bối cảnh nghiệp vụ

Bloomify hiện cho phép Visitor đăng ký Customer trực tiếp bằng họ tên, email, số điện thoại tùy chọn và mật khẩu (`feat-auth-register`) mà chưa kiểm tra quyền sở hữu email thực tế, đồng thời chưa có chức năng khôi phục khi Customer quên mật khẩu.

Tính năng `feat-auth-otp` bổ sung cơ chế mã xác thực một lần (OTP 6 chữ số) gửi qua Email cho hai luồng xác thực cốt lõi:

1. **Đăng ký tài khoản có xác minh OTP (`FR-22`):** Visitor nhập email → yêu cầu hệ thống gửi mã OTP → nhập mã OTP để xác minh quyền sở hữu hộp thư → hoàn tất tạo tài khoản `CUSTOMER` với `emailVerified = true`.
2. **Quên mật khẩu bằng OTP (`FR-23`):** Customer đã đăng ký nhập email → hệ thống gửi mã OTP đặt lại mật khẩu → xác minh mã OTP thành công → đặt mật khẩu mới mà không cần mật khẩu cũ.

Cả hai luồng đều dùng chung dịch vụ gửi email và kho lưu trữ mã OTP ngắn hạn có băm mật mã, giới hạn tần suất gửi lại và giới hạn số lần nhập sai ở Backend.

## 2. Phạm vi

- **Dữ liệu (`Backend`):** Thêm model `OtpCode` lưu mã OTP dạng **đã băm** (không lưu mã rõ), mục đích (`REGISTER` | `RESET_PASSWORD`), email chuẩn hóa, số lần thử sai, thời điểm gửi gần nhất, thời điểm hết hạn (MongoDB TTL index tự dọn) và trạng thái đã sử dụng/vô hiệu hóa; kèm cơ chế mã xác nhận ngắn hạn (`verificationToken` / `resetToken` chỉ lưu hash hoặc JWT ngắn hạn đúng mục đích) sau khi xác minh OTP thành công.
- **Dịch vụ gửi Email (`Backend`):** Tầng `emailService` gửi email chứa mã OTP tiếng Việt rõ ràng (thời hạn hiệu lực, cảnh báo không chia sẻ mã) qua nhà cung cấp/SMTP đã chốt, có khả năng inject/mock khi chạy unit test để không gửi mail thật.
- **API (`Backend`):** Bổ sung các endpoint dưới tiền tố `/api/auth/*` (qua `verifyOrigin` chuẩn của Customer Auth) cho:
  - Gửi OTP đăng ký, xác minh OTP đăng ký, và tạo tài khoản sau khi xác minh OTP.
  - Gửi OTP quên mật khẩu, xác minh OTP quên mật khẩu, và đặt lại mật khẩu mới.
- **Giao diện (`Frontend`, tuân thủ `DESIGN.md`):**
  - Cập nhật `RegisterPage` (`/register`) tích hợp bước nhập email → gửi/gửi lại OTP (có đếm ngược cooldown) → nhập mã OTP 6 chữ số → xác minh thành công → điền thông tin & tạo tài khoản.
  - Thêm `ForgotPasswordPage` (`/forgot-password`) và liên kết `"Quên mật khẩu?"` trên `LoginPage` (`/login`) cho luồng nhập email → nhập mã OTP → đặt mật khẩu mới → chuyển về `/login`.
- **Nghiệm thu:** Unit/integration test Backend với email sender được mock, kiểm thử UI Frontend (`vitest`), `oxlint` và `vite build`.

## 3. Ngoài phạm vi

- Gửi OTP qua SMS, Zalo hoặc thông báo đẩy (push notification).
- Gửi email xác nhận đơn hàng, email marketing hoặc newsletter.
- Luồng quên mật khẩu cho tài khoản `ADMIN` (chặn hoàn toàn quên mật khẩu OTP công khai cho `ADMIN`).
- Đổi email tài khoản đã đăng ký hoặc xác thực 2 yếu tố (2FA) mỗi lần đăng nhập.
- Thay đổi cơ chế phiên cookie `HttpOnly` `bloomify_token` (Customer) hay Bearer JWT (Admin).

## 4. Tác nhân và tóm tắt phân quyền

| Tác nhân | Hành vi được phép |
|---|---|
| Visitor (chưa đăng nhập) | Yêu cầu gửi OTP đăng ký, xác minh OTP đăng ký, hoàn tất tạo tài khoản `CUSTOMER`; yêu cầu gửi OTP quên mật khẩu, xác minh OTP và đặt lại mật khẩu cho tài khoản hợp lệ. |
| Customer | Dùng luồng Quên mật khẩu khi không nhớ mật khẩu đăng nhập. Đổi mật khẩu khi đã đăng nhập tiếp tục thuộc `feat-customer-profile` (`PATCH /api/account/password`). |
| Admin | **Không được dùng Quên mật khẩu OTP công khai.** Mọi yêu cầu gửi OTP quên mật khẩu cho email của `ADMIN` sẽ không gửi mail và không tạo bản ghi OTP (trả thông báo trung tính `200` chống dò email). Admin khôi phục mật khẩu theo quy trình nội bộ. |

**Tiền tố API thống nhất theo repository hiện có:**
- Luồng Customer Auth: `/api/auth/*` (áp dụng `verifyOrigin` cho mọi request ghi).
- Đăng ký công khai luôn tạo role `CUSTOMER`; mọi trường `role` từ client bị bỏ qua.

## 5. Câu chuyện người dùng và kiểm thử độc lập

### Câu chuyện 1 — Đăng ký tài khoản Customer với xác minh OTP qua Email (Ưu tiên: P1)

Với tư cách Visitor, tôi muốn nhập Gmail, nhận và nhập mã OTP xác minh trước khi hoàn tất tạo tài khoản để đảm bảo email thuộc quyền sở hữu của tôi và tránh tài khoản giả mạo.

**Kiểm thử độc lập:** Mock dịch vụ gửi mail, gửi yêu cầu OTP đăng ký với email mới hợp lệ → kiểm tra DB lưu bản ghi OTP đã băm (không lưu plain OTP, có `expiresAt`), không tạo `User` sớm → xác minh đúng mã OTP → gửi thông tin đăng ký (`fullName`, `phone?`, `password`) → xác minh HTTP `201`, một `User` mới được tạo với `role = CUSTOMER`, `emailVerified = true`, mật khẩu băm `bcryptjs`, và mã OTP/token không thể dùng lại lần hai.

**Kịch bản chấp nhận:**

1. **Cho trước** Visitor ở trang `/register` nhập email hợp lệ chưa có tài khoản, **Khi** bấm `"Gửi mã OTP"`, **Thì** Backend tạo mã OTP 6 chữ số, lưu dạng hash với TTL (mặc định 5 phút), gửi email và trả `200`; UI chuyển sang bước nhập OTP và hiển thị đồng hồ đếm ngược gửi lại (60 giây).
2. **Cho trước** email đã tồn tại tài khoản trong hệ thống, **Khi** Visitor yêu cầu gửi OTP đăng ký, **Thì** Backend từ chối `409 EMAIL_EXISTS` (không gửi email OTP).
3. **Cho trước** Visitor nhập đúng mã OTP còn hạn trong số lần thử cho phép, **Khi** bấm `"Xác minh mã"`, **Thì** Backend đánh dấu mã OTP đã dùng, cấp mã xác minh ngắn hạn (`verificationToken`) gắn chặt với đúng email và mục đích `REGISTER`, và UI cho phép hoàn tất tạo tài khoản.
4. **Cho trước** Visitor nhập sai mã OTP hoặc mã đã hết hạn, **Khi** gửi xác minh, **Thì** Backend tăng bộ đếm thử sai (vô hiệu hóa mã nếu vượt giới hạn) và trả lỗi tiếng Việt rõ ràng (`400 OTP_INVALID` / `400 OTP_EXPIRED` / `429 OTP_MAX_ATTEMPTS`).
5. **Cho trước** Visitor hoàn tất tạo tài khoản với `verificationToken` hợp lệ, **Khi** gửi đăng ký, **Thì** Backend tạo `User` (`role = CUSTOMER`, `emailVerified = true`), vô hiệu hóa token xác minh và trả `201`; Frontend chuyển về `/login` kèm thông báo thành công và điền sẵn email.

### Câu chuyện 2 — Quên mật khẩu và đặt lại mật khẩu bằng OTP qua Email (Ưu tiên: P1)

Với tư cách Customer quên mật khẩu, tôi muốn nhập Gmail đã đăng ký, nhận mã OTP, xác minh mã và đặt lại mật khẩu mới để lấy lại quyền truy cập tài khoản.

**Kiểm thử độc lập:** Tạo sẵn Customer `ACTIVE` trong DB, mock dịch vụ gửi mail → yêu cầu OTP quên mật khẩu → nhập đúng mã OTP → gửi mật khẩu mới hợp lệ (8–64 ký tự, ≤ 72 byte UTF-8) → xác minh HTTP `200`, mật khẩu cũ không còn đăng nhập được, mật khẩu mới đăng nhập thành công tại `POST /api/auth/login`, và mã OTP/reset token không thể tái sử dụng.

**Kịch bản chấp nhận:**

1. **Cho trước** Visitor ở trang `/login` bấm `"Quên mật khẩu?"`, **Khi** mở `/forgot-password` và nhập email hợp lệ, **Thì** Backend luôn trả HTTP `200` với thông báo trung tính `"Nếu email đã đăng ký, mã OTP đã được gửi."` (chống dò tìm email); nếu email thuộc tài khoản `CUSTOMER` `ACTIVE` (kể cả tài khoản tạo bằng Google chưa có mật khẩu), Backend tạo mã OTP 6 chữ số (`purpose = "RESET_PASSWORD"`) và gửi email, còn nếu email không tồn tại / thuộc `ADMIN` / bị `INACTIVE` thì không gửi email và không tạo OTP; UI chuyển sang bước nhập mã OTP kèm đếm ngược gửi lại 60 giây.
2. **Cho trước** người dùng nhập đúng mã OTP quên mật khẩu còn hạn, **Khi** bấm `"Xác minh mã"`, **Thì** Backend kiểm tra lại tài khoản vẫn là `CUSTOMER` `ACTIVE`, đánh dấu OTP đã sử dụng, cấp `resetToken` ngắn hạn gắn với đúng email và mục đích `RESET_PASSWORD`, và UI mở bước nhập mật khẩu mới + xác nhận mật khẩu mới.
3. **Cho trước** người dùng nhập mật khẩu mới hợp lệ (8–64 ký tự, ≤ 72 byte UTF-8, khớp mật khẩu xác nhận), **Khi** bấm `"Đặt lại mật khẩu"`, **Thì** Backend kiểm tra lại `CUSTOMER` `ACTIVE`, cập nhật mật khẩu băm mới trong `User` (nếu là tài khoản Google thì thiết lập thêm mật khẩu mà vẫn giữ nguyên `googleId` và `emailVerified = true`), vô hiệu hóa `resetToken`, trả `200` và Frontend chuyển về `/login` kèm thông báo thành công và điền sẵn email.
4. **Cho trước** tài khoản bị khóa (`status = INACTIVE`), `ADMIN`, hoặc email chưa đăng ký, **Khi** gửi yêu cầu OTP quên mật khẩu, **Thì** Backend không gửi email, không tạo OTP và vẫn trả thông báo trung tính `200` để không tiết lộ tình trạng tài khoản; mọi nỗ lực gọi trực tiếp bước `verify-otp` hoặc `reset` cho tài khoản không hợp lệ đều bị từ chối.
5. **Cho trước** người dùng cố dùng `verificationToken` của luồng `REGISTER` cho endpoint đặt lại mật khẩu (hoặc ngược lại), **Thì** Backend từ chối `401`/`400` vì sai mục đích (`purpose` mismatch).

## 6. Trường hợp biên

- **Bấm gửi lại mã liên tục (spam email):** Bị chặn bằng cooldown 60 giây và giới hạn số lần gửi/giờ (`429 OTP_RATE_LIMITED` kèm `retryAfterSeconds`).
- **Gửi mã OTP mới khi mã cũ vẫn còn hạn:** Mã cũ cùng `(email, purpose)` lập tức bị vô hiệu hóa; chỉ mã mới nhất có hiệu lực.
- **Thử đoán mã OTP (brute-force):** Vượt quá 5 lần nhập sai liên tiếp → vô hiệu hóa mã hiện tại (`429 OTP_MAX_ATTEMPTS`), bắt buộc gửi lại mã mới.
- **Email khác hoa/thường hoặc thừa khoảng trắng:** Chuẩn hóa `trim().toLowerCase()` ở mọi bước.
- **Đổi email sau khi đã xác minh OTP đăng ký:** `verificationToken` gắn cố định với `email` đã xác minh; gửi đăng ký với email khác bị từ chối (`400 OTP_EMAIL_MISMATCH` / `401`).
- **Hai request đăng ký cùng lúc sau khi xác minh OTP (`E11000`):** Bắt lỗi MongoDB `11000` và trả `409 EMAIL_EXISTS`.
- **Lỗi cấu hình SMTP / dịch vụ gửi mail không khả dụng:** Trả `500 INTERNAL_ERROR` với thông báo tiếng Việt thân thiện, không lưu mã OTP mồ côi khi gửi thất bại (hoặc rollback bản ghi OTP), chỉ ghi log kỹ thuật ở server (tuyệt đối không log mật khẩu SMTP hay mã OTP).
- **Người dùng được chuyển từ Google Login chưa có tài khoản sang `/register`:** Email Gmail đã điền sẵn từ `location.state.email`; người dùng vẫn có thể bấm gửi OTP cho Gmail đó (hoặc dùng nút Google trên `/register` theo `feat-auth-google`).
- **Origin lạ gọi endpoint ghi `/api/auth/*`:** Bị `verifyOrigin` chặn `403 INVALID_ORIGIN`.

## 7. Quy tắc nghiệp vụ

- **BR-OTP-001 [TARGET]**: Mã OTP gồm 6 chữ số sinh bằng nguồn ngẫu nhiên mật mã (`crypto.randomInt`), chỉ lưu dạng hash trong DB, không bao giờ trả về API response hay ghi vào log production. Nguồn: NFR-01, NFR-04.
- **BR-OTP-002 [TARGET]**: Mỗi mã OTP gắn cố định với cặp `(email, purpose)` trong đó `purpose ∈ { "REGISTER", "RESET_PASSWORD" }`; mã/token của mục đích này không thể dùng cho mục đích khác.
- **BR-OTP-003 [TARGET]**: Thời hạn OTP mặc định là **5 phút**, cooldown gửi lại là **60 giây**, giới hạn nhập sai tối đa **5 lần/mã**, giới hạn gửi tối đa **5 lần/giờ/email/mục đích**.
- **BR-OTP-004 [TARGET]**: Mỗi mã OTP và mỗi token xác minh sau OTP chỉ được sử dụng **đúng một lần** (single-use).
- **BR-OTP-005 [TARGET]**: Mật khẩu tạo mới và đặt lại phải tuân thủ đúng quy tắc hiện có của `feat-auth-register` và `feat-customer-profile`: **8–64 ký tự Unicode** và **≤ 72 byte UTF-8**.
- **BR-OTP-006 [TARGET]**: Tạo tài khoản qua OTP luôn gán `role = "CUSTOMER"` và `emailVerified = true`.
- **BR-OTP-007 [TARGET]**: Chấp nhận mọi địa chỉ email đúng định dạng hợp lệ (dùng chung `EMAIL_REGEX` với `feat-auth-register`), không giới hạn riêng miền `@gmail.com`.
- **BR-OTP-008 [TARGET]**: Endpoint `POST /api/auth/forgot-password/send-otp` áp dụng chính sách chống dò tìm email (anti-enumeration): với mọi email đúng định dạng (khi chưa chạm rate limit), luôn trả HTTP `200` cùng thông báo `"Nếu email đã đăng ký, mã OTP đã được gửi."` bất kể email có tồn tại, là `ADMIN` hay `INACTIVE`.
- **BR-OTP-009 [TARGET]**: Tài khoản `ADMIN` bị chặn dùng luồng Quên mật khẩu OTP công khai; tài khoản `CUSTOMER` `ACTIVE` tạo bằng Google (`!password`) được phép xác minh OTP và thiết lập thêm mật khẩu đăng nhập thông thường (giữ nguyên `googleId` và `emailVerified = true`).
- **BR-OTP-010 [AS-BUILT]**: Hiện tại `POST /api/auth/register` tạo User ngay mà không yêu cầu OTP, và `backend/package.json` chưa cài `nodemailer`.

## 8. Yêu cầu chức năng

- **FR-OTP-001 [TARGET | FR-22]**: Endpoint gửi OTP đăng ký (`POST /api/auth/register/send-otp`) kiểm tra định dạng email, kiểm tra email chưa tồn tại (`409 EMAIL_EXISTS`), áp dụng rate limit/cooldown, lưu hash OTP (`purpose = "REGISTER"`) và gửi email.
- **FR-OTP-002 [TARGET | FR-22]**: Endpoint xác minh OTP đăng ký (`POST /api/auth/register/verify-otp`) kiểm tra email + mã OTP 6 chữ số bằng so sánh an toàn thời gian (`crypto.timingSafeEqual`), đánh dấu OTP đã dùng và trả về `verificationToken` ngắn hạn (10 phút).
- **FR-OTP-003 [TARGET | FR-22]**: Endpoint tạo tài khoản (`POST /api/auth/register`) yêu cầu `verificationToken` hợp lệ khớp `email` và `purpose = "REGISTER"` (kèm `fullName`, `phone?`, `password`), đánh dấu token đã dùng và tạo `User` (`role = "CUSTOMER"`, `emailVerified = true`).
- **FR-OTP-004 [TARGET | FR-23]**: Endpoint gửi OTP quên mật khẩu (`POST /api/auth/forgot-password/send-otp`) kiểm tra định dạng email (`400 VALIDATION_ERROR` nếu sai định dạng), áp dụng rate limit/cooldown theo email (`429 OTP_RATE_LIMITED`), chỉ sinh và gửi OTP khi tìm thấy `User` có `role = "CUSTOMER"` và `status = "ACTIVE"`, nhưng luôn trả HTTP `200` với `{ message: "Nếu email đã đăng ký, mã OTP đã được gửi." }` để chống dò tìm email.
- **FR-OTP-005 [TARGET | FR-23]**: Endpoint xác minh OTP quên mật khẩu (`POST /api/auth/forgot-password/verify-otp`) kiểm tra email + mã OTP 6 chữ số, đánh dấu OTP đã dùng và trả về `resetToken` ngắn hạn (10 phút).
- **FR-OTP-006 [TARGET | FR-23]**: Endpoint đặt lại mật khẩu (`POST /api/auth/forgot-password/reset`) xác thực `resetToken` khớp `email` và `purpose = "RESET_PASSWORD"`, kiểm tra độ mạnh/byte mật khẩu mới, lưu mật khẩu mới (băm `bcryptjs` qua `User.save()`), và vô hiệu hóa `resetToken`.
- **FR-OTP-007 [TARGET | NFR-07]**: Mọi lỗi tuân thủ chuẩn hiện có của `/api/auth/*`: `{ message, error: { code }, errors?, retryAfterSeconds? }` với các mã HTTP `400`, `401`, `403`, `404`, `409`, `429`, `500`.
- **FR-OTP-008 [TARGET | FR-22, FR-23]**: Giao diện Frontend gồm:
  - `RegisterPage` (`/register`): luồng nhiều bước (Bước 1: Nhập email & gửi OTP → Bước 2: Nhập mã OTP 6 số + đếm ngược gửi lại + đổi email → Bước 3: Nhập họ tên, số điện thoại tùy chọn, mật khẩu, xác nhận mật khẩu và tạo tài khoản).
  - `ForgotPasswordPage` (`/forgot-password`): luồng 3 bước (Bước 1: Nhập email → Bước 2: Nhập mã OTP 6 số + đếm ngược gửi lại → Bước 3: Đặt mật khẩu mới & xác nhận).
  - `LoginPage` (`/login`): thêm liên kết `"Quên mật khẩu?"` dẫn tới `/forgot-password`.

## 9. Yêu cầu phi chức năng

- **NFR-OTP-001 [TARGET | Bảo mật]**: OTP lưu dạng hash (`SHA-256` kèm salt ngẫu nhiên hoặc `bcryptjs`), so sánh bằng `crypto.timingSafeEqual`; `verificationToken`/`resetToken` sinh bằng `crypto.randomBytes(32)` và lưu dạng hash (hoặc JWT ký `HS256` kèm `jti` single-use); không lưu/in secrets, SMTP credentials hay OTP ra client/log. Nguồn: NFR-01, NFR-04.
- **NFR-OTP-002 [TARGET | Cấu hình môi trường]**: Thông tin kết nối gửi email cấu hình qua biến môi trường trong `backend/.env` (chỉ thêm placeholder vào `backend/.env.example`), tuyệt đối không hard-code. Nguồn: `AGENTS.md`.
- **NFR-OTP-003 [TARGET | Thiết kế theo `DESIGN.md`]**:
  - Giữ bố cục tối giản, yên tĩnh trên nền trắng `#FFFFFF`, chữ `#171614` (`ink`), mô tả `#45423F` (`body`), nhãn phụ `#817C76` (`muted`), đường viền `#E5E2DD` (`line`), lỗi `#A52D2D` (`error`), thành công `#53634D` (`botanical`/`success`).
  - Tiêu đề trang dùng serif `Cormorant Garamond, Georgia, serif`; form/input/button dùng `Inter, Arial, sans-serif`.
  - Nút chính gần đen `#171614` chữ trắng bo góc `2–3px`, nút phụ viền mảnh `#171614` nền trắng; mọi input và nút tương tác đạt tối thiểu **44 × 44 px**.
  - Ô nhập OTP hỗ trợ gõ số (`inputMode="numeric"`, `autoComplete="one-time-code"`, `maxLength={6}`), hỗ trợ dán (paste) mã 6 chữ số và thao tác bàn phím đầy đủ; vùng lỗi dùng `role="alert"`, đếm ngược/trạng thái gửi dùng `role="status"` không cướp focus.
  - Thích ứng tốt trên desktop, tablet và mobile (`< 768px`, lề ngang tối thiểu `20px`, không tràn ngang).
- **NFR-OTP-004 [TARGET | Kiểm thử]**: Unit/integration test Backend phải mock email transport (không gửi email thật ra Internet khi chạy `npm test`).

## 10. Thực thể chính

- **OtpCode (`otpcodes` — collection mới, `TARGET`):**
  - `email`: `String`, required, lowercase, trim, indexed.
  - `purpose`: `String`, enum `["REGISTER", "RESET_PASSWORD"]`, required.
  - `codeHash`: `String`, required (`select: false`).
  - `codeSalt`: `String`, required (`select: false`).
  - `attempts`: `Number`, default `0`.
  - `maxAttempts`: `Number`, default `5`.
  - `expiresAt`: `Date`, required (TTL index `{ expiresAt: 1 }` với `expireAfterSeconds: 0` để MongoDB tự dọn).
  - `consumedAt`: `Date`, default `null`.
  - `actionTokenHash`: `String` (`select: false`) — lưu hash của `verificationToken` / `resetToken` sau khi OTP được xác minh.
  - `actionTokenExpiresAt`: `Date` — thời hạn token bước cuối (10 phút).
  - `actionTokenConsumedAt`: `Date`, default `null`.
  - `createdAt`, `updatedAt`: timestamps.
- **User (`users` — `AS-BUILT`):**
  - Đã có sẵn `email`, `password`, `googleId`, `emailVerified`, `phone`, `address`, `role`, `status`. Không cần xóa hay đổi tên trường nào.

## 11. Tiêu chí thành công

- **SC-OTP-001 [TARGET]**: Visitor không thể tạo tài khoản bằng `POST /api/auth/register` nếu chưa có `verificationToken` hợp lệ từ bước xác minh OTP cho đúng email đó; khi xác minh thành công, User mới có `emailVerified = true` và `role = CUSTOMER`.
- **SC-OTP-002 [TARGET]**: Customer quên mật khẩu có thể hoàn tất 3 bước (gửi OTP → xác minh OTP → đặt mật khẩu mới) và đăng nhập thành công bằng mật khẩu mới; mật khẩu cũ bị từ chối.
- **SC-OTP-003 [TARGET]**: OTP hết hạn, nhập sai, quá 5 lần sai, gửi lại trước 60 giây, dùng lại OTP/token đã sử dụng, hoặc dùng nhầm `purpose` đều bị Backend từ chối đúng mã lỗi.
- **SC-OTP-004 [TARGET]**: Không response hay log nào chứa mã OTP rõ, `codeHash`, `actionTokenHash`, `password` hoặc thông tin xác thực SMTP.
- **SC-OTP-005 [TARGET]**: UI `RegisterPage` và `ForgotPasswordPage` tuân thủ `DESIGN.md` (tương phản WCAG AA, nút/input ≥ 44px, hỗ trợ bàn phím và mobile), và toàn bộ `npm test` (backend & frontend), `oxlint`, `vite build` đều pass.

## 12. Giả định

- **[AS-BUILT]** Hệ thống Customer Auth (`/api/auth/*`, `verifyOrigin`, cookie `bloomify_token`, `User` model có `emailVerified`, `RegisterPage`, `LoginPage`) đã hoạt động ổn định.
- **[TARGET]** Nhóm cung cấp tài khoản gửi mail hợp lệ (ví dụ Gmail + App Password hoặc API key của nhà cung cấp email) trong `backend/.env` khi chạy thử nghiệm gửi mail thật.

## 13. Phụ thuộc

- `feat-auth-register`: quy tắc kiểm tra họ tên, email, số điện thoại tùy chọn, mật khẩu và `RegisterPage`.
- `feat-auth-session`: đăng nhập sau khi đăng ký/đặt lại mật khẩu và `LoginPage`.
- `feat-auth-access-control`: `verifyOrigin`, chuẩn lỗi `{ message, error: { code } }`, kiểm tra trạng thái `INACTIVE`.
- `feat-auth-google`: tương tác khi chuyển từ Google Login chưa có tài khoản sang `/register` với email điền sẵn, và tài khoản Google không có mật khẩu.
- Bên ngoài (chờ duyệt trong `plan.md`): Thư viện/dịch vụ gửi email (ví dụ `nodemailer` cho Gmail SMTP hoặc HTTP Email API).

## 14. Quyết định đã giải quyết

1. **Cập nhật `.sdd/requirements.md`:** Đã gỡ xác minh email qua OTP và quên mật khẩu khỏi mục Ngoài phạm vi, bổ sung `FR-22` và `FR-23`, và cập nhật `.sdd/features/README.md`.
2. **Dịch vụ gửi email & thư viện:** Dùng `nodemailer` ghim phiên bản **`10.6.7`** (Node `>=20.0.0`, kiểm tra npm ngày 2026-12-15) qua SMTP (mặc định tương thích Gmail SMTP + App Password), cấu hình hoàn toàn bằng biến môi trường trong `backend/.env` (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`).
3. **Miền email:** Chấp nhận mọi địa chỉ email đúng định dạng hợp lệ (không giới hạn riêng `@gmail.com`).
4. **Quyền Quên mật khẩu cho `ADMIN` và tài khoản Google:** Chặn hoàn toàn quên mật khẩu OTP công khai cho `ADMIN`; cho phép tài khoản `CUSTOMER` `ACTIVE` tạo bằng Google (`!password`) xác minh OTP và thiết lập thêm mật khẩu đăng nhập thông thường.
5. **Chống dò email ở Quên mật khẩu:** Luôn trả HTTP `200` với thông báo trung tính `"Nếu email đã đăng ký, mã OTP đã được gửi."` khi email đúng định dạng.
6. **Luồng đăng ký 3 bước trên `/register`:** Bước 1 nhập email & gửi OTP → Bước 2 nhập mã OTP 6 số & xác minh → Bước 3 nhập họ tên, số điện thoại (không bắt buộc), mật khẩu, xác nhận mật khẩu & tạo tài khoản.
