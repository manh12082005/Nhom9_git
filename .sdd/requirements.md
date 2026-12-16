# Bloomify – Yêu cầu chung

**Loại tài liệu:** Tài liệu yêu cầu sản phẩm (PRD)  
**Trạng thái:** Bản nền để nhóm xác nhận  
**Công nghệ hiện tại:** React/Vite, Node.js/Express, MongoDB/Mongoose

## 1. Mục tiêu và bối cảnh

Bloomify là website bán hoa trực tuyến. Khách hàng hiện thường cần đến cửa hàng hoặc liên hệ riêng để xem mẫu, hỏi giá và chọn hoa. Bloomify tập trung thông tin sản phẩm vào catalog trực tuyến để khách tìm kiếm, xem chi tiết, đặt hàng và theo dõi tiến độ. Admin sử dụng khu vực quản trị để duy trì catalog, trạng thái khả dụng của hoa, tài khoản khách và đơn hàng.

Mục tiêu là cung cấp hành trình mua hoa dễ hiểu từ lúc khám phá sản phẩm đến khi đặt hàng, đồng thời giúp cửa hàng quản lý thông tin sản phẩm và đơn hàng tập trung.

## 2. Người dùng và vai trò

- **Visitor (khách truy cập):** Chưa đăng nhập; được xem catalog, tìm kiếm/lọc và xem chi tiết sản phẩm.
- **Customer (khách hàng):** Đăng ký/đăng nhập, quản lý giỏ, đặt hàng và xem các đơn thuộc tài khoản của mình.
- **Admin (quản trị viên):** Quản lý danh mục/sản phẩm và trạng thái khả dụng của hoa, xem/cập nhật đơn và tra cứu tài khoản khách.

Backend phải kiểm tra quyền. Ẩn trang hoặc nút ở Frontend không thay thế cho việc phân quyền API.

## 3. Phạm vi

### Trong phạm vi

- Nền tảng ứng dụng, kết nối MongoDB, các model và dữ liệu mẫu phục vụ phát triển.
- Đăng ký, đăng nhập, JWT và phân quyền Customer/Admin.
- Xác minh email bằng mã OTP khi đăng ký tài khoản Customer và khôi phục mật khẩu (Quên mật khẩu) qua OTP Email.
- Đăng ký và đăng nhập Customer bằng Google OAuth (tự động đồng bộ tài khoản cũ khi đã xác minh email).
- Catalog công khai: xem sản phẩm, tìm theo tên, lọc theo danh mục, sắp xếp giá và xem chi tiết.
- Admin tạo/xem/sửa/ngừng sử dụng danh mục và sản phẩm.
- Customer quản lý giỏ, checkout bằng thông tin giao hàng, xem đơn/trạng thái và quản lý hồ sơ cá nhân (thông tin giao hàng mặc định, đổi mật khẩu).
- Dashboard Admin cơ bản, quản lý trạng thái khả dụng của hoa, quản lý trạng thái đơn, tra cứu/quản lý tài khoản khách.
- Giao diện web thích ứng trên máy tính, máy tính bảng và điện thoại.

### Ngoài phạm vi hoặc chưa được xác nhận

- Thanh toán trực tuyến, COD, hoàn tiền, thuế, phí giao hàng và mã giảm giá.
- Thông báo SMS/push, email marketing/đơn hàng, và OAuth nhà cung cấp khác (Facebook, Apple).
- Đánh giá sản phẩm, danh sách yêu thích, nhà cung cấp, nhập hàng tự động và nhiều chi nhánh kho.
- Cam kết thời gian giao, nguồn gốc hoa, cam kết độ tươi hoặc khu vực phục vụ cụ thể.

## 4. Yêu cầu chức năng

### Xác thực

- **FR-01:** Khách truy cập đăng ký Customer bằng họ tên, email và mật khẩu; email không được trùng.
- **FR-02:** Người dùng đăng nhập bằng thông tin hợp lệ, nhận phiên xác thực JWT và có thể đăng xuất.
- **FR-03:** Hệ thống phân quyền Customer/Admin; Customer không được truy cập chức năng Admin và đăng ký công khai không được cấp role Admin.
- **FR-19:** Khách truy cập đăng ký tài khoản Customer bằng Google (Google xác minh quyền sở hữu email `email_verified = true`); hệ thống tạo Customer với `emailVerified = true` mà không cần mật khẩu.
- **FR-20:** Customer đăng nhập bằng Google nhận phiên JWT `HttpOnly`; tài khoản email/mật khẩu cũ cùng email được tự động đồng bộ `googleId` và đặt `emailVerified = true`; tài khoản chưa tồn tại ở luồng đăng nhập chuyển sang trang đăng ký với Gmail điền sẵn; tài khoản `ADMIN` không được đăng nhập bằng Google.
- **FR-22:** Khách truy cập đăng ký tài khoản Customer phải xác minh quyền sở hữu email hợp lệ qua mã OTP 6 chữ số gửi qua email (3 bước: nhập email & gửi OTP → xác minh OTP → nhập họ tên, số điện thoại tùy chọn, mật khẩu và tạo tài khoản); tài khoản tạo thành công có `role = CUSTOMER` và `emailVerified = true`.
- **FR-23:** Customer quên mật khẩu có thể yêu cầu mã OTP gửi qua email đã đăng ký, xác minh mã OTP và đặt mật khẩu mới (bao gồm tài khoản Customer chỉ đăng nhập Google muốn thiết lập thêm mật khẩu); endpoint gửi OTP luôn trả thông báo trung tính HTTP `200` chống dò email; tài khoản `ADMIN` bị chặn dùng luồng quên mật khẩu OTP công khai.

### Catalog sản phẩm

- **FR-04:** Visitor/Customer xem danh sách hoa đang khả dụng với tên, hình ảnh và giá. Hoa không khả dụng không xuất hiện trong catalog khách hàng.
- **FR-05:** Người dùng tìm sản phẩm theo toàn bộ hoặc một phần tên.
- **FR-06:** Người dùng lọc sản phẩm theo danh mục.
- **FR-07:** Người dùng sắp xếp sản phẩm theo giá tăng dần hoặc giảm dần.
- **FR-08:** Trang chi tiết hoa đang khả dụng hiển thị mô tả, giá, hình ảnh và danh mục.

### Giỏ hàng

- **FR-09:** Customer chỉ thêm hoa đang khả dụng vào giỏ hàng.
- **FR-10:** Bloomify quản lý trạng thái kinh doanh, không quản lý tồn kho theo số lượng.
  - Admin đặt thủ công `Available`/`Unavailable`; trạng thái không biểu thị số hoa còn trong kho.
  - Mỗi dòng giỏ có số lượng nguyên dương từ 1 đến N. N đề xuất là 20 hoặc 50 sản phẩm mỗi dòng và cần nhóm xác nhận; giới hạn này chống nhập sai/đơn ảo, không liên quan tồn kho.
  - Chỉ hoa `Available` mới được thêm vào giỏ.
  - Nếu hoa chuyển sang `Unavailable` sau khi đã vào giỏ, giỏ vẫn hiển thị dòng với nhãn “Hiện không có sẵn”. Checkout bị chặn cho đến khi Customer xóa dòng đó.
  - Backend kiểm tra lại trạng thái ở thời điểm Customer bấm đặt hàng. Sau khi đơn tạo thành công, trạng thái hoa thay đổi về sau không ảnh hưởng đơn.
- **FR-11:** Customer xóa sản phẩm khỏi giỏ và xem tạm tính/tổng tiền hàng.

### Đơn hàng

- **FR-12:** Customer xác nhận đặt hàng với thông tin người nhận, địa chỉ giao hàng và ghi chú tùy chọn cho cửa hàng (tối đa 500 ký tự); hệ thống kiểm tra lại giá và trạng thái khả dụng của từng hoa.
- **FR-13:** Customer xem danh sách, chi tiết và trạng thái các đơn thuộc tài khoản của mình.

### Hồ sơ khách hàng

- **FR-21:** Customer xem và cập nhật thông tin cá nhân của chính mình (`fullName`, `phone`, `address`), đổi mật khẩu (với tài khoản có mật khẩu) và tự động điền sẵn thông tin giao hàng vào trang checkout từ hồ sơ. Email và vai trò không thể tự thay đổi qua hồ sơ.

### Quản trị

- **FR-14:** Admin tạo, xem, sửa và ngừng kinh doanh sản phẩm; dữ liệu gồm tên, mô tả, giá, ảnh, danh mục và trạng thái khả dụng (`Available`/`Unavailable`). Admin xem được cả hai trạng thái và chủ động thay đổi trạng thái; chỉ hoa `Available` xuất hiện trong catalog khách hàng.
- **FR-15:** Danh mục có trạng thái `Active`/`Inactive`.
  - Admin ngừng sử dụng bằng cách chuyển sang `Inactive`; không xóa vật lý và giữ nguyên liên kết `category_id` của sản phẩm.
  - Admin vẫn xem và sửa được sản phẩm thuộc danh mục `Inactive`, nhưng không tạo sản phẩm mới vào danh mục đó.
  - Danh mục `Inactive` không xuất hiện trong bộ lọc; chuyển lại `Active` khôi phục hành vi hiển thị theo chính sách đã chọn.
  - Sản phẩm `Available` thuộc danh mục `Inactive` vẫn hiện trong catalog tổng/tìm kiếm; danh mục `Inactive` bị bỏ khỏi bộ lọc (đã chốt phương án A).
- **FR-16:** Admin tra cứu thông tin cơ bản và chuyển trạng thái Customer `ACTIVE`/`INACTIVE`; tài khoản `INACTIVE` bị từ chối login và API ngay, kể cả khi JWT cũ còn hạn. Không xem thông tin xác thực.
- **FR-17 [UPDATED — 2026-12-16]:** Admin xem danh sách/chi tiết đơn và cập nhật trạng thái theo luồng một chiều `PENDING → CONFIRMED → SHIPPING → COMPLETED`; Customer chủ đơn có thể xác nhận nhận hàng để chuyển `SHIPPING → COMPLETED`; `COMPLETED` và `CANCELLED` là trạng thái cuối, không chuyển ngược. Quy tắc hủy:
  - `PENDING`: Customer và Admin được hủy.
  - `CONFIRMED`: Customer không được hủy và cần liên hệ cửa hàng; Admin được hủy và phải nhập lý do.
  - `SHIPPING`: Customer và Admin đều không được hủy. Customer là chủ đơn có thể xác nhận đã nhận hàng để chuyển `SHIPPING → COMPLETED`. Việc mở quyền Admin hủy `SHIPPING` được **DEFERRED**, chờ quyết định sau; giữ hành vi hiện tại, không tự đổi trạng thái hoặc quy trình vận chuyển.
  - `COMPLETED`: Customer và Admin không được hủy.
  - Mọi thao tác hủy ghi nhận lý do, người hủy và thời điểm; lý do bắt buộc khi Admin hủy đơn `CONFIRMED`. `CANCELLED` là trạng thái cuối. Chỉ chuyển sang trạng thái kế tiếp trong luồng; không cho chuyển ngược. Nếu Admin thao tác nhầm, tạo đơn mới, không đảo trạng thái. Nhánh hủy là `PENDING/CONFIRMED → CANCELLED` theo quyền ở trên.
- **FR-18 [ACCEPTED — 2026-12-15]:** Dashboard Admin cung cấp lối tắt và các thống kê vận hành đã xác định:
  1. Tổng sản phẩm `Available` và `Unavailable`.
  2. Số đơn theo từng trạng thái: `PENDING`, `CONFIRMED`, `SHIPPING`, `COMPLETED`, `CANCELLED`.
  3. Số tài khoản khách đang hoạt động và bị vô hiệu hóa.
  4. Tổng doanh thu gồm (a) `Order.totalAmount` snapshot của Order `COMPLETED` (đã giao), cộng (b) giá trị tạm tính snapshot của CustomFlowerRequest `COMPLETED`, tính bằng tổng `unitPrice × quantity` của các item. Không cộng Order chưa giao/đã hủy hoặc yêu cầu hoa chưa hoàn tất/từ chối; không đọc Product catalog để tính lại.
  Doanh thu là tổng lũy kế, không phân kỳ thời gian. Phần CustomFlowerRequest là giá trị tạm tính tại lúc gửi yêu cầu; không trừ phí/hoàn tiền hoặc suy diễn khoản thanh toán vì các dữ liệu đó chưa có.

## 5. Yêu cầu phi chức năng

- **NFR-01 – Bảo mật [ACCEPTED]:** Băm password bằng bcryptjs; mọi API Admin bắt buộc kiểm tra role `ADMIN` ở Backend; Customer chỉ truy cập dữ liệu thuộc quyền sở hữu của mình. Frontend guard không thay thế authorization ở Backend.
- **NFR-02 – Kiểm tra dữ liệu:** Kiểm tra input tại Backend; giá không âm, trạng thái khả dụng thuộc `Available`/`Unavailable`, số lượng mỗi dòng giỏ là số nguyên từ 1 đến N sau khi N được xác nhận, tham chiếu dữ liệu phải hợp lệ.
- **NFR-03 – Toàn vẹn dữ liệu [ACCEPTED]:** Backend kiểm tra lại giá và trạng thái khả dụng khi đặt; không tạo đơn nếu có dòng `Unavailable`; snapshot tên/giá/số lượng của đơn giữ nguyên sau khi catalog thay đổi; không tạo đơn trùng khi gửi lặp.
- **NFR-04 – Riêng tư [ACCEPTED]:** Không trả password, passwordHash, accessToken, refreshToken, resetToken, secret hoặc thông tin xác thực khác; Customer không thể đọc dữ liệu của Customer khác. API quản trị Customer chỉ trả allowlist tối thiểu đã ghi trong spec Admin Customer.
- **NFR-05 – Thích ứng màn hình:** Các luồng cốt lõi sử dụng được trên máy tính, máy tính bảng và điện thoại; nhóm sẽ thống nhất viewport cụ thể khi thiết kế.
- **NFR-06 – Khả năng tiếp cận:** Điều khiển chính hỗ trợ bàn phím; trạng thái có nhãn chữ; form có nhãn và lỗi dễ hiểu; ảnh nội dung có alt phù hợp.
- **NFR-07 – Độ tin cậy:** Xử lý rõ trạng thái đang tải, rỗng, dữ liệu không hợp lệ, không đủ quyền, không tìm thấy và lỗi máy chủ.
- **NFR-08 – Hiệu năng:** Chưa thống nhất ngưỡng định lượng; mỗi plan cần đặt mục tiêu phù hợp với phạm vi feature, bộ dữ liệu và môi trường demo.

## 6. Ràng buộc kỹ thuật và nhóm

- Frontend: React với Vite, React Router DOM, Axios và Bootstrap.
- Backend: Node.js/Express; Backend hiện dùng CommonJS.
- Database: MongoDB qua Mongoose; các collection liên kết bằng ObjectId reference.
- Model hiện có: User, Category, Product, Cart, Order.
- Phát triển/tích hợp Frontend và Backend theo từng lát cắt dọc có thể nghiệm thu; không chờ làm xong toàn bộ Backend mới nối Frontend.
- Quy ước code và quy trình nhóm được ghi trong `.sdd/constitution.md`.

## 7. Features and dependency order

Each feature is a vertical scope covering the required Backend/API/model, Frontend, integration, and acceptance criteria. See the [feature index](features/README.md) for the individual specifications.

| Feature | Scope | Dependencies |
|---|---|---|
| `feat-auth-register` | Customer registration | — |
| `feat-auth-session` | Login, JWT session, logout | Registration contract |
| `feat-auth-access-control` | Customer/Admin authorization | Session |
| `feat-auth-google` | Customer Google Sign-Up / Sign-In & automatic account sync | Registration, session, access control |
| `feat-auth-otp` | Email OTP verification for registration and forgot-password reset | Registration, session, access control, Google auth |
| `feat-catalog-browsing` | Public catalog and product detail | Product availability contract |
| `feat-catalog-search-filter-sort` | Search, category filter, price sorting | Catalog browsing |
| `feat-customer-cart` | Customer cart | Auth, catalog |
| `feat-customer-order` | Checkout and customer order history | Cart |
| `feat-customer-profile` | Customer account profile, password change & checkout prefill | Auth session, access control, Google auth |
| `feat-customer-custom-flower-order` | Custom flower request and status tracking | Customer auth, Admin access, Product classification |
| `feat-admin-category-management` | Category management | Admin access; can progress alongside catalog |
| `feat-admin-product-management` | Product CRUD and availability | Category management |
| `feat-admin-customer-management` | Customer account management | Admin access |
| `feat-admin-order-management` | Admin order processing | Customer orders, Admin access |
| `feat-admin-dashboard` | Dashboard metrics and shortcuts | Admin product/customer/order data |

Project setup, database connection, shared models, and seed data are shared foundations rather than a separate feature. Feature ownership is a documentation and delivery boundary, not a team assignment.

## 8. Giả định và quyết định còn mở

- Khách chưa đăng nhập được duyệt catalog; giỏ hàng yêu cầu đăng nhập.
- JWT dùng header Bearer, lưu trong `sessionStorage`, hết hạn sau 8 giờ; không có refresh token hoặc cookie nên không dùng cookie-based CSRF flow. Logout xóa token phía client; server-side revoke chưa có.
- Bloomify không quản lý tồn kho theo số lượng; trạng thái kinh doanh do Admin điều khiển.
- **[Cần xác nhận – FR-10]** Chọn giới hạn tối đa N cho mỗi dòng giỏ: N = 20 hoặc N = 50. Giới hạn này chỉ chống nhập sai/đơn ảo, không đại diện tồn kho.
- COD hay phương thức thanh toán khác chưa được xác nhận.
- Danh mục `Inactive` không bị xóa vật lý; liên kết sản phẩm được giữ.
- **FR-15 catalog policy (RESOLVED — A):** sản phẩm `Available` thuộc danh mục `Inactive` vẫn hiện trong catalog tổng/tìm kiếm; danh mục `Inactive` bị bỏ khỏi bộ lọc.
- Hình ảnh sản phẩm hiện lưu dưới dạng URL; quy trình upload file chưa được xác nhận.
- Chính sách FR-16 đã được xác nhận: dùng `ACTIVE`/`INACTIVE`; `INACTIVE` chặn login/API ngay; không xóa Customer vật lý.
- **FR-17 [DEFERRED — 2026-12-15]:** Không cho Admin hủy đơn `SHIPPING`; hành vi hiện tại được giữ nguyên. Mọi mở rộng cần quyết định mới về vận chuyển và audit.
- **FR-18 doanh thu [ACCEPTED — 2026-12-15]:** Tổng lũy kế gồm Order `COMPLETED` theo `totalAmount` snapshot và CustomFlowerRequest `COMPLETED` theo tổng `unitPrice × quantity` snapshot. Phần yêu cầu hoa là giá trị tạm tính; không tính lại từ catalog, không cộng bản ghi chưa hoàn tất, không suy diễn phí/hoàn tiền.
- Phân trang và định dạng tiền tệ cần được thống nhất.
- Nhóm chưa cung cấp hạn chót và mục tiêu hiệu năng định lượng.

## 9. Thuật ngữ

- **Visitor:** Người chưa đăng nhập.
- **Customer:** Người mua có tài khoản, role `CUSTOMER`.
- **Admin:** Người vận hành cửa hàng, role `ADMIN`.
- **Catalog:** Danh sách sản phẩm và danh mục được phép hiển thị cho khách.
- **Snapshot đơn hàng:** Tên/giá/số lượng sản phẩm được lưu theo dữ liệu tại thời điểm đặt.
- **Vertical slice (lát cắt dọc):** Một feature bao gồm Frontend, API/Backend, dữ liệu và nghiệm thu.

## 10. Liên kết đặc tả

Yêu cầu chung được phân rã thành 13 feature trong `.sdd/features/`. Mỗi feature có một `spec.md`; sau khi spec được xác nhận, bổ sung `plan.md` và `tasks.md` trong cùng thư mục.
