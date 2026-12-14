# Đặc tả tính năng: Đăng nhập và xác minh đăng ký bằng Google

**Feature ID:** `feat-auth-google`
**FR gốc:** FR-19, FR-20
**Ngày tạo:** 2026-12-08
**Trạng thái:** TARGET; toàn bộ câu hỏi mở đã được chốt, `requirements.md` đã cập nhật FR-19/FR-20; chưa triển khai mã nguồn.
**Phân loại:** Mỗi mục quy chuẩn được gắn nhãn `AS-BUILT`, `TARGET`, hoặc `NEEDS CLARIFICATION`.

## 1. Tổng quan tính năng và bối cảnh nghiệp vụ

Bloomify hiện cho phép Visitor đăng ký Customer bằng họ tên, email, mật khẩu (`feat-auth-register`) và đăng nhập bằng email/mật khẩu với JWT trong cookie `HttpOnly` (`feat-auth-session`). Tính năng này bổ sung luồng Google Sign-In / Sign-Up cho Customer:

1. **Đăng ký mới bằng Google (`FR-19`):** Trên trang đăng ký (`mode = "register"`), Google xác minh quyền sở hữu email (`email_verified = true`), Backend tạo tài khoản `CUSTOMER` mới với `emailVerified = true` và `password` để trống (không cần nhập mật khẩu).
2. **Đăng nhập bằng Google (`FR-20`):**
   - Tài khoản đã liên kết (`googleId = sub`) đăng nhập trực tiếp, nhận phiên cookie `HttpOnly` `bloomify_token` (JWT `HS256`).
   - Tài khoản tạo bằng email/mật khẩu trước đó (chưa có `googleId`) có email trùng với Google (`email_verified = true`) sẽ được **đồng bộ/liên kết tự động** với `googleId = sub`, đặt `emailVerified = true` và cấp phiên đăng nhập `200 OK` (trừ `ADMIN` bị chặn `403 FORBIDDEN` và `INACTIVE` bị chặn `403 ACCOUNT_UNAVAILABLE`).
   - Nếu người dùng đăng nhập bằng Google (`mode = "login"`) nhưng **chưa có tài khoản** trong hệ thống: Backend không tự tạo tài khoản mà trả `404 ACCOUNT_NOT_FOUND` kèm `email` (và `fullName` gợi ý) để Frontend chuyển sang `/register` và điền sẵn Gmail.

Google chỉ đóng vai trò xác thực danh tính; phiên làm việc vẫn dùng JWT `HS256` trong cookie `bloomify_token` của Bloomify. Role công khai luôn là `CUSTOMER`.

## 2. Phạm vi

- Backend/API: endpoint `POST /api/auth/google` nhận `{ credential, mode? }` (`"login"` mặc định hoặc `"register"`), xác minh Google ID token (`google-auth-library`), xử lý đăng nhập theo `googleId`, đồng bộ tự động tài khoản email/mật khẩu cũ, trả `404 ACCOUNT_NOT_FOUND` (kèm `email`, `fullName`) khi `mode = "login"` và chưa có tài khoản, hoặc tạo mới `CUSTOMER` khi `mode = "register"`, và cấp cookie phiên `bloomify_token`.
- Dữ liệu: mở rộng `User` model thêm `googleId` (`select: false`, partial unique index cho kiểu string), `emailVerified` (`Boolean`, mặc định `false`), và cho phép `password` bắt buộc có điều kiện (chỉ bắt buộc khi không có `googleId`).
- Frontend: nút đăng nhập/đăng ký bằng Google (`@react-oauth/google`) trên `LoginPage` (`mode="login"`) và `RegisterPage` (`mode="register"`). Khi `LoginPage` nhận `404 ACCOUNT_NOT_FOUND`, điều hướng sang `/register` và điền sẵn `email` (cùng `fullName` gợi ý nếu có); hiển thị trạng thái đang xử lý, thông báo lỗi tiếng Việt và điều hướng sau đăng nhập.
- Nghiệm thu: unit/integration test Backend với `verifyIdToken` được mock (không gọi mạng Google thật), `npm run lint`, `npm run build` và `npm test`.

## 3. Ngoài phạm vi

- Đăng nhập Google cho tài khoản `ADMIN` (Admin dùng luồng riêng `POST /api/v1/auth/login`).
- Quên/đặt lại/đặt mới mật khẩu cho tài khoản Google, đổi email tài khoản, gỡ liên kết Google.
- Xác minh email qua thư/OTP, chặn đặt hàng khi `emailVerified = false`, hiển thị trạng thái "Chưa xác minh" trên UI.
- OAuth nhà cung cấp khác (Facebook, Apple), refresh token, đồng bộ ảnh đại diện hoặc cập nhật lại `fullName` từ Google ở các lần đăng nhập sau.
- Đổi cơ chế phiên hoặc lưu Google token ở client/database.

## 4. Tác nhân và tóm tắt phân quyền

| Tác nhân | Hành vi được phép |
|---|---|
| Visitor | Dùng nút "Tiếp tục với Google" trên `LoginPage` (nếu chưa có tài khoản sẽ chuyển sang `/register` điền sẵn Gmail) hoặc trên `RegisterPage` để đăng ký Customer mới hoặc đồng bộ tài khoản cũ. |
| Customer | Đăng nhập lại bằng Google thông qua `googleId` (`sub`) hoặc tự động đồng bộ tài khoản email/mật khẩu cũ khi `email_verified = true`. |
| Admin | **Không được dùng Google.** Mọi nỗ lực đăng nhập Google vào tài khoản `ADMIN` bị từ chối `403 FORBIDDEN` trước bước liên kết; Admin tiếp tục dùng `POST /api/v1/auth/login`. |

**Tiền tố API thống nhất theo repository hiện có:**
- Luồng Customer Auth (cookie `HttpOnly`): `/api/auth/*` (`POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/google`, `GET /api/auth/me`, `POST /api/auth/logout`).
- Luồng Admin Auth riêng (Bearer token): `/api/v1/auth/login` — không dùng cho Google.

Backend, không phải Frontend hay Google, quyết định role. Request không được tự chọn `role`.

## 5. Câu chuyện người dùng và kiểm thử độc lập

### Câu chuyện 1 — Đăng ký tài khoản Customer mới bằng Google (Ưu tiên: P1)

Với tư cách Visitor, tôi muốn đăng ký bằng tài khoản Google để không phải nhập mật khẩu và email được Google xác minh sẵn (`emailVerified = true`).

**Kiểm thử độc lập:** Gửi `{ credential }` (Google ID token được mock hợp lệ, `email_verified = true`, email chưa tồn tại) tới `POST /api/auth/google`; xác minh HTTP `201`, một `User` mới được lưu trong DB với `role = CUSTOMER`, `googleId = sub`, `emailVerified = true`, không có `password`, có cookie `bloomify_token` `HttpOnly`, và response không chứa `googleId`/token/hash.

**Kịch bản chấp nhận:**

1. **Cho trước** ID token hợp lệ với `email_verified = true`, có `email` chưa tồn tại, **Khi** Visitor gửi `{ credential, mode: "register" }` trên `RegisterPage`, **Thì** Backend tạo đúng một `CUSTOMER` (`fullName` lấy từ Google `name`, nếu trống thì lấy phần trước `@` của email, cắt tối đa 100 ký tự, nếu dưới 2 ký tự thì dùng `"Khách hàng"`), đặt `emailVerified = true`, trả `201` kèm cookie `bloomify_token` và Frontend điều hướng tới `/`.
2. **Cho trước** ID token hợp lệ với `email_verified = true`, có `email` chưa tồn tại, **Khi** Visitor đăng nhập Google trên `LoginPage` (`{ credential, mode: "login" }`), **Thì** Backend **không** tạo User, trả `404 ACCOUNT_NOT_FOUND` kèm `email` (và `fullName` gợi ý); Frontend điều hướng sang `/register` và điền sẵn Gmail vào ô email.
3. **Cho trước** ID token hợp lệ nhưng `email_verified` khác `true`, **Khi** Visitor gửi request, **Thì** Backend từ chối `403 GOOGLE_EMAIL_NOT_VERIFIED` và không tạo User.
4. **Cho trước** hai request đăng ký Google đồng thời cùng email, **Khi** Backend gặp lỗi trùng unique `E11000`, **Thì** Backend tra lại theo `googleId` rồi theo `email` và áp cùng quy tắc xử lý (nếu khớp `googleId` hoặc chưa có `googleId` thì đồng bộ/đăng nhập `200`; nếu đã gắn `googleId` khác thì trả `409 ACCOUNT_CONFLICT`).

### Câu chuyện 2 — Đăng nhập bằng Google và tự động đồng bộ tài khoản cũ (Ưu tiên: P1)

Với tư cách Customer đã có tài khoản, tôi muốn đăng nhập nhanh bằng Google; nếu tài khoản cũ tạo bằng email/mật khẩu chưa liên kết Google thì hệ thống tự động đồng bộ `googleId` luôn mà không cần nhập lại mật khẩu.

**Kiểm thử độc lập:** Mock `verifyIdToken` và kiểm thử đủ các nhánh: đăng nhập lặp lại bằng `googleId`, tài khoản cũ chưa có `googleId` tự động đồng bộ (`200` + gắn `googleId` + `emailVerified = true`), chưa có tài khoản ở `mode = "login"` (`404 ACCOUNT_NOT_FOUND` kèm `email`), tài khoản `ADMIN` (`403 FORBIDDEN`), tài khoản `INACTIVE` (`403 ACCOUNT_UNAVAILABLE`), và email gắn `googleId` khác (`409 ACCOUNT_CONFLICT`).

**Kịch bản chấp nhận:**

1. **Cho trước** User đã liên kết Google (`googleId` khớp `sub`, không phụ thuộc email hiện tại), **Khi** đăng nhập Google, **Thì** Backend kiểm tra `ADMIN` → `403 FORBIDDEN`, `INACTIVE`/role lạ → `403 ACCOUNT_UNAVAILABLE`; nếu hợp lệ thì cấp phiên `200` (Customer 7 ngày) và **không** ghi đè `fullName`.
2. **Cho trước** User cũ tạo bằng email/mật khẩu (chưa có `googleId`) cùng email với Google (`email_verified = true`), **Khi** gửi `{ credential }`, **Thì** Backend kiểm tra `ADMIN` trước (`403 FORBIDDEN`), `INACTIVE`/role lạ (`403 ACCOUNT_UNAVAILABLE`), sau đó tự động gắn `googleId = sub`, đặt `emailVerified = true` (không ghi đè `fullName`), cấp cookie phiên và trả `200`.
3. **Cho trước** ID token sai chữ ký, sai `aud`/`iss`, hoặc hết hạn, **Khi** gửi tới API, **Thì** trả `401 UNAUTHENTICATED` với cùng body chuẩn như các lỗi xác thực khác.

## 6. Trường hợp biên

- Người dùng đóng popup Google hoặc từ chối cấp quyền: Frontend giữ nguyên form, báo lỗi tiếng Việt có hướng xử lý, không tạo phiên giả.
- Google không trả `email`: từ chối `400 VALIDATION_ERROR`; không tạo User. *(Thiếu `name` **không** bị từ chối — dùng fallback phần trước `@`, cắt tối đa 100 ký tự, dưới 2 ký tự dùng `"Khách hàng"`).*
- Email Google khác hoa/thường hoặc có khoảng trắng: chuẩn hóa `trim().toLowerCase()` giống `feat-auth-register`.
- Email đã gắn một `googleId` khác với `sub` hiện tại: không ghi đè `googleId`, trả `409 ACCOUNT_CONFLICT`.
- Tài khoản `ADMIN` có email trùng Google: luôn trả `403 FORBIDDEN` trước bước kiểm tra liên kết; không bao giờ gắn `googleId` vào tài khoản `ADMIN`.
- Hai request đồng thời (`E11000`): tra lại theo `googleId` rồi `email` và xử lý theo đúng quy tắc của nhánh tương ứng.
- Bấm lặp nút Google (iframe của Google không hỗ trợ thuộc tính `disabled` thuần): Frontend dùng cờ `isSubmitting` để bỏ qua callback thứ hai khi đang gửi và hiển thị trạng thái đang xử lý.
- Lỗi mạng/lấy khóa công khai (JWKS) của Google hoặc lỗi DB hoặc thiếu `GOOGLE_CLIENT_ID`: phân biệt rõ với token sai (`401`) và trả `500 INTERNAL_ERROR`, chỉ ghi log chi tiết ở server.
- Origin lạ gọi `POST /api/auth/google`: bị `verifyOrigin` chặn `403 INVALID_ORIGIN`.

## 7. Quy tắc nghiệp vụ

- **BR-GGL-001 [TARGET]**: Chỉ chấp nhận Google ID token đã được Backend xác minh chữ ký, `iss` ∈ {`accounts.google.com`, `https://accounts.google.com`}, `aud` = `GOOGLE_CLIENT_ID`, chưa hết hạn. Frontend không quyết định danh tính. Nguồn: NFR-01.
- **BR-GGL-002 [TARGET]**: Chỉ chấp nhận khi `email_verified === true`. Nguồn: FR-19.
- **BR-GGL-003 [TARGET]**: Đăng ký qua Google chỉ tạo role `CUSTOMER`; bỏ qua mọi `role` từ client. Nguồn: FR-03, FR-19.
- **BR-GGL-004 [TARGET]**: `googleId` (`sub`) là khóa nhận diện cho đăng nhập Google lặp lại; `email` dùng cho lần đầu hoặc liên kết tài khoản cũ và vẫn là duy nhất (`unique`). Nguồn: FR-19, FR-20.
- **BR-GGL-005 [TARGET]**: Tài khoản `ADMIN` không được đăng nhập hoặc liên kết bằng Google (`403 FORBIDDEN`, kiểm tra trước bước liên kết). Nguồn: FR-20.
- **BR-GGL-006 [TARGET]**: Phiên sau khi xác thực Google dùng cookie `HttpOnly` `bloomify_token` (JWT `HS256`, thời hạn Customer `JWT_EXPIRES_IN_CUSTOMER`); không lưu token Google ở client hay DB. Nguồn: `feat-auth-session`.
- **BR-GGL-007 [TARGET]**: `User.status = INACTIVE` hoặc role ngoài `CUSTOMER`/`ADMIN` bị từ chối `403 ACCOUNT_UNAVAILABLE`. Nguồn: `feat-auth-access-control`.
- **BR-GGL-008 [TARGET]**: `fullName` chỉ lấy từ Google một lần khi tạo mới; các lần đăng nhập hoặc liên kết sau không ghi đè `fullName`. Nguồn: FR-19, FR-20.
- **BR-GGL-009 [AS-BUILT]**: User model hiện bắt buộc `password` (`required: true`, `minlength: 6`), chưa có `googleId` và `emailVerified`.

## 8. Yêu cầu chức năng

- **FR-GGL-001 [TARGET | FR-19, FR-20]**: API `POST /api/auth/google` nhận `{ credential, mode? }` (`mode`: `"login"` mặc định hoặc `"register"`), xử lý theo đúng thứ tự: `verifyOrigin` → validate input → verify Google ID token → kiểm tra `email_verified` → tìm theo `googleId` → tìm theo `email`. Thành công trả `201` khi tạo mới (`mode = "register"`), `200` khi đăng nhập/đồng bộ tài khoản cũ với `{ message, user: { id, fullName, email, role } }` kèm cookie `bloomify_token`.
- **FR-GGL-002 [TARGET | FR-19]**: Khi chưa có User theo `googleId` và `email`:
  - Nếu `mode === "login"`: trả `404 ACCOUNT_NOT_FOUND` kèm `{ email, fullName }` để Frontend điều hướng sang `/register` và điền sẵn Gmail.
  - Nếu `mode === "register"`: Backend tạo Customer với `role = CUSTOMER`, `googleId = sub`, `emailVerified = true`, không đặt `password`, và áp quy tắc fallback `fullName` (2–100 ký tự, mặc định `"Khách hàng"`).
- **FR-GGL-003 [TARGET | FR-20]**: Khi tìm thấy User theo `email` chưa có `googleId` (không phải `ADMIN`, không `INACTIVE`): tự động gắn `googleId = sub`, đặt `emailVerified = true` (không ghi đè `fullName`), cấp cookie phiên và trả `200`.
- **FR-GGL-004 [TARGET | NFR-07]**: Mọi lỗi tuân theo format `{ message, error: { code } }` theo bảng sau:

| Tình huống | HTTP | `error.code` | `message` gợi ý |
|---|---|---|---|
| `credential` thiếu/không phải string; Google không trả `email` | 400 | `VALIDATION_ERROR` | `"Dữ liệu đăng nhập Google không hợp lệ."` |
| ID token sai chữ ký/`aud`/`iss` hoặc hết hạn | 401 | `UNAUTHENTICATED` | `"Vui lòng đăng nhập để tiếp tục."` |
| `email_verified` khác `true` | 403 | `GOOGLE_EMAIL_NOT_VERIFIED` | `"Email Google chưa được xác minh."` |
| Tài khoản `ADMIN` | 403 | `FORBIDDEN` | `"Tài khoản này không đăng nhập bằng Google được. Vui lòng dùng email và mật khẩu."` |
| `INACTIVE` hoặc role lạ | 403 | `ACCOUNT_UNAVAILABLE` | `"Tài khoản hiện không thể đăng nhập. Vui lòng liên hệ cửa hàng để được hỗ trợ."` |
| Method ghi có Origin lạ (CSRF) | 403 | `INVALID_ORIGIN` | `"Yêu cầu không hợp lệ."` |
| Chưa có tài khoản khi đăng nhập Google (`mode = "login"`) | 404 | `ACCOUNT_NOT_FOUND` | `"Email này chưa có tài khoản. Vui lòng đăng ký."` |
| Email đã gắn `googleId` khác | 409 | `ACCOUNT_CONFLICT` | `"Email này đã được liên kết với một tài khoản Google khác."` |
| Lỗi DB, lỗi lấy khóa công khai Google, thiếu `GOOGLE_CLIENT_ID` | 500 | `INTERNAL_ERROR` | `"Đã xảy ra lỗi. Vui lòng thử lại sau."` |

- **FR-GGL-005 [TARGET | FR-19, FR-20]**: `LoginPage` (`mode="login"`) và `RegisterPage` (`mode="register"`) hiển thị nút Google (`@react-oauth/google`); khi `LoginPage` nhận `404 ACCOUNT_NOT_FOUND`, điều hướng sang `/register` kèm `email` (và `fullName`) để điền sẵn form đăng ký; khi thành công cập nhật `AuthProvider` và điều hướng (`CUSTOMER` → `/` hoặc `state.from` hợp lệ).
- **FR-GGL-006 [TARGET | NFR-01]**: Tài khoản chỉ đăng nhập Google (không có `password`) bị từ chối tại `POST /api/auth/login` (và `POST /api/v1/auth/login`) với cùng thông báo chung; vẫn chạy `bcrypt.compare` với hash giả cố định để thời gian phản hồi tương đương, tránh timing side-channel.

## 9. Yêu cầu phi chức năng

- **NFR-GGL-001 [TARGET]**: Không lưu hay trả về Google ID token/access token; không ghi token vào log. Tại Frontend, `credential` chỉ giữ tạm trong React component state cho bước xác nhận mật khẩu liên kết, không lưu `localStorage`/`sessionStorage`/cookie, và xóa ngay sau khi hoàn tất, hủy bước liên kết hoặc unmount. Nguồn: NFR-01, NFR-04.
- **NFR-GGL-002 [TARGET]**: `GOOGLE_CLIENT_ID` (Backend) và `VITE_GOOGLE_CLIENT_ID` (Frontend) cấu hình qua biến môi trường; chỉ thêm placeholder vào `.env.example`, không hard-code, không đọc/in `.env`. Nguồn: `AGENTS.md`.
- **NFR-GGL-003 [TARGET]**: Nút Google do Google Identity Services vẽ trong iframe (`theme="outline"`, `size="large"`, `text="continue_with"`, `locale="vi"`); không thể ghi đè màu/viền nội bộ hay thuộc tính `disabled` trực tiếp.
  - **Ngoại lệ kích thước 44px:** Chiều cao nút Google `size="large"` khoảng `40px` (nhỏ hơn mục tiêu `44px` của `DESIGN.md`); được chấp nhận như ngoại lệ có chủ đích vì dùng nút chính thức của Google.
  - Chuẩn `DESIGN.md` áp dụng cho khung bao quanh, đường phân cách (`"hoặc"`), form nhập mật khẩu xác nhận liên kết (nút/input tối thiểu `44px`, bảng màu `#FFFFFF`/`#171614`/`#E5E2DD`/`#A52D2D`) và vùng lỗi `role="alert"`.
  - Chống bấm lặp bằng cờ `isSubmitting` bỏ qua callback trùng và hiển thị trạng thái đang xử lý rõ ràng.
- **NFR-GGL-004 [TARGET]**: Phân biệt rõ lỗi xác thực token (`401`) với lỗi kết nối/JWKS Google (`500`); không lộ stack trace hay chi tiết DB. Nguồn: NFR-07.
- **NFR-GGL-005 [TARGET]**: Chưa có ngưỡng hiệu năng định lượng; không đặt SLA khi chưa được duyệt.

## 10. Thực thể chính

- **User [AS-BUILT → TARGET trong plan]:**
  - Hiện có: `fullName`, `email`, `password`, `phone`, `address`, `role`, `status`.
  - Thay đổi đã chốt:
    - Thêm `googleId`: `{ type: String, select: false }` (tuyệt đối không gán `null`; khi chưa liên kết để `undefined`). Tạo unique index với `partialFilterExpression: { googleId: { $type: "string" } }` và đảm bảo index thực sự được tạo trên DB (`autoIndex` / `User.syncIndexes()` khi cần).
    - Thêm `emailVerified`: `{ type: Boolean, default: false }`. Tài liệu cũ thiếu field này được coi là `false` — không cần script migration vì không có truy vấn lọc theo `emailVerified`.
    - `password`: bắt buộc có điều kiện `required: function () { return !this.googleId; }`, `minlength: 6`. Không sinh mật khẩu ngẫu nhiên.
    - Hook `pre("save")`: bỏ qua băm nếu `!this.isModified("password") || !this.password`.
    - Method `comparePassword(candidatePassword)`: nếu `!this.password`, vẫn chạy `bcrypt.compare(candidatePassword, DUMMY_BCRYPT_HASH)` và trả `false`.
- **Thư viện mới đã chốt (kiểm tra npm ngày 2026-12-08, đang được bảo trì):**
  - Backend: `google-auth-library` ghim `11.4.0` (Node `>=22`, cập nhật `2026-12-08`).
  - Frontend: `@react-oauth/google` ghim `0.13.5` (peer `react >=16.8.0`, cập nhật `2026-04-08`).
- Không tạo collection mới.

## 11. Tiêu chí thành công

- **SC-GGL-001 [TARGET]**: Token Google hợp lệ + email mới tạo đúng 1 Customer (`emailVerified = true`, `googleId = sub`, không `password`), trả `201` và cấp cookie `bloomify_token`.
- **SC-GGL-002 [TARGET]**: Đăng nhập Google lặp lại tìm theo `googleId`, trả `200`, không tạo User trùng và không ghi đè `fullName`.
- **SC-GGL-003 [TARGET]**: Tài khoản email/mật khẩu cũ trùng email → tự động gắn `googleId`, đặt `emailVerified = true` và trả `200`; chưa có tài khoản ở `mode = "login"` → trả `404 ACCOUNT_NOT_FOUND` kèm `email` và Frontend chuyển sang `/register` điền sẵn Gmail.
- **SC-GGL-004 [TARGET]**: Token sai/hết hạn → `401 UNAUTHENTICATED`; `email_verified = false` → `403 GOOGLE_EMAIL_NOT_VERIFIED`; lỗi lấy khóa Google → `500 INTERNAL_ERROR`; `ADMIN` → `403 FORBIDDEN`; `INACTIVE` → `403 ACCOUNT_UNAVAILABLE`; trùng email khác `googleId` → `409 ACCOUNT_CONFLICT`.
- **SC-GGL-005 [TARGET]**: Không response hay log nào chứa token Google, `googleId`, `password` hoặc hash.
- **SC-GGL-006 [TARGET]**: Có bộ test Backend với `verifyIdToken` được mock (không gọi Google thật) phủ đầy đủ các ca: token sai, lỗi lấy khóa Google, email chưa xác minh, tạo mới (kèm fallback tên), đăng nhập lặp lại, liên kết thiếu/sai/đúng mật khẩu, `ACCOUNT_CONFLICT`, `ADMIN`, `INACTIVE`, và hai request đồng thời (`E11000`); đồng thời `npm run lint`, `npm run build` và `npm test` (backend & frontend) đều đạt.

## 12. Giả định

- **[AS-BUILT]** Cookie `bloomify_token`, `authenticate`, `requireRole`, `verifyOrigin`, chuẩn lỗi `{ message, error: { code } }`, `AuthProvider`, `LoginPage` và `RegisterPage` đã tồn tại.
- **[TARGET]** Nhóm cấu hình OAuth Client ID (Web) trên Google Cloud Console với Authorized JavaScript origins chứa `http://localhost:5173` và domain triển khai.
- **[TARGET]** Frontend gửi Google ID token qua HTTPS trong môi trường triển khai.

## 13. Phụ thuộc

- `feat-auth-register`: chuẩn hóa email, quy tắc độ dài tên (2–100 ký tự), `RegisterPage`.
- `feat-auth-session`: cookie JWT `HS256`, `AuthProvider`, `LoginPage`, timing-safe `comparePassword`.
- `feat-auth-access-control`: `verifyOrigin`, chuẩn lỗi `{ message, error: { code } }`, chặn `INACTIVE`/role lạ.
- `feat-admin-customer-management`: trạng thái `ACTIVE`/`INACTIVE` của Customer.
- Bên ngoài: Google Cloud OAuth Client ID, `google-auth-library@11.4.0`, `@react-oauth/google@0.13.5`.

## 14. Quyết định đã giải quyết

1. **Liên kết tài khoản:** Tự động đồng bộ khi `email_verified === true`: tài khoản email/mật khẩu cũ trùng email được tự động gắn `googleId = sub`, đặt `emailVerified = true` (không ghi đè `fullName`) và cấp phiên `200 OK`. Chưa có tài khoản khi đăng nhập Google (`mode = "login"`) sẽ chuyển sang `/register` và điền sẵn Gmail. Các lần sau tra cứu theo `googleId = sub`.
2. **Mật khẩu tài khoản Google:** Để trống (cho phép `password` không bắt buộc khi có `googleId`); không sinh mật khẩu ngẫu nhiên và không bắt đặt mật khẩu sau lần đầu.
3. **Xác minh email:** Chỉ lưu cờ `emailVerified = true` khi tạo/liên kết qua Google; không chặn đặt hàng và không hiển thị "Chưa xác minh" trên UI.
4. **Admin:** Không cho đăng nhập hoặc liên kết bằng Google; kiểm tra trước bước liên kết và trả `403 FORBIDDEN`.
5. **Thư viện:** Backend dùng `google-auth-library` (`11.4.0`), Frontend dùng `@react-oauth/google` (`0.13.5`) — đã kiểm tra còn bảo trì trên npm và tương thích Node ≥22 / React 19.
6. **Cập nhật `requirements.md`:** Đã bổ sung `FR-19`, `FR-20` và chuyển Google OAuth sang trong phạm vi; giữ xác minh email qua thư/OTP ngoài phạm vi; cập nhật `feat-auth-register` và `feat-auth-session`.
7. **Tên hiển thị:** Lấy `fullName` từ Google một lần khi tạo mới (có fallback phần trước `@` → 2–100 ký tự → `"Khách hàng"`); không ghi đè ở các lần đăng nhập/liên kết sau.
