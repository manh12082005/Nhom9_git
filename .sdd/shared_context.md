# Bloomify – Bối cảnh dự án

Bloomify là website bán hoa trực tuyến. Repository gồm Frontend React và Backend Node.js/Express kết nối MongoDB qua Mongoose.

## Thông tin hiện có trong repository

- Frontend: React 19, Vite, React Router DOM, Axios và Bootstrap.
- Backend: Node.js, Express 5, CommonJS, Mongoose, dotenv, cors, bcryptjs và jsonwebtoken.
- Database: MongoDB. Các Mongoose model hiện có: `User`, `Category`, `Product`, `Cart`, `Order`.
- Role trong `User`: `CUSTOMER`, `ADMIN`. Password được băm bằng bcryptjs trong model.
- Trường của Product: name, description, price, image, stock, category.
- Cart gắn với một user và chứa các item gồm product/quantity.
- Order lưu user, snapshot từng item (name, price, quantity), total amount, shipping address và status (`PENDING`, `CONFIRMED`, `SHIPPING`, `COMPLETED`, `CANCELLED`).
- Backend hiện có `config` (`db.js`, `env.js`), `models`, `middlewares` (`authMiddleware.js`), `controllers` (`authController.js`), `routes` (`authRoutes.js`), `seed.js`, `server.js`; đã có các endpoint `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` (JWT `HS256` lưu trong cookie `HttpOnly`) cùng lớp phân quyền `authenticate`, `requireRole`, `verifyOrigin` (CSRF) và ownership helpers (`isOwner`, `assertOwnership`, `findOwnedResource`) với chuẩn lỗi `{ message, error: { code } }`.
- `frontend/src/App.jsx` đã bọc `AuthProvider` và cấu hình `BrowserRouter` với `/`, `/account` (bảo vệ role `CUSTOMER`), `/admin` (bảo vệ role `ADMIN`), `/login` (`LoginPage`), `/register` (`RegisterPage`), `ProtectedRoute` và `ForbiddenPage` (`403`); các luồng bán hàng và quản trị nghiệp vụ chưa hoàn thiện.

## Cấu trúc feature nghiệp vụ

Dự án được tổ chức thành 12 feature trong bốn domain tại `.sdd/features/`: `auth` (đăng ký, phiên, phân quyền), `catalog` (duyệt và tìm/lọc/sắp xếp), `customer` (giỏ và đơn hàng), và `admin` (danh mục, sản phẩm, khách hàng, đơn hàng, dashboard). Mỗi feature có spec riêng; xem `.sdd/features/README.md` để biết thứ tự phụ thuộc.

Các feature liên kết với nhau: hoa có trạng thái khả dụng do Admin đặt được hiển thị trong catalog; hoa khách chọn được đưa vào giỏ và lưu thành snapshot khi checkout; Admin xử lý đơn; khách xem trạng thái mới nhất. Nghiệp vụ không dùng số lượng tồn kho.

Catalog search/filter/sort đã triển khai: tìm theo tên không phân biệt hoa
thường, lọc category, sắp xếp giá và phân trang server-side 12 sản phẩm/trang
qua `GET /api/products`.

Customer Cart đã triển khai qua `/api/cart`, dùng server-side ownership,
quantity 1..20, `reviewedPrice`/price confirmation và optimistic concurrency.
Frontend có Cart page, header count và add-to-cart từ Product detail.
`feat-customer-order` đã có checkout với Order snapshot/idempotency/transaction,
history và detail; backend 34/34 tests, frontend lint + 37/37 tests và
production build đều đạt. HTTP integration acceptance và tích hợp Admin order
status còn tồn đọng; không xem feature đã nghiệm thu hoàn toàn.

## Nguyên tắc làm việc

- Coi mã nguồn và package manifest là nguồn đúng về hành vi đã triển khai.
- Phân biệt rõ chức năng hiện có với yêu cầu dự kiến trong spec.
- Không tự thêm nhà cung cấp thanh toán, phí giao hàng, khuyến mãi, kênh thông báo hoặc chính sách xác thực chưa được nhóm xác nhận.
- Giữ hợp đồng API và dữ liệu nhất quán giữa các feature.
- Quy ước đặt tên và tổ chức code được ghi trong `.sdd/constraints/coding-conventions.md`; layer chỉ được mô tả là hiện có sau khi xác minh trong repo.
- Nghiệp vụ yêu cầu quản lý trạng thái hoa `Available`/`Unavailable` do Admin đặt, không quản lý tồn kho theo số lượng. Product model trong code hiện còn trường `stock`; cần có quyết định/migration trong plan trước khi ngừng sử dụng trường này.
