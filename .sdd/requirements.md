# Bloomify – Yêu cầu chung

**Loại tài liệu:** Tài liệu yêu cầu sản phẩm (PRD)  
**Trạng thái:** Bản nền để nhóm xác nhận  
**Công nghệ hiện tại:** React/Vite, Node.js/Express, MongoDB/Mongoose

## 1. Mục tiêu và bối cảnh

Bloomify là website bán hoa trực tuyến. Khách hàng hiện thường cần đến cửa hàng hoặc liên hệ riêng để xem mẫu, hỏi giá và chọn hoa. Bloomify tập trung thông tin sản phẩm vào catalog trực tuyến để khách tìm kiếm, xem chi tiết, đặt hàng và theo dõi tiến độ. Admin sử dụng khu vực quản trị để duy trì catalog, tồn kho, tài khoản khách và đơn hàng.

Mục tiêu là cung cấp hành trình mua hoa dễ hiểu từ lúc khám phá sản phẩm đến khi đặt hàng, đồng thời giúp cửa hàng quản lý thông tin sản phẩm và đơn hàng tập trung.

## 2. Người dùng và vai trò

- **Visitor (khách truy cập):** Chưa đăng nhập; được xem catalog, tìm kiếm/lọc và xem chi tiết sản phẩm.
- **Customer (khách hàng):** Đăng ký/đăng nhập, quản lý giỏ, đặt hàng và xem các đơn thuộc tài khoản của mình.
- **Admin (quản trị viên):** Quản lý danh mục/sản phẩm, tồn kho, xem/cập nhật đơn và tra cứu tài khoản khách.

Backend phải kiểm tra quyền. Ẩn trang hoặc nút ở Frontend không thay thế cho việc phân quyền API.

## 3. Phạm vi

### Trong phạm vi

- Nền tảng ứng dụng, kết nối MongoDB, các model và dữ liệu mẫu phục vụ phát triển.
- Đăng ký, đăng nhập, JWT và phân quyền Customer/Admin.
- Catalog công khai: xem sản phẩm, tìm theo tên, lọc theo danh mục, sắp xếp giá và xem chi tiết.
- Admin tạo/xem/sửa/ngừng sử dụng danh mục và sản phẩm.
- Customer quản lý giỏ, checkout bằng thông tin giao hàng và xem đơn/trạng thái của mình.
- Dashboard Admin cơ bản, điều chỉnh tồn kho, quản lý trạng thái đơn, tra cứu/quản lý tài khoản khách.
- Giao diện web thích ứng trên máy tính, máy tính bảng và điện thoại.

### Ngoài phạm vi hoặc chưa được xác nhận

- Thanh toán trực tuyến, COD, hoàn tiền, thuế, phí giao hàng và mã giảm giá.
- Thông báo email/SMS/push, xác thực email, quên mật khẩu và Google OAuth.
- Đánh giá sản phẩm, danh sách yêu thích, nhà cung cấp, nhập hàng tự động và nhiều chi nhánh kho.
- Cam kết thời gian giao, nguồn gốc hoa, cam kết độ tươi hoặc khu vực phục vụ cụ thể.

## 4. Yêu cầu chức năng

### Xác thực

- **FR-01:** Khách truy cập đăng ký Customer bằng họ tên, email và mật khẩu; email không được trùng.
- **FR-02:** Người dùng đăng nhập bằng thông tin hợp lệ, nhận phiên xác thực JWT và có thể đăng xuất.
- **FR-03:** Hệ thống phân quyền Customer/Admin; Customer không được truy cập chức năng Admin và đăng ký công khai không được cấp role Admin.

### Catalog sản phẩm

- **FR-04:** Visitor/Customer xem danh sách sản phẩm đang kinh doanh với tên, hình ảnh và giá.
- **FR-05:** Người dùng tìm sản phẩm theo toàn bộ hoặc một phần tên.
- **FR-06:** Người dùng lọc sản phẩm theo danh mục.
- **FR-07:** Người dùng sắp xếp sản phẩm theo giá tăng dần hoặc giảm dần.
- **FR-08:** Trang chi tiết hiển thị mô tả, giá, hình ảnh, danh mục và tình trạng tồn kho.

### Giỏ hàng

- **FR-09:** Customer thêm sản phẩm còn khả dụng vào giỏ hàng.
- **FR-10:** Customer thay đổi số lượng trong giỏ; số lượng phải là số nguyên dương và không vượt tồn kho khả dụng.
- **FR-11:** Customer xóa sản phẩm khỏi giỏ và xem tạm tính/tổng tiền hàng.

### Đơn hàng

- **FR-12:** Customer xác nhận đặt hàng với thông tin người nhận và địa chỉ giao hàng; hệ thống kiểm tra lại giá và tồn kho.
- **FR-13:** Customer xem danh sách, chi tiết và trạng thái các đơn thuộc tài khoản của mình.

### Quản trị

- **FR-14:** Admin tạo, xem, sửa và ngừng kinh doanh sản phẩm; dữ liệu gồm tên, mô tả, giá, ảnh, danh mục và tồn kho ban đầu.
- **FR-15:** Admin tạo, xem, sửa và ngừng sử dụng danh mục mà không làm mất liên kết của sản phẩm đang tham chiếu.
- **FR-16:** Admin tra cứu thông tin cơ bản và quản lý trạng thái tài khoản khách theo chính sách đã thống nhất; không xem thông tin xác thực.
- **FR-17:** Admin xem danh sách/chi tiết đơn và cập nhật trạng thái theo luồng `PENDING → CONFIRMED → SHIPPING → COMPLETED`; trạng thái `CANCELLED` tuân theo quy tắc hủy do nhóm xác nhận.
- **FR-18:** Dashboard Admin cung cấp lối tắt và số liệu tổng quan đã thống nhất về sản phẩm, tồn kho, đơn hàng và khách hàng.

### Nền tảng

- **FR-19:** Backend khởi động, kết nối MongoDB, cung cấp endpoint kiểm tra trạng thái và có dữ liệu mẫu phục vụ phát triển các model chính.

## 5. Yêu cầu phi chức năng

- **NFR-01 – Bảo mật:** Băm password bằng bcryptjs; bảo vệ API bằng JWT; kiểm tra quyền và quyền sở hữu dữ liệu ở Backend.
- **NFR-02 – Kiểm tra dữ liệu:** Kiểm tra input tại Backend; giá/tồn kho không âm, số lượng là số nguyên dương, tham chiếu dữ liệu phải hợp lệ.
- **NFR-03 – Toàn vẹn dữ liệu:** Kiểm tra lại giá/tồn kho khi đặt; snapshot đơn giữ nguyên sau khi catalog thay đổi; không tạo đơn trùng khi gửi lặp.
- **NFR-04 – Riêng tư:** Không trả password/hash/secret/token nhạy cảm; Customer không thể đọc dữ liệu của Customer khác.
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

## 7. Các lát cắt và thứ tự phụ thuộc

Mỗi lát cắt gồm phần Backend/API/model cần thiết, giao diện Frontend, tích hợp và tiêu chí nghiệm thu.

| Lát cắt | Phạm vi | Phụ thuộc |
|---|---|---|
| `00-foundation` | Khởi tạo, DB, model, seed, quy ước API, health check | — |
| `01-auth` | Đăng ký, đăng nhập, JWT, phân quyền | `00-foundation` |
| `02-catalog` | Duyệt/tìm/lọc/sắp xếp/xem chi tiết công khai | `00-foundation` |
| `03-admin-category` | CRUD danh mục | `00-foundation`; có thể song song với `02-catalog` |
| `04-admin-product` | CRUD sản phẩm | `03-admin-category` |
| `05-cart` | Giỏ hàng Customer | `01-auth`, `02-catalog` |
| `06-order` | Checkout, tạo đơn, lịch sử đơn của tôi | `05-cart` |
| `07-admin-order-user` | Dashboard, tồn kho, xử lý đơn, quản lý khách | `06-order`; sử dụng auth/Admin từ `01-auth` |

`00-foundation` đã có một phần khởi tạo, model và seed trong repository; cần đối chiếu checklist trước khi đánh dấu hoàn tất. Phân công thành viên là cách chia nhân lực; các lát cắt là cách tổ chức spec/plan/tasks và nghiệm thu.

## 8. Giả định và quyết định còn mở

- Khách chưa đăng nhập được duyệt catalog; giỏ hàng yêu cầu đăng nhập.
- JWT là cơ chế xác thực dự kiến; vị trí lưu token, thời hạn, refresh và CSRF cần được chốt trong `01-auth`.
- Thời điểm giữ/trừ tồn kho khi checkout hoặc khi Admin xác nhận, và việc hoàn tồn khi hủy, cần chốt giữa `06-order` và `07-admin-order-user`.
- COD hay phương thức thanh toán khác chưa được xác nhận.
- Khi xóa danh mục đang được dùng, cần chặn hoặc yêu cầu chuyển sản phẩm trước; mặc định phải bảo toàn liên kết.
- Hình ảnh sản phẩm hiện lưu dưới dạng URL; quy trình upload file chưa được xác nhận.
- Việc Customer tự hủy đơn và trạng thái nào cho phép hủy cần được quyết định.
- Quản lý khách hàng ưu tiên khóa/mở tài khoản thay vì xóa vật lý; cần xác nhận chính sách.
- Ngưỡng tồn thấp, số liệu Dashboard, phân trang và định dạng tiền tệ cần được thống nhất.
- Nhóm chưa cung cấp hạn chót và mục tiêu hiệu năng định lượng.

## 9. Thuật ngữ

- **Visitor:** Người chưa đăng nhập.
- **Customer:** Người mua có tài khoản, role `CUSTOMER`.
- **Admin:** Người vận hành cửa hàng, role `ADMIN`.
- **Catalog:** Danh sách sản phẩm và danh mục được phép hiển thị cho khách.
- **Snapshot đơn hàng:** Tên/giá/số lượng sản phẩm được lưu theo dữ liệu tại thời điểm đặt.
- **Vertical slice (lát cắt dọc):** Một feature bao gồm Frontend, API/Backend, dữ liệu và nghiệm thu.

## 10. Liên kết đặc tả

Yêu cầu chung được phân rã thành tám lát cắt trong `.sdd/features/`. Mỗi lát cắt có một `spec.md`; sau khi spec được xác nhận, bổ sung `plan.md` và `tasks.md` trong cùng thư mục.

