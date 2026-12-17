# Đặc tả chức năng Bloomify

**Trạng thái tài liệu:** Mô tả mã nguồn được rà soát cho lần nộp này. Bloomify đang phát triển; chưa xác minh nghiệm thu khi chạy hoặc triển khai production trong đợt rà soát tài liệu này.

## 1. Giới thiệu

### 1.1 Mục đích

Tài liệu đặc tả yêu cầu phần mềm (SRS) này ghi lại chức năng hiện có của Bloomify, đối tượng sử dụng, quy tắc nghiệp vụ được thực thi trong mã nguồn và giới hạn của các luồng đã triển khai. Tài liệu phục vụ đánh giá học thuật, rà soát sản phẩm và bảo trì sau này.

### 1.2 Tổng quan dự án

Bloomify là website bán hoa xây dựng bằng React, sử dụng REST API Express và MongoDB. Khách có thể xem danh mục hoa và trò chuyện với AI. Khách hàng đã đăng ký có thể quản lý hồ sơ, giỏ hàng, đặt và theo dõi đơn, gửi yêu cầu thiết kế hoa. Quản trị viên có khu vực riêng để quản lý danh mục, khách hàng, đơn hàng, yêu cầu thiết kế, số liệu tổng quan và báo cáo doanh thu.

### 1.3 Phát biểu vấn đề

Dự án cung cấp một ứng dụng web thống nhất để giới thiệu sản phẩm hoa và xử lý quy trình cơ bản của cửa hàng trực tuyến. Mục tiêu là tích hợp việc xem sản phẩm, tiếp nhận đơn và theo dõi trạng thái vào cùng một danh mục và quy trình khách hàng/quản trị viên có dữ liệu lưu trong database.

### 1.4 Mục tiêu dự án

- Hiển thị sản phẩm hoa có thể tìm kiếm, phân loại và xem chi tiết.
- Hỗ trợ khách hàng đăng ký, đăng nhập, quản lý hồ sơ, giỏ hàng, checkout và theo dõi đơn hàng.
- Cung cấp khu vực quản trị danh mục và đơn hàng.
- Cho phép khách hàng gửi yêu cầu thiết kế hoa theo biểu mẫu và theo dõi trạng thái.
- Cung cấp trợ lý hội thoại cho khách, có kiểm soát quyền riêng tư và giới hạn sử dụng.
- Minh họa ứng dụng React, Node.js/Express và MongoDB với kiểm tra vai trò, validation ở backend.

### 1.5 Thuật ngữ, từ viết tắt và chữ viết tắt

| Thuật ngữ | Ý nghĩa |
|---|---|
| Khách | Người chưa đăng nhập. Chat AI sử dụng cookie phiên riêng cho khách. |
| Khách hàng | Tài khoản đã đăng nhập có vai trò `CUSTOMER`. |
| Quản trị viên | Tài khoản đã đăng nhập có vai trò `ADMIN`. |
| API | Giao diện HTTP do backend Express cung cấp. |
| DTO | Đối tượng dữ liệu được trả về cho bên gọi. |
| JWT | JSON Web Token được dùng trong các luồng xác thực. |
| Xóa mềm | Đánh dấu sản phẩm không còn khả dụng nhưng vẫn giữ document và tham chiếu lịch sử. |
| Idempotency key | Khóa do client tạo để tránh tạo trùng đơn khi gửi lại checkout. |
| PII | Thông tin nhận dạng cá nhân như tên, thông tin liên hệ, địa chỉ và dữ liệu thanh toán. |
| E2E | Kiểm tra đầu cuối một luồng tích hợp. |

## 2. Phạm vi hệ thống

### 2.1 Trong phạm vi

- Trang chủ công khai, danh mục sản phẩm, điều hướng danh mục, tìm kiếm, sắp xếp, lọc, phân trang và trang chi tiết sản phẩm.
- Khách hàng đăng ký, đăng nhập bằng mật khẩu hoặc tùy chọn Google, đăng xuất, cập nhật hồ sơ và đổi mật khẩu.
- Xác minh email khi đăng ký và đặt lại mật khẩu bằng OTP gửi qua SMTP.
- Khách hàng quản lý giỏ, xác nhận lại giá, checkout, xem lịch sử/chi tiết đơn và hủy đơn khi đủ điều kiện.
- Gửi yêu cầu thiết kế hoa, xem lịch sử/chi tiết yêu cầu và để quản trị viên xử lý trạng thái.
- Bảng điều khiển quản trị, quản lý sản phẩm/danh mục, trạng thái khách hàng, xử lý đơn hàng và báo cáo doanh thu.
- Chat AI cho khách, sử dụng Gemini Developer API đã cấu hình, có kiểm soát chủ sở hữu phiên, sàng lọc đầu vào và giới hạn sử dụng.
- Lưu dữ liệu bằng MongoDB, nạp dữ liệu mẫu và phát triển local.

### 2.2 Ngoài phạm vi hoặc chưa triển khai

- Thu tiền trực tuyến, tích hợp cổng thanh toán, hoàn tiền, hóa đơn hoặc đối soát thanh toán. Mã nguồn đã rà soát không có model hoặc API thanh toán.
- Tích hợp đơn vị giao hàng, theo dõi kiện hàng từ hãng vận chuyển, thông báo email/SMS và tự động xử lý giao hàng.
- Giữ tồn kho hoặc trừ tồn kho khi checkout. Trường `Product.stock` có trong schema và dữ liệu mẫu, nhưng luồng checkout đã rà soát không dùng trường này để kiểm tra hay trừ tồn kho.
- AI tìm sản phẩm, tra cứu trực tiếp danh mục/giá/tồn kho/đơn hàng, tạo báo giá hoặc gửi tin cho cửa hàng. Chỉ dẫn hệ thống AI cấm chatbot tự nhận có các khả năng này.
- Triển khai production đã được kiểm chứng. Việc triển khai vẫn là công việc dự kiến.
- SLA production, chuẩn hiệu năng, chứng nhận bảo mật hoặc chứng nhận khả năng tiếp cận.

### 2.3 Ranh giới hệ thống

Ứng dụng trình duyệt Bloomify giao tiếp với Express API. Express đọc/ghi MongoDB thông qua Mongoose. Nếu bật Google Identity Services, dịch vụ này cung cấp credential để backend xác minh bằng `google-auth-library`. Dịch vụ AI gửi ngữ cảnh hội thoại đến Gemini API bằng API key chỉ lưu ở backend. Ứng dụng chưa tích hợp đơn vị xử lý thanh toán hoặc vận chuyển.

## 3. Các bên liên quan và vai trò người dùng

### 3.1 Các bên liên quan

- Khách hàng xem sản phẩm và đặt đơn thông thường hoặc gửi yêu cầu thiết kế.
- Quản trị viên cửa hàng duy trì danh mục và trạng thái vận hành.
- Thành viên dự án bảo trì mã nguồn và dữ liệu mẫu.
- Người đánh giá học thuật xem xét chức năng và cách triển khai kỹ thuật.

### 3.2 Vai trò người dùng

- **Khách:** Có thể truy cập trang cửa hàng công khai và endpoint AI dành cho khách. Phiên chat được giới hạn bằng cookie HTTP-only riêng.
- **Khách hàng:** Truy cập tài khoản, giỏ hàng, đơn hàng và yêu cầu thiết kế của chính mình. Middleware backend kiểm tra vai trò; service giới hạn dữ liệu theo ID người dùng đã xác thực.
- **Quản trị viên:** Chỉ truy cập API quản trị sau khi xác thực và kiểm tra vai trò `ADMIN`. Backend bảo vệ route quản lý sản phẩm, danh mục, đơn hàng, khách hàng và yêu cầu thiết kế; không chỉ ẩn giao diện.

### 3.3 Ma trận quyền theo vai trò

| Chức năng | Khách | Khách hàng | Quản trị viên |
|---|---:|---:|---:|
| Xem sản phẩm/danh mục công khai | Có | Có | Có |
| Tìm kiếm, sắp xếp, lọc và phân trang danh mục | Có | Có | Có |
| Xem chi tiết sản phẩm | Có | Có | Có |
| Đăng ký / đăng nhập | Có | Có | Đăng nhập qua giao diện/API quản trị |
| Quản lý hồ sơ/mật khẩu khách hàng | Không | Chỉ tài khoản của mình | Không có route hồ sơ khách hàng |
| Dùng giỏ hàng / checkout | Không | Giỏ hàng và đơn của mình | Không |
| Xem/hủy đơn | Không | Đơn của mình; chỉ hủy khi `PENDING` | Xem mọi đơn; chuyển trạng thái theo quy tắc quản trị |
| Gửi/xem yêu cầu thiết kế hoa | Không | Yêu cầu của mình | Xem mọi yêu cầu và đổi trạng thái được phép |
| Quản lý danh mục/sản phẩm | Không | Không | Có |
| Xem/quản lý trạng thái tài khoản khách hàng | Không | Không | Có, chỉ áp dụng tài khoản khách hàng |
| Bảng điều khiển/báo cáo doanh thu | Không | Không | Có |
| Dùng chat AI | Theo phiên khách | Theo phiên khách; API AI không yêu cầu đăng nhập | Theo phiên khách; API AI không yêu cầu đăng nhập |

## 4. Yêu cầu chức năng

Mức ưu tiên dùng để đánh giá nghiệp vụ, không phải tiến độ triển khai đã đo lường. **ĐÃ TRIỂN KHAI** nghĩa là mã nguồn/API/database có xử lý tương ứng; không có nghĩa luồng đã được chạy đầu cuối trong đợt rà soát này.

### FR-01 — Cửa hàng công khai và điều hướng danh mục

| Thuộc tính | Mô tả |
|---|---|
| Mã yêu cầu | FR-01 |
| Tên yêu cầu | Display storefront and active categories |
| Description | Trang cửa hàng giới thiệu các bộ sưu tập hoa và cho phép khách truy cập cây danh mục đang hoạt động. API danh mục công khai trả về danh mục gốc cùng các danh mục con đang hoạt động. |
| Tác nhân | Guest, Customer, Admin |
| Điều kiện tiên quyết | Backend and MongoDB are available; active category/product data exists for non-empty views. |
| Đầu vào | Page navigation; optional category selection. |
| Xử lý | Frontend loads home/catalog data through product services; backend queries active categories and builds the public tree. |
| Đầu ra | Storefront and category navigation; empty state when no products match. |
| Kiểm tra hợp lệ | Public API limits category data to active categories and visible parent-child relationships. |
| Xử lý lỗi | Frontend shows loading/error/empty states; public API returns an error response on query failure. |
| Mức ưu tiên | High |
| Trạng thái triển khai | Đã triển khai in frontend/API/database source; E2E UNVERIFIED. |

### FR-02 — Tìm kiếm, lọc, sắp xếp và phân trang sản phẩm

| Thuộc tính | Mô tả |
|---|---|
| Mã yêu cầu | FR-02 |
| Tên yêu cầu | Find products in the catalog |
| Description | Khách có thể tìm theo tên sản phẩm, chọn danh mục, lọc theo loại sản phẩm hoặc trạng thái nổi bật qua API, sắp xếp theo giá/ngày và chuyển trang. Giao diện danh mục hiện có ô tìm tên, chọn danh mục, sắp xếp giá và phân trang. |
| Tác nhân | Guest, Customer, Admin |
| Điều kiện tiên quyết | Public catalog endpoint is reachable. |
| Đầu vào | Query parameters `q`, `categoryId`, `sort`, `productType`, `isFeatured`, `page`, and `limit`; UI commonly sends a subset. |
| Xử lý | Backend validates query values, escapes search text for regex use, queries publicly visible products, and returns a page and pagination metadata. |
| Đầu ra | Catalog item list and pagination metadata. |
| Kiểm tra hợp lệ | Valid ObjectId category; allowed sort values; recognized product types; boolean featured filter; page size 1–12 on public catalog. |
| Xử lý lỗi | Invalid query returns HTTP 400; query failures return HTTP 500; UI presents retry/error states. |
| Mức ưu tiên | High |
| Trạng thái triển khai | Đã triển khai in UI/API/database source; E2E UNVERIFIED. |

### FR-03 — Xem chi tiết sản phẩm

| Thuộc tính | Mô tả |
|---|---|
| Mã yêu cầu | FR-03 |
| Tên yêu cầu | Open a product detail page |
| Description | Khách có thể mở sản phẩm theo ID để xem thông tin công khai, bao gồm mô tả khi service chi tiết yêu cầu trường này. Sản phẩm không khả dụng hoặc không công khai sẽ không được trả về trong danh mục. |
| Tác nhân | Guest, Customer, Admin |
| Điều kiện tiên quyết | Product ID is present in the route. |
| Đầu vào | Product identifier in URL. |
| Xử lý | Frontend requests the product detail endpoint; backend validates the ID and checks public visibility. |
| Đầu ra | Product detail or not-found state. |
| Kiểm tra hợp lệ | Mongo ObjectId format and public visibility rules. |
| Xử lý lỗi | Invalid/missing product returns not found; frontend shows an error state. |
| Mức ưu tiên | High |
| Trạng thái triển khai | Đã triển khai in UI/API/database source; E2E UNVERIFIED. |

### FR-04 — Đăng ký tài khoản khách hàng

| Thuộc tính | Mô tả |
|---|---|
| Mã yêu cầu | FR-04 |
| Tên yêu cầu | Đăng ký tài khoản khách hàng |
| Description | Khách nhập thông tin tài khoản, xác minh email bằng OTP rồi mới hoàn tất đăng ký. Hệ thống luôn gán vai trò `CUSTOMER`; client không thể tự chọn `ADMIN`. Model User băm mật khẩu trước khi lưu. |
| Tác nhân | Guest |
| Điều kiện tiên quyết | Email chưa được đăng ký; dịch vụ SMTP được cấu hình để gửi OTP. |
| Đầu vào | `fullName`, `email`, `phone` tùy chọn, `password`, OTP và `verificationToken`. |
| Xử lý | Frontend kiểm tra dữ liệu; backend chuẩn hóa email, gửi OTP, xác minh OTP rồi cấp token dùng một lần. Khi hoàn tất đăng ký, backend kiểm tra token, email duy nhất và dữ liệu, sau đó tạo user với mật khẩu bcryptjs cost 10. |
| Đầu ra | HTTP 201 và thông báo đăng ký thành công; giao diện hướng người dùng đến trang đăng nhập. |
| Kiểm tra hợp lệ | Email đúng định dạng; họ tên không rỗng; số điện thoại tùy chọn dài 8–30 ký tự; mật khẩu dài 8–64 ký tự Unicode và tối đa 72 byte UTF-8; OTP gồm 6 chữ số. |
| Xử lý lỗi | HTTP 400 dữ liệu/OTP không hợp lệ; HTTP 409 email trùng; HTTP 429 vượt hạn mức OTP; HTTP 500 lỗi SMTP hoặc lỗi ngoài dự kiến. |
| Mức ưu tiên | High |
| Trạng thái triển khai | Đã triển khai trong UI/API/database; luồng E2E và gửi SMTP thật chưa xác minh. |

### FR-05 — Đăng nhập, khôi phục phiên và đăng xuất

| Thuộc tính | Mô tả |
|---|---|
| Mã yêu cầu | FR-05 |
| Tên yêu cầu | Authenticate customer/admin and end session |
| Description | Khách hàng đăng nhập bằng phiên cookie của API không version; quản trị viên đăng nhập qua API versioned, nhận JWT và lưu token trong session storage. Frontend khôi phục phiên khách qua `/me`; trạng thái phiên admin được đọc từ session storage và bị xóa khi nhận phản hồi không được phép. Đăng xuất xóa cookie khách hoặc token admin theo luồng tương ứng. |
| Tác nhân | Guest, Customer, Admin |
| Điều kiện tiên quyết | Account exists and is active. |
| Đầu vào | Email and password; Google credential is covered by FR-06. |
| Xử lý | Backend checks password with bcrypt; creates HS256 JWT; customer session uses an HTTP-only, SameSite=Lax cookie, secure in production. Admin API requests use a Bearer token. |
| Đầu ra | Authenticated user summary or sign-in error; logout confirmation. |
| Kiểm tra hợp lệ | Email/password required; account must not be inactive; `JWT_SECRET` required and at least 32 bytes at startup. |
| Xử lý lỗi | HTTP 400 invalid input, 401 invalid credentials/token, 403 inactive/unsupported account, 500 configuration or internal error. |
| Mức ưu tiên | High |
| Trạng thái triển khai | Đã triển khai in UI/API source; E2E UNVERIFIED. |

### FR-06 — Đăng nhập bằng Google

| Thuộc tính | Mô tả |
|---|---|
| Mã yêu cầu | FR-06 |
| Tên yêu cầu | Authenticate with Google Identity Services |
| Description | Khi đã cấu hình Google client ID cho frontend, component đăng nhập Google có thể gửi credential lên backend. Backend xác minh audience/issuer của ID token bằng Google Auth Library, sau đó tìm hoặc tạo tài khoản khách hàng theo quy tắc của service. |
| Tác nhân | Guest, returning Google customer |
| Điều kiện tiên quyết | ởatching `VITE_GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_ID` are configured; external Google services are reachable. |
| Đầu vào | Credential and sign-in mode. |
| Xử lý | Backend verifies token and links/creates an account; customer session cookie is issued. |
| Đầu ra | User session and profile summary, or authentication error. |
| Kiểm tra hợp lệ | Credential, issuer, audience, token validity, existing account state, and mode rules. |
| Xử lý lỗi | Service maps invalid credential/account conflicts to HTTP 4xx; infrastructure/configuration failure returns a safe error. |
| Mức ưu tiên | Medium |
| Trạng thái triển khai | Đã triển khai conditionally in source; external verification/E2E UNVERIFIED. |

### FR-07 — Quản lý hồ sơ và mật khẩu khách hàng

| Thuộc tính | Mô tả |
|---|---|
| Mã yêu cầu | FR-07 |
| Tên yêu cầu | View/update own account |
| Description | Khách hàng có thể xem hồ sơ của mình, cập nhật họ tên, số điện thoại, địa chỉ và đổi mật khẩu nếu tài khoản có mật khẩu. Tài khoản chỉ dùng Google được hướng dẫn tiếp tục đăng nhập bằng Google nếu chưa đặt mật khẩu. |
| Tác nhân | Customer |
| Điều kiện tiên quyết | Valid active customer session. |
| Đầu vào | Profile fields; current and new password for password change. |
| Xử lý | Backend derives user ID from authenticated cookie, validates fields, updates only that record, and hashes changed passwords via the model hook. |
| Đầu ra | Profile DTO or success message. |
| Kiểm tra hợp lệ | Name 2–100 chars; phone 8–30 when supplied; address 5–300 when supplied; new password 8–64 chars and at most 72 UTF-8 bytes; current password required and checked. |
| Xử lý lỗi | HTTP 400 field validation, 401 incorrect current password/session, 404/401 missing account, 400 Google-only password-not-set. |
| Mức ưu tiên | Medium |
| Trạng thái triển khai | Đã triển khai in UI/API/database source; E2E UNVERIFIED. |

### FR-08 — Quản lý tài khoản khách hàng của quản trị viên

| Thuộc tính | Mô tả |
|---|---|
| Mã yêu cầu | FR-08 |
| Tên yêu cầu | Search customers and enable/disable account |
| Description | AI admin can list and search customer records, inspect a customer, and switch status between `ACTIVE` and `INACTIVE`. The endpoint filters role to `CUSTOMER`; it does not expose admin account management or customer deletion. |
| Tác nhân | Admin |
| Điều kiện tiên quyết | Admin Bearer token passes authentication and role check. |
| Đầu vào | Search/status/page/limit; customer ID; status update body. |
| Xử lý | Admin controller queries user documents, excluding password and Google ID fields; status update targets only customer-role records. |
| Đầu ra | Paginated customer list, customer summary, or updated status. |
| Kiểm tra hợp lệ | Valid ObjectId; status must be `ACTIVE` or `INACTIVE`; page/limit are normalized and capped. |
| Xử lý lỗi | HTTP 400 invalid ID/status; 404 unknown customer; 401/403 auth failures. |
| Mức ưu tiên | Medium |
| Trạng thái triển khai | Đã triển khai in UI/API/database source; E2E UNVERIFIED. |

### FR-09 — Quản lý danh mục của quản trị viên

| Thuộc tính | Mô tả |
|---|---|
| Mã yêu cầu | FR-09 |
| Tên yêu cầu | Create, view, edit, activate/deactivate category |
| Description | Quản trị viên có thể liệt kê/tìm/lọc danh mục, tạo mới, xem/sửa tên, mô tả, ảnh và đổi trạng thái. Quan hệ danh mục cha-con dùng trường `parentCategory`; API quản lý danh mục không có thao tác xóa. |
| Tác nhân | Admin |
| Điều kiện tiên quyết | Admin session and backend/database availability. |
| Đầu vào | Category name, description, image; search/status/page/limit; active status update. |
| Xử lý | Controller validates name and fields, enforces unique name through Mongo index, serializes legacy status values to uppercase for admin response, and counts associated products. |
| Đầu ra | Category records and pagination metadata. |
| Kiểm tra hợp lệ | Non-empty trimmed name; valid ID; duplicate name rejected; update must include at least one supported field. |
| Xử lý lỗi | HTTP 400 validation/ID; 409 duplicate name; 404 not found; 401/403 role failure. |
| Mức ưu tiên | High |
| Trạng thái triển khai | Đã triển khai in UI/API/database source; E2E UNVERIFIED. |

### FR-10 — Quản lý và xóa mềm sản phẩm

| Thuộc tính | Mô tả |
|---|---|
| Mã yêu cầu | FR-10 |
| Tên yêu cầu | Create, view, edit, deactivate, and soft-delete products |
| Description | Quản trị viên có thể liệt kê/tìm/lọc sản phẩm, tạo và sửa tên, mô tả, giá, loại, cờ nổi bật, danh mục, đường dẫn ảnh; bật/tắt khả dụng và gọi `DELETE` để đánh dấu sản phẩm không khả dụng. Document vẫn được giữ trong MongoDB để bảo toàn tham chiếu đơn hàng; có thể khôi phục qua endpoint availability. |
| Tác nhân | Admin |
| Điều kiện tiên quyết | Admin session; category exists and is active for new product/category changes. |
| Đầu vào | Product fields; list filters; product ID; availability; delete confirmation. |
| Xử lý | Backend validates fields and category; public catalog checks product/category visibility. Delete changes `availability` to `UNAVAILABLE` and legacy `status` to `Unavailable`; no Mongo document is physically removed. |
| Đầu ra | Product record and updated admin list/notice. |
| Kiểm tra hợp lệ | Name, finite price ≥ 0, valid category ID/type, featured is boolean and only for ready-made bouquet; valid product ID/status. |
| Xử lý lỗi | HTTP 400 invalid values/ID; 404 product/category missing; 409 may occur for other state conflicts; 401/403 unauthorized. |
| Mức ưu tiên | High |
| Trạng thái triển khai | Đã triển khai in UI/API/database source; E2E UNVERIFIED. |

### FR-11 — Quản lý giỏ hàng khách hàng

| Thuộc tính | Mô tả |
|---|---|
| Mã yêu cầu | FR-11 |
| Tên yêu cầu | Add/update/remove cart items and confirm changed prices |
| Description | Khách hàng có thể xem giỏ của mình, thêm sản phẩm còn khả dụng, đổi số lượng, xóa mặt hàng và xác nhận giá mới trước checkout. Mỗi giỏ thuộc về một người dùng; tổng tiền phản hồi được tính theo giá sản phẩm hiện tại. |
| Tác nhân | Customer |
| Điều kiện tiên quyết | Active customer session; product available for add. |
| Đầu vào | `productId`, integer quantity, and cart `version` for mutation operations. |
| Xử lý | Service checks ownership, availability, quantity limit 1–20, price review, and optimistic concurrency version. nt returns cart items, quantity, subtotal/total, review flags, and version. |
| Đầu ra | Updated customer cart; empty cart when no cart exists. |
| Kiểm tra hợp lệ | Valid product ID; integer quantity 1–20; current version must equal stored version. |
| Xử lý lỗi | HTTP 400 invalid quantity/ID; 404 missing product/cart item; 409 unavailable/stale cart; 500 unexpected service error. |
| Mức ưu tiên | High |
| Trạng thái triển khai | Đã triển khai in UI/API/database source; E2E UNVERIFIED. |

### FR-12 — Thanh toán và tạo đơn hàng

| Thuộc tính | Mô tả |
|---|---|
| Mã yêu cầu | FR-12 |
| Tên yêu cầu | Place a standard flower order |
| Description | Khách hàng checkout giỏ không rỗng bằng cách nhập tên người nhận, số điện thoại và địa chỉ giao hàng. Server đọc lại sản phẩm và giá, không tin tổng tiền do client gửi. Server lưu snapshot tên/giá/số lượng sản phẩm và tính `totalAmount` từ dữ liệu đó. |
| Tác nhân | Customer |
| Điều kiện tiên quyết | Active customer session; non-empty cart; every item still exists, is available, and has a confirmed current price; MongoDB supports transactions. |
| Đầu vào | Recipient details in JSON and `Idempotency-Key` request header. |
| Xử lý | Service opens a MongoDB session transaction, verifies idempotency key, validates cart price/availability, computes total, creates `PENDING` order, and returns replayed result for a matching retry. |
| Đầu ra | HTTP 201 new order or 200 idempotent replay. |
| Kiểm tra hợp lệ | Name 2–100; phone 8–30; address 5–300; key 1–128 chars; current cart must pass price review. |
| Xử lý lỗi | HTTP 400 validation/empty cart; 409 price/availability/idempotency conflict; 503 transaction support unavailable; 401/403 auth errors. |
| Mức ưu tiên | High |
| Trạng thái triển khai | Đã triển khai in UI/API/database source; E2E UNVERIFIED. Payment is not part of checkout. |

### FR-13 — Theo dõi và hủy đơn hàng khách hàng

| Thuộc tính | Mô tả |
|---|---|
| Mã yêu cầu | FR-13 |
| Tên yêu cầu | View own order history/detail and cancel eligible order |
| Description | Khách hàng chỉ xem danh sách và chi tiết đơn của mình, đồng thời chỉ được hủy khi đơn ở trạng thái `PENDING`. Lý do hủy được lưu; nếu khách không nhập lý do, hệ thống dùng nội dung mặc định. |
| Tác nhân | Customer |
| Điều kiện tiên quyết | Active customer session. |
| Đầu vào | Order ID and optional cancellation reason. |
| Xử lý | History/detail queries are scoped by authenticated user ID; cancellation update filters both order ID and user ID and `PENDING` status. |
| Đầu ra | Order history, order detail, or updated cancelled order. |
| Kiểm tra hợp lệ | Valid order ID; status condition is enforced atomically in update query. |
| Xử lý lỗi | HTTP 404 order not owned/found; HTTP 409 status not cancellable; 401/403 auth errors. |
| Mức ưu tiên | High |
| Trạng thái triển khai | Đã triển khai in UI/API/database source; E2E UNVERIFIED. |

### FR-14 — Xử lý đơn hàng của quản trị viên

| Thuộc tính | Mô tả |
|---|---|
| Mã yêu cầu | FR-14 |
| Tên yêu cầu | Search, inspect, and advance/cancel orders |
| Description | Admin can search and filter orders, view detail, move orders only through `PENDING → CONFIRMED → SHIPPING → COMPLETED`, or cancel while `PENDING`/`CONFIRMED`. A reason is required when an admin cancels a confirmed order. |
| Tác nhân | Admin |
| Điều kiện tiên quyết | Admin Bearer token and order exists. |
| Đầu vào | Query status/search/page/limit; order ID; destination status and optional reason. |
| Xử lý | Backend validates next transition and uses status-conditional update to detect stale concurrent changes; cancellation actor/time/reason are saved. |
| Đầu ra | Paginated orders, order detail, or updated order. |
| Kiểm tra hợp lệ | Status from allowed set; no backward/skip transition; reason required for confirmed cancellation. |
| Xử lý lỗi | HTTP 400 invalid ID/status/reason; 404 missing order; 409 invalid/stale transition; 401/403 admin access errors. |
| Mức ưu tiên | High |
| Trạng thái triển khai | Đã triển khai in UI/API/database source; E2E UNVERIFIED. |

### FR-15 — Gửi yêu cầu thiết kế hoa

| Thuộc tính | Mô tả |
|---|---|
| Mã yêu cầu | FR-15 |
| Tên yêu cầu | Create a custom bouquet request |
| Description | Khách hàng chọn một hoặc nhiều loại hoa lẻ, nhập thông tin người nhận/giao hàng và có thể thêm ghi chú, ngày mong muốn cùng tối đa ba ảnh tham khảo. Backend lưu snapshot tên hoa, ảnh và đơn giá vào yêu cầu. Đây là luồng gửi yêu cầu, không phải đơn tự động báo giá hoặc thanh toán. |
| Tác nhân | Customer |
| Điều kiện tiên quyết | Active customer session; at least one active individual-flower product selected. |
| Đầu vào | items `{productId, quantity}`, recipient name/phone/address, optional note, ISO date (`YYYY-MM-DD`), and image data URLs. |
| Xử lý | Service validates selection, checks product visibility/type, generates a request code, copies item metadata and unit prices, and creates status `PENDING`. |
| Đầu ra | Request detail with code, items, status, and timestamps. |
| Kiểm tra hợp lệ | At least one unique item; integer quantity ≥1; recipient lengths; max three JPEG/PNG/WebP data URLs, each ≤2 MB; valid preferred date. |
| Xử lý lỗi | HTTP 400 invalid payload; 404 unavailable/missing product; 401/403 session errors; unexpected failure handled centrally. |
| Mức ưu tiên | Medium |
| Trạng thái triển khai | Đã triển khai in UI/API/database source; E2E UNVERIFIED. |

### FR-16 — Theo dõi và xử lý yêu cầu thiết kế

| Thuộc tính | Mô tả |
|---|---|
| Mã yêu cầu | FR-16 |
| Tên yêu cầu | Customer request history and admin processing |
| Description | Khách hàng chỉ xem danh sách/chi tiết yêu cầu của mình. Quản trị viên có thể tìm mọi yêu cầu theo mã/khách hàng, lọc trạng thái, xem chi tiết và cập nhật theo sơ đồ chuyển trạng thái hiện có. Yêu cầu bị từ chối phải có lý do. |
| Tác nhân | Customer, Admin |
| Điều kiện tiên quyết | Customer session for customer routes; admin role for admin routes; request exists. |
| Đầu vào | Request ID, search/status/page/limit; new status and optional rejection reason. |
| Xử lý | Services scope customer access by owner ID; admin updates compare current state and target state before updating. |
| Đầu ra | Request lists/details/status update. |
| Kiểm tra hợp lệ | Status transition is `PENDING → CONFIRMED` or `REJECTED`, then `CONFIRMED → PREPARING → SHIPPING → COMPLETED`; rejection reason required. |
| Xử lý lỗi | HTTP 400 malformed query/status/reason; 404 not found; 409 invalid/stale transition; auth errors. |
| Mức ưu tiên | Medium |
| Trạng thái triển khai | Đã triển khai in UI/API/database source; E2E UNVERIFIED. |

### FR-17 — Bảng điều khiển và báo cáo doanh thu

| Thuộc tính | Mô tả |
|---|---|
| Mã yêu cầu | FR-17 |
| Tên yêu cầu | View operational metrics and completed revenue records |
| Description | Bảng điều khiển admin hiển thị số sản phẩm theo tình trạng khả dụng, số đơn theo trạng thái, số khách đang hoạt động/ngừng hoạt động, số yêu cầu thiết kế đang chờ và tổng doanh thu. Báo cáo liệt kê đơn/yêu cầu thiết kế đã hoàn tất. Giá trị yêu cầu thiết kế được tính từ snapshot đơn giá đã lưu, nên chỉ là số liệu ước tính, không phải khoản thanh toán đã thu. |
| Tác nhân | Admin |
| Điều kiện tiên quyết | Admin token; database available. |
| Đầu vào | Dashboard request; pagination for completed orders/requests. |
| Xử lý | Aggregations count records and sum completed order totals plus completed custom-request snapshot line totals. |
| Đầu ra | Dashboard metrics and paginated detail lists. |
| Kiểm tra hợp lệ | Admin access; paging normalized in query handlers. |
| Xử lý lỗi | Dashboard can return null for individual metrics if the metric query fails; frontend displays retry or unavailable indicators. |
| Mức ưu tiên | Medium |
| Trạng thái triển khai | Đã triển khai in UI/API/database source; E2E UNVERIFIED. |

### FR-18 — Chat AI dành cho khách

| Thuộc tính | Mô tả |
|---|---|
| Mã yêu cầu | FR-18 |
| Tên yêu cầu | Chat with Bloomify AI |
| Description | Khách có thể mở hội thoại AI, tiếp tục các hội thoại đang hoạt động trong cùng phiên, tải tin nhắn và gửi nội dung tiếng Việt. Backend gửi ngữ cảnh gần đây đã giới hạn đến Gemini và lưu tin nhắn người dùng/trợ lý. Trợ lý không được khẳng định có thể tra cứu sản phẩm, kiểm tra giá/tồn kho, đặt hàng, báo giá hoặc liên hệ cửa hàng. |
| Tác nhân | Guest |
| Điều kiện tiên quyết | AI session cookie; `GEMINI_API_KEY` configured for a provider response; MongoDB transaction support for message persistence. |
| Đầu vào | ởessage content up to configured character cap and a client message ID. |
| Xử lý | Middleware creates/reads guest cookie, hashes it for ownership, applies rate limit/quota, screens PII, calls Gemini, then saves paired messages transactionally. Conversations/messages use TTL expiration of approximately 30 days of inactivity. |
| Đầu ra | Conversation/message DTOs or a safe provider/error response. |
| Kiểm tra hợp lệ | ởessage not empty; message ID pattern/length; PII rejection; configured request/token caps; 10-second per-session minimum interval. |
| Xử lý lỗi | HTTP 400 validation/PII, 404 non-owned conversation, 409 busy/replayed-in-progress message, 429 rate/quota, 503/504 provider unavailable/timeout. |
| Mức ưu tiên | Medium |
| Trạng thái triển khai | Đã triển khai conditionally in UI/API/database source; live provider call E2E UNVERIFIED. |

### FR-19 — Giao diện responsive và trạng thái tương tác

| Thuộc tính | Mô tả |
|---|---|
| Mã yêu cầu | FR-19 |
| Tên yêu cầu | Provide responsive pages and user feedback |
| Description | ởain workflows expose loading, empty, error, retry, and success feedback where implemented. Styles include desktop/mobile breakpoints, and React Router separates public/customer/admin pages. |
| Tác nhân | Guest, Customer, Admin |
| Điều kiện tiên quyết | Browser supports the modern JavaScript/CSS features used by the app. |
| Đầu vào | Navigation, form entry, API interaction, viewport size. |
| Xử lý | React state/context updates render status and route-specific UI. |
| Đầu ra | Responsive page and visible operation feedback. |
| Kiểm tra hợp lệ | UI-level field validation is repeated by backend for important data. |
| Xử lý lỗi | Route/page-level messages and retry actions are used in major data views; there is no single global frontend error boundary verified in source. |
| Mức ưu tiên | Medium |
| Trạng thái triển khai | Đã triển khai in source; accessibility/responsive behavior across devices UNVERIFIED. |

### FR-20 — Xác minh email và đặt lại mật khẩu bằng OTP

| Thuộc tính | Mô tả |
|---|---|
| Mã yêu cầu | FR-20 |
| Tên yêu cầu | Xác minh email đăng ký và khôi phục mật khẩu bằng OTP |
| Mô tả | Khách có thể yêu cầu mã OTP qua email để xác minh đăng ký hoặc đặt lại mật khẩu. OTP có 6 chữ số, hết hạn sau 5 phút; xác minh thành công cấp token dùng một lần có hiệu lực 10 phút. OTP chỉ lưu dạng hash. |
| Tác nhân | Khách chưa đăng nhập |
| Điều kiện tiên quyết | Backend và MongoDB hoạt động; SMTP có `SMTP_USER` và `SMTP_PASS` hợp lệ để gửi thư. |
| Đầu vào | Email, OTP; khi đặt lại mật khẩu còn cần token xác minh và mật khẩu mới. |
| Xử lý | Backend giới hạn gửi lại tối thiểu 60 giây và tối đa 5 lần mỗi giờ theo email/mục đích; giới hạn tối đa 5 lần nhập sai cho mỗi OTP. Token xác minh được tiêu thụ một lần khi hoàn tất đăng ký/đặt lại mật khẩu. |
| Đầu ra | Thông báo gửi/xác minh OTP hoặc kết quả đặt lại mật khẩu. Với yêu cầu OTP đặt lại mật khẩu, phản hồi gửi không tiết lộ email có tồn tại hay không. |
| Xử lý lỗi | Trả lỗi phù hợp với email/OTP/token/mật khẩu không hợp lệ, hết hạn hoặc vượt hạn mức; lỗi SMTP được báo an toàn. |
| Mức ưu tiên | Cao |
| Trạng thái triển khai | Đã triển khai trong giao diện/API/model; gửi email với tài khoản SMTP thật chưa được xác minh. |

## 5. Đặc tả ca sử dụng

### 5.1 Tổng quan ca sử dụng

| Mã ca sử dụng | Tác nhân chính | Kết quả |
|---|---|---|
| UC-01 Đăng ký | Khách | Tạo tài khoản khách hàng. |
| UC-02 Đăng nhập/đăng xuất | Khách, khách hàng, quản trị viên | Tạo hoặc kết thúc phiên đăng nhập. |
| UC-03 Xem sản phẩm | Khách, khách hàng | Hiển thị danh sách/chi tiết sản phẩm phù hợp. |
| UC-04 Quản lý giỏ hàng | Khách hàng | Cập nhật sản phẩm trong giỏ và xác nhận giá. |
| UC-05 Đặt hàng | Khách hàng | Tạo một đơn `PENDING` duy nhất cho mỗi idempotency key. |
| UC-06 Theo dõi/hủy đơn | Khách hàng | Xem đơn của mình hoặc hủy đơn đang chờ. |
| UC-07 Gửi yêu cầu thiết kế | Khách hàng | Ghi nhận yêu cầu thiết kế ở trạng thái `PENDING`. |
| UC-08 Sử dụng khu vực quản trị | Quản trị viên | Quản lý danh mục, khách hàng, đơn hàng, yêu cầu và số liệu. |
| UC-09 Trò chuyện với AI | Khách | Tạo và tiếp tục hội thoại gắn với phiên khách. |
| UC-10 Xác minh email/đặt lại mật khẩu | Khách | Xác minh email đăng ký hoặc đặt mật khẩu mới bằng OTP email. |

### 5.2 Sơ đồ ca sử dụng

```mermaid
flowchart LR
  Guest([Khách])
  Customer([Khách hàng])
  Admin([Quản trị viên])
  Browse[Xem/tìm sản phẩm]
  Register[Đăng ký/đăng nhập]
  Password[Quên/đặt lại mật khẩu]
  Cart[Quản lý giỏ và checkout]
  Orders[Theo dõi/hủy đơn của mình]
  Custom[Gửi/theo dõi yêu cầu thiết kế]
  Chat[Dùng chat AI dành cho khách]
  AdminCatalog[Quản lý danh mục/sản phẩm]
  AdminCustomers[Quản lý trạng thái khách hàng]
  AdminOrders[Xử lý đơn/yêu cầu]
  Reports[Xem bảng điều khiển/doanh thu]
  Guest --> Browse
  Guest --> Register
  Guest --> Password
  Guest --> Chat
  Customer --> Browse
  Customer --> Cart
  Customer --> Orders
  Customer --> Custom
  Customer --> Chat
  Admin --> AdminCatalog
  Admin --> AdminCustomers
  Admin --> AdminOrders
  Admin --> Reports
```

### 5.3 Mô tả chi tiết ca sử dụng

#### UC-01 — Đăng ký khách hàng

- **Tác nhân chính:** Khách. **Tác nhân hỗ trợ:** MongoDB.
- **Điều kiện tiên quyết:** Truy cập được trang đăng ký; database hoạt động.
- **Sự kiện kích hoạt:** Khách gửi biểu mẫu đăng ký.
- **Luồng thành công chính:** (1) Khách nhập email và yêu cầu OTP. (2) Backend gửi mã qua SMTP; khách nhập OTP để xác minh. (3) Backend cấp `verificationToken` dùng một lần. (4) Khách gửi họ tên, email, số điện thoại tùy chọn, mật khẩu và token. (5) Backend kiểm tra lại dữ liệu, tiêu thụ token, băm mật khẩu và tạo tài khoản `CUSTOMER`. (6) Giao diện báo thành công và dẫn đến trang đăng nhập.
- **Luồng thay thế:** Email đã đăng ký hiển thị lỗi; dữ liệu sai hiển thị lỗi validation; OTP sai/hết hạn cần gửi mã mới sau thời gian chờ.
- **Luồng ngoại lệ:** OTP chưa xác minh hoặc token thiếu/hết hạn/đã dùng thì không tạo tài khoản; lỗi SMTP/database trả lỗi an toàn.
- **Điều kiện sau khi hoàn tất:** Document khách hàng được lưu với email đã xác minh và mật khẩu đã băm; không thể yêu cầu vai trò đặc quyền khi đăng ký.

#### UC-02 — Đăng nhập và đăng xuất

- **Tác nhân chính:** Khách hoặc người dùng đã có tài khoản. **Tác nhân hỗ trợ:** Google Identity Services nếu được chọn.
- **Điều kiện tiên quyết:** Tài khoản đang hoạt động hoặc đã cấu hình đăng nhập Google.
- **Sự kiện kích hoạt:** Người dùng gửi thông tin đăng nhập hoặc credential Google.
- **Luồng thành công chính:** (1) Email/mật khẩu được đối chiếu với bcrypt hash. (2) Backend xác minh tài khoản đang hoạt động. (3) Khách hàng nhận cookie HTTP-only; quản trị viên đăng nhập qua endpoint v1 và nhận Bearer JWT. (4) Frontend lưu trạng thái phiên. (5) Đăng xuất xóa phiên/cookie tương ứng.
- **Luồng thay thế:** Thông tin sai, tài khoản ngừng hoạt động, tài khoản chỉ dùng Google hoặc token hết hạn sẽ hiển thị thông báo an toàn.
- **Luồng ngoại lệ:** Thiếu cấu hình xác thực hoặc lỗi mạng/nhà cung cấp Google được trả về mà không làm lộ secret.
- **Điều kiện sau khi hoàn tất:** Người dùng có phiên theo vai trò hoặc không còn phiên sau khi đăng xuất.

#### UC-03 — Xem và tìm hoa

- **Tác nhân chính:** Khách hoặc khách hàng.
- **Điều kiện tiên quyết:** API công khai và nguồn dữ liệu hoạt động.
- **Sự kiện kích hoạt:** Người dùng mở trang chủ/danh mục hoặc nhập từ khóa/bộ lọc.
- **Luồng thành công chính:** (1) Giao diện tải danh mục và sản phẩm. (2) Người dùng tìm theo tên, chọn danh mục, sắp xếp theo giá và chuyển trang. (3) Người dùng mở trang chi tiết. (4) Backend chỉ trả về sản phẩm công khai/khả dụng thuộc cây danh mục đang hoạt động.
- **Luồng thay thế:** Không có kết quả thì hiển thị trạng thái trống; request lỗi thì cho phép thử lại.
- **Luồng ngoại lệ:** Query hoặc ID không hợp lệ trả lỗi phía client/không tìm thấy.
- **Điều kiện sau khi hoàn tất:** Không phát sinh thay đổi database.

#### UC-04 — Quản lý giỏ hàng

- **Tác nhân chính:** Khách hàng.
- **Điều kiện tiên quyết:** Khách hàng đã đăng nhập; sản phẩm được chọn đang khả dụng.
- **Sự kiện kích hoạt:** Khách thêm, sửa, xóa hoặc xác nhận giá một mặt hàng.
- **Luồng thành công chính:** (1) Backend đọc giỏ của khách hàng. (2) Kiểm tra số lượng và version. (3) Ghi dữ liệu bằng cơ chế optimistic concurrency rồi trả về sản phẩm/giá/tổng hiện tại. (4) Nếu giá thay đổi, khách xác nhận giá mới.
- **Luồng thay thế:** Mặt hàng không còn tồn tại/khả dụng được thông báo và có thể xóa; giỏ cũ yêu cầu tải lại.
- **Luồng ngoại lệ:** Request chưa xác thực trả 401; vai trò không phải khách hàng trả 403.
- **Điều kiện sau khi hoàn tất:** Chỉ giỏ của khách hàng hiện tại bị thay đổi.

#### UC-05 — Đặt đơn hàng thông thường

- **Tác nhân chính:** Khách hàng. **Hệ thống hỗ trợ:** MongoDB transaction.
- **Điều kiện tiên quyết:** Giỏ có sản phẩm và giá hiện tại đã được xác nhận; MongoDB hỗ trợ transaction.
- **Sự kiện kích hoạt:** Khách hàng gửi thông tin người nhận.
- **Luồng thành công chính:** (1) Frontend kiểm tra thông tin người nhận và tạo idempotency key. (2) Backend kiểm tra key và payload. (3) Trong transaction, hệ thống đọc lại giỏ/sản phẩm, từ chối mặt hàng không khả dụng hoặc đổi giá, tính tổng từ giá database, lưu snapshot mặt hàng và tạo đơn `PENDING`. (4) Request gửi lại khớp key trả về đơn đã tạo.
- **Luồng thay thế:** Giá/khả dụng thay đổi thì trả thông tin xung đột; khách kiểm tra giỏ và gửi lại sau khi xác nhận.
- **Luồng ngoại lệ:** Giỏ rỗng hoặc thông tin người nhận sai trả 400; database không hỗ trợ transaction trả 503.
- **Điều kiện sau khi hoàn tất:** Snapshot đơn được lưu; luồng đã rà soát không thu tiền và không trừ tồn kho.

#### UC-06 — Theo dõi hoặc hủy đơn hàng

- **Tác nhân chính:** Khách hàng.
- **Điều kiện tiên quyết:** Khách hàng đã đăng nhập.
- **Sự kiện kích hoạt:** Khách mở lịch sử/chi tiết đơn hoặc yêu cầu hủy.
- **Luồng thành công chính:** (1) Backend lọc lịch sử/chi tiết theo người dùng đã xác thực. (2) Chỉ hủy được đơn thuộc khách đó và đang `PENDING`. (3) Lưu người thực hiện, thời gian và lý do hủy.
- **Luồng thay thế:** Đơn ở trạng thái sau `PENDING` không thể do khách hàng hủy.
- **Luồng ngoại lệ:** Đơn không tồn tại/không thuộc người dùng được xem như không tìm thấy; xung đột chuyển trạng thái trả 409.
- **Điều kiện sau khi hoàn tất:** Khách chỉ thấy trạng thái đơn của mình; truy vấn không trả dữ liệu đơn của khách khác.

#### UC-07 — Gửi và theo dõi yêu cầu thiết kế hoa

- **Tác nhân chính:** Khách hàng. **Tác nhân hỗ trợ:** Quản trị viên.
- **Điều kiện tiên quyết:** Khách đã đăng nhập; đã chọn ít nhất một loại hoa lẻ.
- **Sự kiện kích hoạt:** Khách gửi biểu mẫu yêu cầu thiết kế.
- **Luồng thành công chính:** (1) Giao diện tải các loại hoa lẻ đang khả dụng. (2) Khách chọn số lượng và nhập thông tin người nhận, ghi chú/ngày/ảnh tùy chọn. (3) Backend kiểm tra dữ liệu, lưu snapshot tên/ảnh/đơn giá, tạo mã yêu cầu và lưu trạng thái `PENDING`. (4) Khách xem lịch sử/chi tiết yêu cầu. (5) Quản trị viên chuyển trạng thái hợp lệ hoặc từ chối kèm lý do.
- **Luồng thay thế:** Ảnh/ngày/thông tin người nhận sai bị từ chối; không thể chọn hoa đã ngừng khả dụng.
- **Luồng ngoại lệ:** Yêu cầu không thuộc khách được xem như không tìm thấy; chuyển trạng thái sai trả xung đột.
- **Điều kiện sau khi hoàn tất:** Yêu cầu là quy trình riêng, không phải đơn hàng thông thường đã thanh toán.

#### UC-08 — Sử dụng khu vực quản trị

- **Tác nhân chính:** Quản trị viên.
- **Điều kiện tiên quyết:** Tài khoản quản trị đang hoạt động và có token hợp lệ.
- **Sự kiện kích hoạt:** Quản trị viên mở khu vực quản lý hoặc gửi cập nhật.
- **Luồng thành công chính:** Quản trị viên xem bảng điều khiển; tạo/sửa danh mục và sản phẩm; xóa mềm sản phẩm; lọc và đổi trạng thái khách hàng; xem và chuyển trạng thái đơn; xử lý yêu cầu thiết kế; xem dữ liệu doanh thu đã hoàn tất.
- **Luồng thay thế:** Cập nhật sai hoặc lỗi thời hiển thị lỗi tại giao diện và cho phép tải lại/thử lại.
- **Luồng ngoại lệ:** Backend bắt buộc Bearer token và vai trò `ADMIN`; không chỉ dựa vào bảo vệ route giao diện.
- **Điều kiện sau khi hoàn tất:** Thay đổi của quản trị viên được lưu và xuất hiện trong lần đọc tiếp theo.

#### UC-09 — Dùng chat AI dành cho khách

- **Tác nhân chính:** Khách. **Hệ thống hỗ trợ:** Gemini API.
- **Điều kiện tiên quyết:** Đã có cookie phiên khách; đã cấu hình Gemini key; MongoDB lưu được transaction.
- **Sự kiện kích hoạt:** Khách mở chat và gửi tin nhắn.
- **Luồng thành công chính:** (1) Backend tạo/khôi phục hội thoại thuộc phiên. (2) Kiểm tra nội dung và sàng lọc dữ liệu cá nhân. (3) Giữ quota/giới hạn sử dụng. (4) Gửi ngữ cảnh giới hạn gần nhất và tin nhắn hiện tại đến Gemini. (5) Lưu tin nhắn khách/trợ lý bằng transaction và thiết lập thời hạn.
- **Luồng thay thế:** Trợ lý từ chối xử lý PII; hết quota hoặc nhà cung cấp lỗi thì giao diện cho phép thử lại/liên hệ cửa hàng.
- **Luồng ngoại lệ:** Phiên khác không thể truy cập hội thoại; xung đột đang xử lý/idempotency được trả về.
- **Điều kiện sau khi hoàn tất:** Hội thoại thuộc phiên khách và không kết nối với danh mục, đơn hàng hoặc hệ thống nhắn tin cửa hàng.

#### UC-10 — Xác minh email và đặt lại mật khẩu

- **Tác nhân chính:** Khách. **Hệ thống hỗ trợ:** MongoDB và dịch vụ SMTP.
- **Điều kiện tiên quyết:** Backend/database hoạt động; SMTP được cấu hình để gửi email.
- **Sự kiện kích hoạt:** Khách yêu cầu xác minh email đăng ký hoặc đặt lại mật khẩu.
- **Luồng thành công chính:** (1) Khách nhập email. (2) Backend kiểm tra email và hạn mức gửi, tạo OTP 6 chữ số rồi gửi qua SMTP. (3) Khách nhập OTP; backend kiểm tra mã, thời hạn và số lần thử. (4) Backend cấp token một lần trong 10 phút. (5) Với đăng ký, token được gửi kèm biểu mẫu hoàn tất; với đặt lại mật khẩu, token được dùng để đặt mật khẩu mới.
- **Luồng thay thế:** Email đã đăng ký không thể yêu cầu OTP đăng ký; yêu cầu đặt lại mật khẩu luôn dùng thông báo chung để không tiết lộ email có tài khoản hay không.
- **Luồng ngoại lệ:** OTP hết hạn/sai, vượt số lần thử hoặc hạn mức gửi, SMTP không khả dụng, token hết hạn/đã dùng thì thao tác bị từ chối an toàn.
- **Điều kiện sau khi hoàn tất:** Email đăng ký được đánh dấu xác minh hoặc mật khẩu khách hàng được cập nhật; OTP/token không thể tái sử dụng.

## 6. Quy tắc nghiệp vụ

| Mã | Tên quy tắc | Mô tả | Phân hệ | Nơi thực thi | Trạng thái |
|---|---|---|---|---|---|
| BR-01 | Vai trò khi tự đăng ký | Tự đăng ký luôn gán `CUSTOMER`; người đăng ký không thể tự chọn admin. | Xác thực | `authController.register`, schema `User` | Đã xác nhận/triển khai |
| BR-02 | Lưu mật khẩu | Mật khẩu được bcrypt băm trước khi lưu; không chủ đích lưu mật khẩu thuần. | Xác thực | Hook pre-save của `User` | Đã xác nhận/triển khai |
| BR-03 | Tài khoản đang hoạt động | Tài khoản ngừng hoạt động không thể xác thực hoặc dùng API được bảo vệ. | Xác thực | Middleware/controller xác thực | Đã xác nhận/triển khai |
| BR-04 | Kiểm tra vai trò phía máy chủ | Endpoint admin yêu cầu người dùng đã xác minh và có vai trò `ADMIN`; service khách hàng yêu cầu `CUSTOMER`. | Phân quyền | Middleware route | Đã xác nhận/triển khai |
| BR-05 | Cô lập dữ liệu khách hàng | Tác vụ hồ sơ/giỏ/đơn/yêu cầu thiết kế lọc theo ID chủ sở hữu đã xác thực. | Dữ liệu khách hàng | Service/controller | Đã xác nhận ở các luồng đã kiểm tra |
| BR-06 | Hiển thị sản phẩm | Danh mục công khai yêu cầu sản phẩm khả dụng và cây danh mục đang hoạt động, được phép hiển thị. | Danh mục | `productService` | Đã xác nhận/triển khai |
| BR-07 | Gỡ sản phẩm | API xóa sản phẩm thực hiện xóa mềm: chuyển availability/status sang không khả dụng và giữ document. | Danh mục | Controller sản phẩm admin | Đã xác nhận/triển khai |
| BR-08 | Giá chuẩn | Checkout lấy giá sản phẩm từ database, không tin tổng tiền client gửi. | Giỏ hàng/đơn | Transaction trong `orderService` | Đã xác nhận/triển khai |
| BR-09 | Xác nhận lại giá giỏ hàng | Mặt hàng phải được xác nhận theo giá hiện tại; giá đổi sẽ chặn checkout cho đến khi khách xác nhận. | Giỏ hàng/đơn | `cartService`, `orderService` | Đã xác nhận/triển khai |
| BR-10 | Số lượng trong giỏ | Số lượng mỗi sản phẩm là số nguyên từ 1 đến 20. | Giỏ hàng | Service và schema | Đã xác nhận/triển khai |
| BR-11 | Snapshot đơn hàng | Đơn lưu snapshot tên, đơn giá, số lượng, tổng tiền, thông tin nhận/giao và lịch sử trạng thái. | Đơn hàng | Schema/service Order | Đã xác nhận/triển khai |
| BR-12 | Idempotency của đơn | Cùng user/key và thông tin người nhận sẽ trả lại đơn cũ; dùng lại key với dữ liệu người nhận khác sẽ xung đột. | Đơn hàng | Service và partial unique index | Đã xác nhận/triển khai |
| BR-13 | Khách hủy đơn | Khách chỉ được hủy đơn của mình ở trạng thái `PENDING`. | Đơn hàng | Bộ lọc truy vấn `cancelCustomerOrder` | Đã xác nhận/triển khai |
| BR-14 | Chuyển trạng thái đơn bởi admin | Luồng tiến là `PENDING → CONFIRMED → SHIPPING → COMPLETED`; admin chỉ hủy `PENDING`/`CONFIRMED`; hủy `CONFIRMED` phải có lý do. | Đơn hàng | Controller đơn admin | Đã xác nhận/triển khai |
| BR-15 | Chuyển trạng thái yêu cầu thiết kế | `PENDING → CONFIRMED` hoặc `REJECTED`; yêu cầu đã xác nhận đi tiếp `PREPARING → SHIPPING → COMPLETED`. Từ chối phải có lý do. | Yêu cầu thiết kế | Bản đồ chuyển trạng thái service | Đã xác nhận/triển khai |
| BR-16 | Không có thanh toán trực tuyến | Code hiện tại không có bước ghi nhận/capture thanh toán hoặc collection/provider thanh toán. | Checkout/thanh toán | Chưa có phần triển khai thanh toán | Chưa triển khai; nghiệp vụ còn chờ quyết định |
| BR-17 | Trừ tồn kho | Có trường `stock` nhưng checkout không trừ tồn hoặc giữ chỗ tồn kho. | Tồn kho/đơn | Không có kiểm soát trong luồng checkout | Chưa triển khai; cần quyết định nghiệp vụ |
| BR-18 | Quyền riêng tư/khẳng định của AI | Request AI từ chối PII phát hiện được, giới hạn độ dài/ngữ cảnh và cấm chatbot tuyên bố đã tra cứu/đặt hàng/liên hệ. | AI | `aiPrivacy`, `aiChatService` | Đã xác nhận trong code; hành vi nhà cung cấp E2E chưa xác minh |
| BR-19 | Hết hạn dữ liệu AI | Cookie phiên khách và hội thoại/tin nhắn lưu khoảng 30 ngày; Mongo TTL dọn bất đồng bộ. | AI | Middleware phiên và TTL index schema | Đã xác nhận/cấu hình |
| BR-20 | Ý nghĩa doanh thu | Dashboard đếm đơn hoàn tất và cộng snapshot giá yêu cầu thiết kế hoàn tất; đây không phải bằng chứng đã thu tiền. | Báo cáo | Tổng hợp dashboard | Đã xác nhận; cần xác nhận cách hiểu kế toán |
| BR-21 | Xác minh email đăng ký | Chỉ tạo tài khoản khách sau khi email được xác minh bằng OTP và token xác minh còn hiệu lực/chưa dùng. | Xác thực | `otpService`, `authController.register` | Đã xác nhận/triển khai |
| BR-22 | Vòng đời OTP | OTP có 6 chữ số, hiệu lực 5 phút, tối đa 5 lần nhập; mã được lưu dưới dạng hash. | Xác thực | `otpService`, model `OtpCode` | Đã xác nhận/triển khai |
| BR-23 | Giới hạn gửi OTP | Chờ ít nhất 60 giây giữa hai lần gửi và tối đa 5 lần gửi mỗi giờ theo email/mục đích. | Xác thực | `otpService` | Đã xác nhận/triển khai |
| BR-24 | Token xác minh một lần | OTP hợp lệ cấp token một lần có hiệu lực 10 phút; token bị tiêu thụ khi dùng để hoàn tất thao tác. | Xác thực | `otpService`, model `OtpCode` | Đã xác nhận/triển khai |
| BR-25 | Quyền riêng tư đặt lại mật khẩu | Endpoint gửi OTP đặt lại mật khẩu không tiết lộ email có tài khoản hay không. | Xác thực | `otpService` | Đã xác nhận/triển khai |

## 7. Luồng xử lý hệ thống

### 7.1 Đăng ký và đăng nhập

```mermaid
flowchart TD
  A[Khách mở trang đăng ký/đăng nhập] --> B{Thao tác}
  B -->|Đăng ký| C[POST /api/auth/register/send-otp]
  C --> D[Nhận OTP qua email]
  D --> E[POST /api/auth/register/verify-otp]
  E --> F[Nhận verificationToken]
  F --> G[POST /api/auth/register kèm verificationToken]
  G --> H[Kiểm tra token, băm mật khẩu và tạo CUSTOMER]
  H --> I[Thông báo kết quả đăng ký]
  B -->|Khách hàng đăng nhập| H[POST /api/auth/login]
  H --> I[Xác minh bcrypt và trạng thái tài khoản]
  I --> J[Đặt cookie HTTP-only cho khách hàng]
  B -->|Admin đăng nhập| K[POST /api/v1/auth/login]
  K --> L[Trả JWT]
  L --> M[Frontend admin lưu token trong sessionStorage]
  B -->|Quên mật khẩu| N[POST /api/auth/forgot-password/send-otp]
  N --> O[Nhận và xác minh OTP]
  O --> P[POST /api/auth/forgot-password/reset]
  P --> Q[Đặt mật khẩu mới]
```

### 7.2 Checkout đơn hàng thông thường

```mermaid
flowchart TD
  A[Khách hàng cập nhật giỏ] --> B[Backend kiểm tra chủ sở hữu, số lượng, version]
  B --> C{Đã xác nhận giá và sản phẩm còn khả dụng?}
  C -->|Chưa| D[Trả thông tin mặt hàng đổi giá; khách xác nhận/điều chỉnh]
  D --> A
  C -->|Rồi| E[Gửi thông tin người nhận và Idempotency-Key]
  E --> F[Backend mở MongoDB transaction]
  F --> G[Đọc lại giỏ và giá sản phẩm]
  G --> H{Dữ liệu vẫn hợp lệ?}
  H -->|Không| D
  H -->|Có| I[Tính tổng tiền và lưu snapshot mặt hàng]
  I --> J[Tạo đơn PENDING]
  J --> K[Trả về đơn hàng]
```

### 7.3 Vòng đời đơn hàng do admin xử lý

```mermaid
stateDiagram-v2
  [*] --> PENDING
  PENDING --> CONFIRMED
  CONFIRMED --> SHIPPING
  SHIPPING --> COMPLETED
  PENDING --> CANCELLED: khách hàng hoặc admin
  CONFIRMED --> CANCELLED: admin kèm lý do
```

Luồng này không có bước thanh toán.

### 7.4 Vòng đời yêu cầu thiết kế

```mermaid
stateDiagram-v2
  [*] --> PENDING
  PENDING --> CONFIRMED
  PENDING --> REJECTED: yêu cầu lý do
  CONFIRMED --> PREPARING
  PREPARING --> SHIPPING
  SHIPPING --> COMPLETED
```

### 7.5 Chat AI

```mermaid
flowchart LR
  UI[Giao diện ChatWidget cho khách] --> Cookie[Cookie phiên khách AI]
  Cookie --> API[Express AI routes]
  API --> Validate[Kiểm tra PII/nội dung/giới hạn/quota]
  Validate --> Gemini[Gemini API qua key backend]
  Gemini --> Persist[MongoDB transaction: cặp tin nhắn]
  Persist --> UI
```

## 8. Yêu cầu phi chức năng

| Lĩnh vực | Đặc điểm đã xác nhận trong source | Mong muốn hoặc chưa xác minh |
|---|---|---|
| Bảo mật | Băm mật khẩu bcrypt; xác minh JWT; cookie khách HTTP-only; middleware phân quyền phía server; kiểm tra origin khi ghi; API key nằm trong biến môi trường backend; phát hiện PII cho AI. | Chưa kiểm thử xâm nhập độc lập, rà soát cookie khi triển khai hoặc chứng nhận bảo mật. |
| Hiệu năng | API danh mục/admin có phân trang; tìm kiếm regex escape đầu vào; một số schema dùng chọn trường và index. | Chưa có kiểm thử tải, benchmark truy vấn hoặc mục tiêu độ trễ. |
| Độ tin cậy | Checkout dùng transaction và idempotency key; giỏ dùng optimistic concurrency; kết nối DB thử lại khi lỗi DNS/mạng tạm thời. | Chưa xác minh khả năng sẵn sàng/chuyển đổi dự phòng và khôi phục backup. |
| Tính sẵn sàng | Khi chạy, ứng dụng phụ thuộc MongoDB và tùy chọn Google/Gemini. | Chưa cấu hình mục tiêu uptime hoặc giám sát production. |
| Tính dễ sử dụng | CSS có breakpoint responsive; các luồng chính có trạng thái tải/trống/lỗi/thành công; nội dung giao diện tiếng Việt. | Chưa đánh giá khả năng sử dụng đa thiết bị và accessibility. |
| Khả năng bảo trì | Tách trang/service/context frontend và route/controller/service/model backend. | API cũ và API versioned cùng tồn tại; chưa có hợp đồng OpenAPI được sinh tự động. |
| Khả năng mở rộng | Có Mongo index và phân trang; dữ liệu tách collection và snapshot nhúng khi phù hợp. | Chưa xác minh scale ngang và đồng bộ rate limit; một bộ giới hạn chạy trong bộ nhớ. |
| Tương thích | Lockfile frontend yêu cầu Node hiện đại để chạy Vite 8; ứng dụng dùng toolchain React/Vite hiện hành. | Chưa xác minh ma trận trình duyệt và tương thích môi trường hosting production. |

## 9. Ràng buộc và giả định của hệ thống

- MongoDB là bắt buộc. Checkout và lưu tin nhắn AI dùng transaction; MongoDB phải hỗ trợ transaction (replica set hoặc triển khai sharded). MongoDB local dạng standalone có thể kết nối nhưng không hoàn tất được các luồng transaction đó.
- `MONGODB_URI` và JWT secret dài ít nhất 32 byte UTF-8 là bắt buộc để backend khởi động.
- Đăng nhập Google và chat AI phụ thuộc dịch vụ ngoài cùng credential tùy chọn.
- `CLIENT_URL` phải khớp origin trình duyệt để CORS và kiểm tra origin cho request ghi hoạt động.
- Giá trị `VITE_*` được công khai trong mã build trình duyệt; không được chứa secret backend.
- Script seed xóa document trong User, Category, Product, Cart và Order trước khi nạp lại; chỉ dùng cho môi trường phát triển.
- Product/Category có cả status và availability, gồm các kiểu viết hoa/thường legacy. Một số luồng ghi admin đồng bộ các giá trị này; dữ liệu cũ cần được rà soát tính nhất quán.
- Logic checkout đã kiểm tra không dùng tồn kho Product.
- `referenceImages` được lưu thành chuỗi data URL trong document yêu cầu; tính năng đã rà soát không có tích hợp object storage riêng.
- Dự án chưa được triển khai production.

## 10. Tiêu chí nghiệm thu

Đây là các bước kiểm tra nghiệm thu đề xuất; chưa được thực hiện trong lần làm tài liệu này.

| FR | Tiêu chí nghiệm thu |
|---|---|
| FR-01 | Với dữ liệu mẫu đang hoạt động, khách mở trang chủ/danh mục và thấy danh mục còn hoạt động; sản phẩm thuộc danh mục ngừng hoạt động không xuất hiện công khai. |
| FR-02 | Request tìm/lọc/sắp xếp/phân trang trả đúng sản phẩm sau kiểm tra; sort/danh mục/page size sai trả lỗi 4xx. |
| FR-03 | Chi tiết sản phẩm công khai tải được; ID sai hoặc sản phẩm không khả dụng hiển thị trạng thái không tìm thấy. |
| FR-04 | Đăng ký hợp lệ tạo tài khoản `CUSTOMER` với bcrypt hash; email trùng và mật khẩu sai quy tắc bị từ chối. |
| FR-05 | Khách hàng/admin đang hoạt động đăng nhập được theo luồng tương ứng; tài khoản sai/ngừng hoạt động bị từ chối; đăng xuất xóa trạng thái phiên/cookie trên trình duyệt. |
| FR-06 | Khi hai Google client ID khớp nhau, credential hợp lệ đăng nhập được; credential sai bị từ chối mà không làm lộ token. |
| FR-07 | Khách hàng cập nhật được hồ sơ/mật khẩu hợp lệ của mình; không thể nhắm tới tài khoản khác bằng ID trong body. |
| FR-08 | Admin tìm và vô hiệu hóa được khách hàng; khách không gọi được endpoint admin; tài khoản ngừng hoạt động không dùng được API bảo vệ. |
| FR-09 | Admin tạo/sửa/kích hoạt/vô hiệu hóa được danh mục; tên trùng trả lỗi xung đột. |
| FR-10 | Admin tạo/sửa/xóa mềm sản phẩm; sản phẩm bị xóa ẩn khỏi trang công khai nhưng vẫn được lưu và có thể bật lại. |
| FR-11 | Giỏ nhận số lượng 1–20, từ chối version cũ và yêu cầu xác nhận lại khi giá đổi. |
| FR-12 | Checkout tự tính tổng phía server và lưu snapshot hiện tại; gửi lại idempotent không tạo trùng; giỏ có sản phẩm ngừng bán/đổi giá bị từ chối. |
| FR-13 | Khách chỉ xem đơn của mình; chỉ hủy được đơn `PENDING` thuộc mình. |
| FR-14 | Admin không bỏ qua/lùi trạng thái đơn; hủy đơn đã xác nhận phải có lý do. |
| FR-15 | Yêu cầu thiết kế hợp lệ có mã duy nhất và snapshot mặt hàng; ngày/ảnh/thông tin người nhận sai bị từ chối. |
| FR-16 | Khách chỉ xem yêu cầu của mình; admin chuyển trạng thái đúng sơ đồ và phải ghi lý do khi từ chối. |
| FR-17 | Số liệu dashboard khớp trạng thái lưu; doanh thu được ghi rõ là tổng snapshot đơn/yêu cầu hoàn tất, không phải khoản đã thu. |
| FR-18 | Phiên khách khác không đọc được hội thoại; lỗi PII/rate/quota không gọi Gemini; lỗi nhà cung cấp hiển thị an toàn. |
| FR-19 | Ở kích thước mobile/desktop, biểu mẫu/danh sách chính vẫn dùng được và trạng thái tải/trống/lỗi/thành công được hiển thị. |
| FR-20 | Email đăng ký chỉ tạo tài khoản sau xác minh OTP; OTP/token hết hạn, giới hạn gửi/thử và đặt lại mật khẩu hoạt động theo các quy tắc đã nêu. |

## 11. Ma trận truy vết yêu cầu

| Mã FR | Ca sử dụng | Quy tắc nghiệp vụ | Phân hệ | API / Thành phần | Trạng thái |
|---|---|---|---|---|---|
| FR-01 | UC-03 | BR-06 | Cửa hàng/danh mục | `HomePage`, `CatalogPage`, `/api/categories`, `/api/products` | Đã triển khai; E2E chưa xác minh |
| FR-02 | UC-03 | BR-06 | Tìm kiếm danh mục | `CatalogPage`, `publicCatalogController` | Đã triển khai; E2E chưa xác minh |
| FR-03 | UC-03 | BR-06 | Chi tiết sản phẩm | `ProductDetailPage`, `/api/products/:id` | Đã triển khai; E2E chưa xác minh |
| FR-04 | UC-01 | BR-01, BR-02 | Xác thực | `RegisterPage`, `/api/auth/register`, `User` | Đã triển khai; E2E chưa xác minh |
| FR-05 | UC-02 | BR-02, BR-03 | Xác thực/phiên | `AuthProvider`, `AdminAuthProvider`, auth routes | Đã triển khai; E2E chưa xác minh |
| FR-06 | UC-02 | BR-03 | Google auth | `GoogleAuthSection`, `googleAuthService` | Có điều kiện; luồng ngoài chưa xác minh |
| FR-07 | — | BR-05 | Tài khoản | `AccountProfilePage`, `/api/account/*` | Đã triển khai; E2E chưa xác minh |
| FR-08 | UC-08 | BR-03, BR-04 | Khách hàng admin | `CustomerManagementPage`, `/api/v1/admin/customers*` | Đã triển khai; E2E chưa xác minh |
| FR-09 | UC-08 | BR-04, BR-06 | Danh mục admin | `CategoryManagementPage`, `/api/v1/admin/categories*` | Đã triển khai; E2E chưa xác minh |
| FR-10 | UC-08 | BR-04, BR-07 | Sản phẩm admin | `ProductManagementPage`, `/api/v1/admin/products*` | Đã triển khai; E2E chưa xác minh |
| FR-11 | UC-04 | BR-05, BR-09, BR-10 | Giỏ hàng | `CartPage`, `cartService`, `/api/cart/*` | Đã triển khai; E2E chưa xác minh |
| FR-12 | UC-05 | BR-08, BR-11, BR-12 | Checkout/đơn | `CheckoutPage`, `orderService`, `POST /api/orders` | Đã triển khai; chưa có thanh toán |
| FR-13 | UC-06 | BR-05, BR-13 | Đơn khách hàng | `OrderHistoryPage`, `OrderDetailPage`, `/api/orders/*` | Đã triển khai; E2E chưa xác minh |
| FR-14 | UC-08 | BR-04, BR-14 | Đơn admin | `OrderManagementPage`, `/api/v1/admin/orders*` | Đã triển khai; E2E chưa xác minh |
| FR-15 | UC-07 | BR-05 | Yêu cầu thiết kế | `CustomFlowerOrderPage`, `/api/custom-flower-requests` | Đã triển khai; E2E chưa xác minh |
| FR-16 | UC-07, UC-08 | BR-05, BR-15 | Yêu cầu thiết kế | Route yêu cầu khách/admin | Đã triển khai; E2E chưa xác minh |
| FR-17 | UC-08 | BR-20 | Dashboard/báo cáo | `AdminDashboardPage`, `RevenueReportPage`, dashboard API | Đã triển khai; cách hiểu doanh thu còn chờ xác nhận |
| FR-18 | UC-09 | BR-18, BR-19 | Chat AI | `ChatWidget`, `/api/ai/*`, Gemini provider | Có điều kiện; provider E2E chưa xác minh |
| FR-19 | UC-01–UC-09 | — | Giao diện | React pages, shared primitives, CSS | Có mã nguồn; chưa xác minh trên thiết bị/accessibility |
| FR-20 | UC-01, UC-10 | BR-21–BR-25 | OTP email/khôi phục mật khẩu | `RegisterPage`, `ForgotPasswordPage`, `otpService`, `/api/auth/*otp*` | Đã triển khai; gửi SMTP thật chưa xác minh |

## 12. Vấn đề đã biết và yêu cầu đang chờ

### Chức năng triển khai một phần

- **Tồn kho:** Có trường `stock` và dữ liệu mẫu, nhưng biểu mẫu sản phẩm admin chưa có quy trình tồn kho đầy đủ; checkout không giữ chỗ hoặc trừ tồn.
- **Thanh toán:** Chưa có nhà cung cấp, trạng thái hoặc collection thanh toán. Đơn được tạo ở `PENDING` mà không thu tiền.
- **Khả năng thương mại của AI:** Chat chỉ trao đổi tổng quát; chưa có công cụ tra cứu danh mục/đơn, nhắn cửa hàng hoặc tạo báo giá.
- **Doanh thu:** Tổng được tính từ đơn đã hoàn tất và snapshot giá yêu cầu thiết kế; không lưu bằng chứng thanh toán.
- **Google OAuth:** Có tích hợp trong source nhưng cần cấu hình và credential thật; chưa kiểm thử với nhà cung cấp trong lần rà soát.

### Điểm chưa nhất quán về kỹ thuật / chưa xác minh

- Xác thực khách bằng cookie và admin bằng Bearer token cùng tồn tại; dự án có cả nhóm route `/api/*` và `/api/v1/*`, với cấu trúc phản hồi khác nhau.
- `Product` có cả `status` và `availability`; `Category.status` chấp nhận kiểu viết hoa legacy. Quy tắc hiển thị công khai kiểm tra trạng thái sản phẩm và danh mục.
- Schema Order/item cho phép một số trường snapshot người nhận không bắt buộc, trong khi service checkout yêu cầu chúng. Validation trong service là quy tắc thực tế của luồng.
- Transaction Mongoose cần topology MongoDB hỗ trợ; MongoDB standalone local không tương đương Atlas/replica set.
- Có mã kiểm thử tự động nhưng chưa chạy trong lần rà soát; không khẳng định kết quả E2E hoặc coverage.
- Chưa xác minh kết nối runtime tới MongoDB đã cấu hình và dịch vụ Google/Gemini bên ngoài.

### Chưa triển khai / đang chờ quyết định

- Thanh toán trực tuyến và hoàn tiền.
- Chính sách tồn kho (trừ tồn, giữ chỗ, xử lý bán vượt tồn).
- Snapshot giá yêu cầu thiết kế là báo giá hay chỉ mang tính tham khảo.
- Tích hợp vận chuyển và thông báo.
- Hosting production, lưu trữ media bền vững, giám sát, backup và quy trình khôi phục.
