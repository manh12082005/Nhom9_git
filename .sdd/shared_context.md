# Bloomify – Bối cảnh dự án

Bloomify là website bán hoa trực tuyến. Repository gồm Frontend React và Backend Node.js/Express kết nối MongoDB qua Mongoose.

## Thông tin hiện có trong repository

- Frontend: React 19, Vite, React Router DOM, Axios và Bootstrap.
- Backend: Node.js, Express 5, CommonJS, Mongoose, dotenv, cors, bcryptjs, jsonwebtoken, `nodemailer@10.6.7` và `google-auth-library@11.4.0` (Frontend dùng thêm `@react-oauth/google@0.13.5`).
- Database: MongoDB. Các Mongoose model hiện có: `User`, `OtpCode`, `Category`, `Product`, `Cart`, `Order`.
- Role trong `User`: `CUSTOMER`, `ADMIN`. Password được băm bằng bcryptjs trong model (bắt buộc có điều kiện khi không có `googleId`; hỗ trợ `googleId` partial unique index `{$type: "string"}` + `emailVerified` cho `feat-auth-google`).
- Trường của Product: name, description, price, image, stock, category, availability và `productType` (`INDIVIDUAL_FLOWER`/`READY_MADE_BOUQUET`).
- Cart gắn với một user và chứa các item gồm product/quantity.
- Order lưu user, snapshot từng item (name, image, price, quantity), total amount, shipping address và status (`PENDING`, `CONFIRMED`, `SHIPPING`, `COMPLETED`, `CANCELLED`). Order mới snapshot ảnh khi checkout; chi tiết đơn cũ thiếu ảnh sẽ tải ảnh Product theo `productId` làm fallback.
- Backend hiện có `config`, `models`, `seed.js`, `server.js`; không giả định đã có controllers/routes/services nếu chưa xuất hiện trong cây thư mục.
- Backend hiện bổ sung `middleware/`, `controllers/`, `routes/api/v1/`, `utils/` và `scripts/` cho các lát cắt Admin. API Admin đọc Bearer JWT, nạp User hiện hành từ DB rồi kiểm tra role `ADMIN`. Login API `POST /api/v1/auth/login` cấp token 8 giờ có `sub` claim; frontend session service dùng `sessionStorage`.
- Category có status `ACTIVE`/`INACTIVE`; chạy `npm run migrate:categories` với MongoDB URI phù hợp để backfill document cũ trước khi dùng endpoint danh mục Active. Không chạy seed trên database không disposable.
- Product có `availability` (`AVAILABLE`/`UNAVAILABLE`) độc lập với trường `stock`; Customer User có `status` (`ACTIVE`/`INACTIVE`). Chạy `npm run migrate:products` và `npm run migrate:customers` trên database phù hợp để backfill trước khi dùng các bộ lọc theo trạng thái.
- Order hỗ trợ `cancelledBy`, `cancelledAt`, `cancellationReason`; admin/customer status APIs dùng cập nhật có điều kiện để chặn chuyển trạng thái stale. Dashboard tổng hợp product/order/customer counts và doanh thu từ Order cùng CustomFlowerRequest đã hoàn tất.
- Customer có thể hủy đơn `PENDING` của mình và xác nhận đã nhận đơn `SHIPPING` của mình để chuyển sang `COMPLETED`; backend kiểm tra ownership/status có điều kiện. Customer/Admin không hủy `SHIPPING`; Admin hủy `SHIPPING` vẫn deferred.
- Với CustomFlowerRequest, Customer có thể hủy yêu cầu của mình khi `PENDING` (sang `CANCELLED`) hoặc xác nhận đã nhận khi `SHIPPING` (sang `COMPLETED`); backend kiểm tra quyền sở hữu và trạng thái hiện tại bằng cập nhật có điều kiện.
- CustomFlowerRequest tính tiền hoa từ snapshot `unitPrice × quantity`; phí thiết kế là 20% tiền hoa (làm tròn đến đồng), tổng tạm tính gồm hai khoản. Backend tính và lưu các giá trị này, không tin tổng tiền từ client; cửa hàng xác nhận giá cuối.
- Trang Customer `/orders` tổng hợp Order và CustomFlowerRequest của cùng Customer theo thứ tự mới nhất; mỗi loại giữ trang chi tiết và thao tác trạng thái riêng.
- Trang theo dõi `/orders` có lọc loại đơn và trạng thái Đang xử lý/Hoàn thành/Đã hủy; nhóm Đã hủy gồm Order `CANCELLED` và CustomFlowerRequest `CANCELLED`/`REJECTED`.
- Trang chi tiết Order và CustomFlowerRequest dùng chung hệ thống bố cục trạng thái/tiến độ/thông tin, nhưng vẫn giữ dữ liệu và thao tác riêng theo loại.
- Checkout lưu `customerNote` tùy chọn tối đa 500 ký tự cùng Order; ghi chú hiển thị ở chi tiết đơn Customer/Admin và là một phần của payload idempotency.
- Checkout xóa các item khỏi Cart trong cùng MongoDB transaction tạo Order; CartContext được cập nhật về rỗng khi tạo đơn thành công.
- Quyết định nghiệp vụ ngày 2026-12-15: Admin không được hủy Order `SHIPPING` (Deferred expansion; API hiện tại chỉ cho hủy `PENDING`/`CONFIRMED`); doanh thu Dashboard cộng lũy kế Order `COMPLETED` `totalAmount` snapshots và CustomFlowerRequest `COMPLETED` tổng tạm tính đã gồm phí thiết kế 20%. Không tính bản ghi trạng thái khác, không tính lại từ catalog. Admin APIs phải enforce role `ADMIN` ở backend; Customer order/request queries phải giới hạn theo actor hiện tại. Admin Customer DTO dùng allowlist `_id`, `fullName`, `email`, `phone`, `createdAt`, `status` và không trả credential/token fields. Order item name/price/quantity là snapshot checkout và không được thay bằng dữ liệu Product hiện tại.
- Customer status policy đã chốt: `INACTIVE` bị từ chối ở login và ở mỗi request xác thực bằng cách đọc status hiện hành từ DB. Frontend Admin dùng JWT Bearer trong `sessionStorage`; access token hết hạn sau 8 giờ, không có refresh hoặc server-side revoke endpoint.
- Category catalog policy đã chốt: Product `AVAILABLE` thuộc category `INACTIVE` vẫn hiện ở catalog tổng/tìm kiếm; category `INACTIVE` không xuất hiện trong bộ lọc.
- Catalog search nhận diện Category đang hoạt động khi từ khóa khớp duy nhất tên Category; xóa input tìm kiếm tự bỏ query và reset về trang đầu.
- `frontend/src/App.jsx` hiện vẫn là màn hình khởi tạo của Vite. Không mô tả toàn bộ giao diện bán hàng như chức năng đã hoàn thành.
- Backend hiện có `config` (`db.js`, `env.js`), `models` (thêm `OtpCode.js`), `middlewares` (`authMiddleware.js`), `middleware` (`authenticateMiddleware.js`, `authorizeAdminMiddleware.js`, `authorizeCustomerMiddleware.js`), `controllers`, `services` (`accountService.js`, `emailService.js`, `otpService.js`, `googleAuthService.js`, `productService.js`, `cartService.js`, `orderService.js`), `routes` (`/api/*` và `/api/v1/*`, gồm `/api/account/profile`, `/api/account/password`, và các endpoint OTP `/api/auth/register/send-otp`, `/api/auth/register/verify-otp`, `/api/auth/forgot-password/*`), `seed.js`, `server.js`; gồm đầy đủ các endpoint `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/google`, `POST /api/auth/logout`, `GET /api/auth/me` (JWT `HS256` lưu trong cookie `HttpOnly`).
- `frontend/src/App.jsx` đã tích hợp đầy đủ các luồng công khai (`/` catalog, `/products/:id`), Customer (`/cart`, `/checkout`, `/orders`, `/orders/:id`, `/account` dùng `AccountProfilePage` trong `CatalogLayout`), Auth (`/login`, `/register`, `/forgot-password`, `/forbidden`), và Admin (`/admin/*`).

## Cấu trúc feature nghiệp vụ

Dự án được tổ chức thành 13 feature trong bốn domain tại `.sdd/features/`: `auth` (đăng ký, phiên, phân quyền), `catalog` (duyệt và tìm/lọc/sắp xếp), `customer` (giỏ, đơn hàng, hồ sơ và đặt hoa theo yêu cầu), và `admin` (danh mục, sản phẩm, khách hàng, đơn hàng, dashboard). Mỗi feature có spec riêng; xem `.sdd/features/README.md` để biết thứ tự phụ thuộc.

Homepage lấy tối đa 4 sản phẩm Featured do Admin chọn và tối đa 8 sản phẩm mới chưa nổi bật; Catalog API tách hai nhóm bằng `Product.isFeatured`.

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

Custom Flower Order đã được triển khai theo `.sdd/features/customer/feat-customer-CustomFlowerOrder/`.
Product dùng `productType` để phân biệt hoa lẻ và bó thành phẩm; yêu cầu được lưu
riêng trong `CustomFlowerRequest` và dùng API Customer `/api/custom-flower-requests`
cùng API Admin `/api/admin/custom-flower-requests`. Không tạo Order, không sửa
Cart/tồn kho và không chạy migration/seed cho feature này. Chỉ xem tiến độ
nghiệm thu trong `task.md`; lưu trữ/integration thật chưa được xác minh bằng kết nối MongoDB.
Yêu cầu Custom Flower Order lưu snapshot tên người nhận, điện thoại và địa chỉ bắt buộc; form điền sẵn best-effort từ hồ sơ Customer.
Danh sách Admin coi query `status` rỗng là không lọc trạng thái để mặc định “Tất cả trạng thái” hoạt động.

## Nguyên tắc làm việc

- Coi mã nguồn và package manifest là nguồn đúng về hành vi đã triển khai.
- Phân biệt rõ chức năng hiện có với yêu cầu dự kiến trong spec.
- Không tự thêm nhà cung cấp thanh toán, phí giao hàng, khuyến mãi, kênh thông báo hoặc chính sách xác thực chưa được nhóm xác nhận.
- Giữ hợp đồng API và dữ liệu nhất quán giữa các feature.
- Quy ước đặt tên và tổ chức code được ghi trong `.sdd/constraints/coding-conventions.md`; layer chỉ được mô tả là hiện có sau khi xác minh trong repo.
- Nghiệp vụ yêu cầu quản lý trạng thái hoa `Available`/`Unavailable` do Admin đặt, không quản lý tồn kho theo số lượng. Product model trong code hiện còn trường `stock`; cần có quyết định/migration trong plan trước khi ngừng sử dụng trường này.

## Bloomify AI — trạng thái Phase 0/1

- Phase 0 audit được ghi trong `docs/BLOOMIFY_AI_AUDIT.md`; kiến trúc và roadmap ở `docs/BLOOMIFY_AI_ARCHITECTURE.md` và `docs/BLOOMIFY_AI_IMPLEMENTATION_PLAN.md`.
- Source hiện có customer storefront, catalog, cart, checkout/order và Admin UI/API; một số README/handoff cũ mô tả thiếu các phần này. Source và package manifest là căn cứ as-built.
- Bloomify AI chat cơ bản đã có lát cắt đầu tiên trong `.sdd/features/ai/feat-ai-chat/`: guest conversation API, Mongo persistence/TTL, Gemini Free Tier adapter, app-level quotas, PII filtering và widget trong catalog layout. Custom order/catalog tools, supplier/search/quotation workflows chưa triển khai; nghiệp vụ phải chạy trực tiếp trên backend ở các phase sau.
- Gemini model được ghim ở `gemini-3.5-flash-lite`, key chỉ ở backend. Chỉ cấu hình key của AI Studio project không liên kết Cloud Billing; không có paid fallback. Google quota thay đổi, phải kiểm tra AI Studio trước deploy.
- AI phải dùng customer cookie auth riêng với Admin Bearer auth; các phase sau phải tái sử dụng catalog/cart/order backend và không để model quyết định giá/trạng thái/đơn hàng.

## Admin — trạng thái rà soát ngày 2026-12-15

- Dashboard có số yêu cầu đặt hoa PENDING và lối tắt tới hàng đợi; lỗi metric phụ không làm mất các số liệu vận hành khác. Bộ lọc danh sách yêu cầu coi `status=` rỗng là không lọc, nhưng vẫn từ chối enum sai.
- Admin endpoints được bảo vệ bằng authentication + role middleware phía backend; Customer requests/orders được truy vấn theo owner. Admin Customer projection hiện chỉ lấy `_id`, `fullName`, `email`, `phone`, `createdAt`, `status`.
- Admin cập nhật `availability` đồng bộ trường legacy `status`; Cart add-item và checkout kiểm tra trạng thái Available. Checkout tạo snapshot từ dữ liệu Product tại thời điểm đặt; thay đổi catalog sau đó không ghi đè đơn cũ.
- FR-17: không cho Admin hủy SHIPPING, giữ quy trình hiện tại. FR-18 revenue: cộng lũy kế Order COMPLETED và CustomFlowerRequest COMPLETED theo snapshot; phần yêu cầu hoa là tạm tính.
- Build/lint frontend đạt; toàn bộ frontend/backend test suite còn test thất bại ngoài lát cắt Admin dashboard/filter. Xem `.sdd/features/admin/IMPLEMENTATION_HANDOFF.md` để biết chi tiết và các task UI/accessibility còn mở.
