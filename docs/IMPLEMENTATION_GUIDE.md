# Hướng dẫn triển khai Bloomify

**Trạng thái triển khai:** Bloomify đang trong giai đoạn phát triển. Tài liệu mô tả mã nguồn đã rà soát, cách thiết lập local và quy trình triển khai dự kiến. Chưa có tuyên bố rằng dự án đã lên production. Hoạt động khi chạy, dịch vụ bên ngoài và luồng đầu cuối chưa được xác minh trong lần làm tài liệu này.

Yêu cầu nghiệp vụ và ca sử dụng liên quan nằm trong [FUNCTIONAL_SPECIFICATION.md](FUNCTIONAL_SPECIFICATION.md).

## 1. Giới thiệu

### 1.1 Mục đích

Tài liệu này giải thích cách tổ chức frontend, backend, database, luồng xác thực và tích hợp bên ngoài của Bloomify. Tài liệu cũng hướng dẫn thiết lập local, mô tả API route, kiểm thử, khắc phục sự cố và quy trình triển khai dự kiến.

### 1.2 Đối tượng đọc

Thành viên dự án, lập trình viên, người bảo trì, người đánh giá kỹ thuật và cộng tác viên mới tham gia repository.

### 1.3 Điều kiện tiên quyết

- Có kiến thức cơ bản về JavaScript, React, HTTP API và MongoDB/Mongoose.
- Git, Node.js và npm.
- MongoDB chạy local hoặc kết nối Atlas. Checkout và lưu tin nhắn AI cần môi trường MongoDB hỗ trợ transaction.
- Google OAuth Client ID và Gemini API key nếu cần bật các tích hợp tương ứng.

## 2. Công nghệ sử dụng

Các phiên bản dưới đây được đối chiếu từ lockfile trong repository khi có thông tin. Phiên bản máy chủ MongoDB và Node.js chưa được cố định bằng `.nvmrc` ở thư mục gốc hoặc trường `engines` trong package đã rà soát.

| Lớp | Công nghệ | Phiên bản / trạng thái đã xác định | Mục đích |
|---|---|---:|---|
| Frontend | React / React DOM | 19.3.1 | Giao diện component và hooks. |
| Frontend routing | React Router DOM | 7.18.7 | Điều hướng URL và tổ chức các trang được bảo vệ. |
| Frontend build/dev server | Vite | 8.4.0 | Máy chủ phát triển và bản build production. |
| React Vite plugin | `@vitejs/plugin-react` | 6.3.0 | Tích hợp chuyển đổi React và fast refresh. |
| HTTP client | Axios | 1.21.1 | Gửi request từ trình duyệt đến API. |
| Giao diện | CSS tùy chỉnh | Các tệp trong repository | Bố cục thích ứng và kiểu dáng component. Bootstrap 5.3.9 được khai báo trong package frontend nhưng không thấy import trực tiếp trong `frontend/src`; giao diện dùng CSS của dự án. |
| Môi trường chạy backend | Node.js | Chưa cố định; metadata dependency Vite 8 yêu cầu Node hiện đại (20.19+, 22.12+ hoặc bản mới hơn tương thích). | Môi trường chạy JavaScript. |
| Backend framework | Express | 5.3.0 | REST route, middleware, phục vụ tệp tải lên và xử lý JSON. |
| Database ODM | Mongoose | 9.13.1 | Model MongoDB, truy vấn, validation, index, session/transaction. |
| Cơ sở dữ liệu | MongoDB | Phiên bản máy chủ chưa cố định | Lưu document và Chỉ mục TTL. |
| Băm mật khẩu | bcryptjs | 3.0.3 | Băm và so sánh mật khẩu. |
| Xác thực token | jsonwebtoken | 9.0.3 | Tạo và xác minh JWT bằng HS256. |
| Xác minh đăng nhập Google | google-auth-library | 11.4.0 | Xác minh ID token ở backend. |
| Nạp biến môi trường | dotenv | 18.0.10 | Nạp `backend/.env` qua bộ nạp dùng chung. |
| CORS | cors | 2.8.6 | Cấu hình origin trình duyệt được phép. |
| Nhà cung cấp AI | Gemini Developer API | Mã model trong provider: `gemini-3.5-flash-lite` | Dịch vụ tạo văn bản bên ngoài (tùy chọn); API key chỉ lưu ở backend. |
| Thanh toán | Không tìm thấy | Chưa triển khai | Chưa có cổng hoặc quy trình xử lý thanh toán. |
| Kiểm thử backend | Bộ chạy kiểm thử tích hợp của Node.js | Node `node:test` | Kiểm thử service/controller; chạy `npm test` trong `backend/`. |
| Kiểm thử frontend | Vitest 5.1.2, Testing Library React 16.3.3, jsdom 31.0.1 | Theo lockfile frontend | Kiểm thử component/page trong jsdom. |
| Kiểm tra mã nguồn | Oxlint | Lockfile chốt phiên bản 1.95.0; package khai báo dải từ `^1.94.0` | Lệnh lint frontend. |

Trạng thái được quản lý bằng state/hooks của React và các Context provider (`AuthProvider`, `AdminAuthProvider`, `CartProvider`). Dự án không khai báo Redux hoặc thư viện state toàn cục bên ngoài khác.

## 3. Kiến trúc hệ thống

### 3.1 Tổng quan kiến trúc

Trình duyệt chạy ứng dụng React SPA được build bằng Vite. Các service Axios gọi route Express. Express kiểm tra request, gắn middleware xác thực/phiên, gọi controller và service nếu có, rồi đọc/ghi MongoDB qua Mongoose. Google và Gemini là dịch vụ bên ngoài tùy chọn.

### 3.2 Kiến trúc frontend

- **Điểm khởi chạy:** `frontend/src/main.jsx` gắn React bên trong `BrowserRouter` và `StrictMode`.
- **Khai báo route:** `frontend/src/App.jsx` khai báo route công khai, route dành cho khách hàng và route quản trị được bảo vệ.
- **Layout/component:** thanh điều hướng cửa hàng, thẻ/ảnh sản phẩm, điều hướng danh mục, khung và thành phần quản trị, chat widget và route guard nằm trong `frontend/src/components/`.
- **Trang:** trang cửa hàng/khách hàng nằm trong `frontend/src/pages/`; màn hình quản trị nằm trong `frontend/src/pages/admin/`.
- **State:** context xác thực, xác thực admin và giỏ hàng giữ state dùng chung; biểu mẫu và dữ liệu trang dùng hook cục bộ.
- **API service:** `frontend/src/services/` bao các endpoint danh mục công khai, tài khoản/xác thực, giỏ hàng, đơn hàng, yêu cầu thiết kế, quản trị và AI.
- **Client API:** `apiClient.js` tạo client Bearer cho API admin có phiên bản và một số endpoint admin không phiên bản. Endpoint khách hàng dùng các client Axios gửi kèm cookie. `VITE_API_URL` là URL gốc backend; `VITE_API_BASE_URL` mặc định là `/api/v1` và được rút về URL gốc tại service yêu cầu thiết kế khi cần.
- **Kiểm soát truy cập:** `ProtectedRoute` và `AdminRoute` hỗ trợ điều hướng giao diện. Middleware server vẫn là nơi quyết định quyền gọi API.

### 3.3 Kiến trúc backend

`backend/server.js` nạp `backend/.env`, kiểm tra cấu hình JWT secret, cấu hình CORS/JSON/tệp tĩnh, gắn các nhóm route, kết nối MongoDB, khởi tạo index liên quan đến chat rồi lắng nghe trên `PORT` (mặc định 5000).

Luồng xử lý thường là **route → middleware → controller → service (nếu có) → model Mongoose → response**. ởột số endpoint đơn giản gọi Mongoose trực tiếp trong controller. Vì vậy, dự án dùng các lớp này theo nơi chúng thực sự tồn tại, không áp dụng đồng nhất cho mọi endpoint.

- `routes/`: Khai báo route Express, gồm nhóm cũ `/api/*` và nhóm mới `/api/v1/*`.
- `controllers/`: Đọc request HTTP, kiểm tra dữ liệu, chọn status code và ánh xạ DTO/phản hồi.
- `services/`: Xử lý nghiệp vụ tài khoản, giỏ, đơn, danh mục, yêu cầu thiết kế, AI, Google và giới hạn sử dụng.
- `models/`: Schema và index Mongoose.
- `middleware/`, `middlewares/`: Xác thực, kiểm tra vai trò, phiên AI và giới hạn tần suất. Cả hai thư mục số ít/số nhiều đều tồn tại và chứa module khác nhau.
- `config/`: Kết nối MongoDB, kiểm tra auth/biến môi trường và bộ nạp env dùng chung.
- `utils/`: Hàm hỗ trợ phản hồi dùng chung và phát hiện PII trong AI.
- `upload/`: tệp tĩnh được phục vụ tại `/uploads`.

### 3.4 Dịch vụ bên ngoài

- **Google Identity Services:** frontend nhận credential; backend xác minh bằng `google-auth-library` và `GOOGLE_CLIENT_ID` đã cấu hình.
- **Gemini API:** `GeminiFreeProvider` phía backend gửi ngữ cảnh chat bằng `GEMINI_API_KEY`. Nội dung response provider không được ghi log. Luồng chat hiện chưa bật công cụ tra cứu danh mục/đơn hàng.
- **SMTP email:** `emailService.js` dùng Nodemailer và các biến `SMTP_*` để gửi OTP đăng ký và đặt lại mật khẩu. Không cấu hình SMTP thì hai luồng gửi OTP không hoạt động.
- **MongoDB Atlas:** kết nối qua `MONGODB_URI`; môi trường phát triển có thể gặp khác biệt DNS/mạng khi đổi mạng, nên allow-list Atlas và DNS resolver tùy môi trường.
- **Nhà cung cấp thanh toán/vận chuyển:** không tìm thấy trong source.

### 3.5 Sơ đồ kiến trúc

```mermaid
flowchart LR
  Browser[Ứng dụng React SPA / Vite]
  Services[Service Axios và trạng thái Context]
  Express[REST API Express]
  Middleware[Xác thực, vai trò, origin, phiên AI khách, giới hạn tần suất]
  Controllers[Bộ điều khiển]
  Domain[Service và model Mongoose]
  Mongo[(MongoDB)]
  Google[Dịch vụ Google Identity]
  Gemini[API Gemini Developer]
  Browser --> Services --> Express --> Middleware --> Controllers --> Domain --> Mongo
  Browser -. thông tin xác thực tùy chọn .-> Google
  Controllers --> Domain
  Domain --> Gemini
```

## 4. Cấu trúc dự án

```text
.
├── backend/
│   ├── config/                 Database, auth/env, shared .env loader
│   ├── controllers/            HTTP handlers and response mapping
│   ├── middleware/             Role checks and AI request controls
│   ├── middlewares/            Cookie/JWT auth and role middleware
│   ├── migrations/             Category migration
│   ├── models/                 Ten Mongoose models
│   ├── routes/                 Legacy and /api/v1 routes
│   ├── scripts/                Seed/migration commands
│   ├── services/               Business services and AI provider adapter
│   ├── test/                   Node built-in tests
│   ├── upload/                 Static product image files
│   ├── server.js               Express startup
│   ├── seed.js                 Destructive sample-data seed
│   └── .env.example            Backend configuration template
├── frontend/
│   ├── src/components/         Shared storefront, admin and AI UI
│   ├── src/context/            Auth/admin/cart Context providers
│   ├── src/pages/              Storefront/customer pages
│   ├── src/pages/admin/        Admin screens
│   ├── src/services/           API client wrappers
│   ├── src/test/               Vitest setup
│   ├── src/main.jsx            React entry
│   ├── vite.config.js          Vite and Vitest configuration
│   └── .env.example            Browser configuration template
├── scripts/start.js            Starts backend and frontend together
├── package.json                Root combined start command
├── README.md                   Local setup and project overview
├── FUNCTIONAL_SPECIFICATION.md  Business behavior and requirements
└── IMPLEMENTATION_GUIDE.md     This technical guide
```

Repository còn có tài liệu yêu cầu và kế hoạch trong `.sdd/`. Nội dung đó có thể ghi các kế hoạch hoặc công việc trước đây; mô tả triển khai trong hướng dẫn này dựa trên mã nguồn đã rà soát.

## 5. Thiết kế cơ sở dữ liệu

### 5.1 Tổng quan cơ sở dữ liệu

Ứng dụng truy cập MongoDB qua Mongoose bằng `MONGODB_URI`. Mongoose tạo tên collection dạng số nhiều theo mặc định. Schema dùng timestamp trừ khi có ghi chú khác. Tham chiếu ObjectId liên kết document; dòng hàng trong giỏ/đơn/yêu cầu được nhúng dưới dạng snapshot như mô tả.

### 5.2 Thiết kế collection

#### `users` (`User`)

| Trường | Kiểu dữ liệu | Bắt buộc / mặc định | Kiểm tra / quan hệ / chỉ mục |
|---|---|---|---|
| `fullName` | Chuỗi | Có | Đã loại khoảng trắng đầu/cuối. |
| `email` | Chuỗi | Có | Unique, lowercase, đã loại khoảng trắng đầu/cuối. |
| `password` | String | Required unless `googleId` exists | Độ dài tối thiểu theo schema là 6; được băm bằng bcrypt trước khi lưu; được chọn mặc định trừ khi truy vấn loại trừ. |
| `googleId` | Chuỗi | Không bắt buộc | `select:false`; có chỉ mục duy nhất một phần cho giá trị dạng chuỗi. |
| `emailVerified` | Boolean | `false` | — |
| `phone`, `address` | String | `""` | — |
| `role` | String | `CUSTOMER` | Enum `CUSTOMER`, `ADMIN`. |
| `status` | String | `ACTIVE` | Enum `ACTIVE`, `INACTIVE`; có chỉ mục. |
| timestamps | Ngày giờ | Tự động | `createdAt`, `updatedAt`. |

#### `categories` (`Category`)

| Trường | Kiểu dữ liệu | Bắt buộc / mặc định | Kiểm tra / quan hệ / chỉ mục |
|---|---|---|---|
| `name` | Chuỗi | Có | Unique, đã loại khoảng trắng đầu/cuối. |
| `description`, `image` | String | `""` | — |
| `status` | String | `Active` | Enum chấp nhận cả giá trị cũ `ACTIVE`/`INACTIVE` và `Active`/`inactive`; có chỉ mục. |
| `parentCategory` | ObjectId | `null` | Tham chiếu đến chính `Category`. |
| timestamps | Ngày giờ | Tự động | `createdAt`, `updatedAt`. |

#### `products` (`Product`)

| Trường | Kiểu dữ liệu | Bắt buộc / mặc định | Kiểm tra / quan hệ / chỉ mục |
|---|---|---|---|
| `name` | Chuỗi | Có | Đã loại khoảng trắng đầu/cuối. |
| `description`, `image` | String | `""` | Image path is served from static uploads or configured URL/path; no image-host model exists. |
| `price` | Số | Có | Giá trị tối thiểu là 0. |
| `productType` | String | `READY_MADE_BOUQUET` | Enum `INDIVIDUAL_FLOWER`, `READY_MADE_BOUQUET`; có chỉ mục. |
| `isFeatured` | Boolean | `false` | Indexed. |
| `stock` | Number | 0 | Giá trị tối thiểu là 0; không được kiểm tra/trừ bởi luồng checkout đã rà soát. |
| `status` | String | `Available` | Enum `Available`, `Unavailable`. |
| `category` | ObjectId | Có | Tham chiếu đến `Category`. |
| `availability` | String | `AVAILABLE` | Enum `AVAILABLE`, `UNAVAILABLE`; có chỉ mục. |
| timestamps | Ngày giờ | Tự động | `createdAt`, `updatedAt`. |

#### `carts` (`Cart`)

| Trường | Kiểu dữ liệu | Bắt buộc / mặc định | Kiểm tra / quan hệ / chỉ mục |
|---|---|---|---|
| `user` | ObjectId | Có | Reference to `User`; duy nhất, nên mỗi người dùng có tối đa một giỏ. |
| `items[]` | Embedded subdocuments | Mặc định là mảng rỗng | `product` ObjectId ref Product required; `quantity` integer in service and schema range 1–20; `reviewedPrice` Number ≥0 optional. |
| timestamps | Ngày giờ | Tự động | Optimistic concurrency enabled (`__v`). |

#### `orders` (`Order`)

| Trường | Kiểu dữ liệu | Bắt buộc / mặc định | Kiểm tra / quan hệ / chỉ mục |
|---|---|---|---|
| `user` | ObjectId | Có | Reference to User. |
| `items[]` | Embedded snapshot | Mặc định trong schema là rỗng | `product` ObjectId ref Product (not schema-required); `name` and `price` required; quantity required, minimum 1. |
| `totalAmount` | Số | Có | Giá trị tối thiểu là 0; được service tính từ giá sản phẩm phía máy chủ. |
| `recipientName`, `recipientPhone` | String | Không bắt buộc trong schema | Trimmed; service checkout yêu cầu và kiểm tra các trường này. |
| `shippingAddress` | Chuỗi | Có | Đã loại khoảng trắng đầu/cuối. |
| `idempotencyKey` | Chuỗi | Không bắt buộc | Trimmed, max 128; chỉ mục ghép duy nhất một phần `{user, idempotencyKey}`. |
| `status` | String | `PENDING` | Enum `PENDING`, `CONFIRMED`, `SHIPPING`, `COMPLETED`, `CANCELLED`. |
| `cancelledBy` | ObjectId | `null` | Reference to User. |
| `cancelledAt`, `cancellationReason` | Date/String | `null`/`""` | Reason đã loại khoảng trắng đầu/cuối. |
| timestamps | Ngày giờ | Tự động | `createdAt`, `updatedAt`. |

#### `customflowerrequests` (`CustomFlowerRequest`)

| Trường | Kiểu dữ liệu | Bắt buộc / mặc định | Kiểm tra / quan hệ / chỉ mục |
|---|---|---|---|
| `requestCode` | Chuỗi | Có | Unique, trimmed, max 32. |
| `customer` | ObjectId | Có | Ref User; có chỉ mục. Chỉ mục ghép với `createdAt`. |
| recipient fields | Chuỗi | Có | Name 2–100, phone 8–30, address 5–300; đã loại khoảng trắng đầu/cuối. |
| `items[]` | Embedded subdocuments | Bắt buộc và không được rỗng | Product ObjectId ref, snapshot name/image, quantity integer ≥1, unit price ≥0; tắt `_id` của subdocument. |
| `note` | String | `""` | Đã loại khoảng trắng đầu/cuối. |
| `referenceImages` | Array of String | `[]` | Chuỗi Data URL; controller/service giới hạn tối đa 3 ảnh, mỗi ảnh tối đa 2 MB. |
| `preferredDate` | Date | `null` | Được phân tích từ `YYYY-MM-DD` nếu có cung cấp. |
| `status` | String | `PENDING` | Enum `PENDING`, `CONFIRMED`, `PREPARING`, `SHIPPING`, `COMPLETED`, `REJECTED`; có chỉ mục. |
| `rejectionReason` | String | `""` | Đã loại khoảng trắng đầu/cuối. |
| timestamps/indexes | Ngày giờ/chỉ mục | Tự động | Indexes `{customer, createdAt}` and `{status, createdAt}`. |

#### `conversations` (`Conversation`)

| Trường | Kiểu dữ liệu | Bắt buộc / mặc định | Kiểm tra / quan hệ / chỉ mục |
|---|---|---|---|
| `guestSessionHash` | Chuỗi | Có | Ẩn khỏi truy vấn thông thường; có chỉ mục cùng `updatedAt`. |
| `status` | String | `ACTIVE` | Enum `ACTIVE`, `ARCHIVED`. |
| `messageCount` | Number | 0 | Giá trị tối thiểu là 0. |
| `lastMessageAt` | Date | Thời điểm hiện tại | Indexed. |
| `expiresAt` | Date | Required | TTL index (`expireAfterSeconds:0`). |
| generation lock fields | String/Date | `null` | Các trường ẩn dùng khóa quá trình tạo đồng thời. |
| timestamps | Ngày giờ | Tự động | `createdAt`, `updatedAt`. |

#### `chatmessages` (`ChatMessage`)

| Trường | Kiểu dữ liệu | Bắt buộc / mặc định | Kiểm tra / quan hệ / chỉ mục |
|---|---|---|---|
| `conversation` | ObjectId | Có | Reference to Conversation. |
| `sequence` | Số | Có | Tối thiểu là 1; có chỉ mục ghép duy nhất cùng conversation. |
| `role` | Chuỗi | Có | Enum `USER`, `ASSISTANT`. |
| `content` | Chuỗi | Có | Độ dài tối đa theo schema là 8.000; service áp dụng giới hạn mỗi tin nhắn thấp hơn và có thể cấu hình. |
| `clientMessageId` | String | `null` | Tối đa 80 ký tự; ID dạng chuỗi có chỉ mục duy nhất một phần cùng conversation. |
| `replyTo` | ObjectId | `null` | Tham chiếu đến chính ChatMessage. |
| `expiresAt` | Date | Required | Chỉ mục TTL; tin nhắn của conversation hết hạn theo vòng đời phiên. |
| timestamps/indexes | Ngày giờ/chỉ mục | Tự động | Chỉ mục conversation+createdAt. |

#### `aiusagecounters` (`AiUsageCounter`)

| Trường | Kiểu dữ liệu | Bắt buộc / mặc định | Kiểm tra / quan hệ / chỉ mục |
|---|---|---|---|
| `bucketKey` | Chuỗi | Có | Unique; lưu mã định danh nhóm thời gian. |
| `requests` | Number | 0 | Giá trị tối thiểu là 0. |
| `estimatedTokens` | Number | 0 | Giá trị tối thiểu là 0. |
| `expiresAt` | Date | Required | Chỉ mục TTL. |
| timestamps | Ngày giờ | Tự động | `createdAt`, `updatedAt`. |

#### `otpcodes` (`OtpCode`)

| Trường | Kiểu dữ liệu | Bắt buộc / mặc định | Kiểm tra / quan hệ / chỉ mục |
|---|---|---|---|
| `email` | Chuỗi | Bắt buộc | Chuẩn hóa chữ thường và loại khoảng trắng đầu/cuối. |
| `purpose` | Chuỗi | Bắt buộc | Enum `REGISTER`, `RESET_PASSWORD`. |
| `codeHash`, `codeSalt` | Chuỗi | Bắt buộc | Ẩn khỏi truy vấn mặc định; mã OTP không lưu dạng rõ. |
| `attempts`, `maxAttempts` | Số | `0`, `5` | Theo dõi số lần nhập mã. |
| `expiresAt` | Ngày giờ | Bắt buộc | OTP hết hạn sau 5 phút theo service. |
| `consumedAt`, `invalidatedAt` | Ngày giờ | `null` | Đánh dấu mã đã dùng hoặc bị vô hiệu hóa. |
| `actionTokenHash`, `actionTokenExpiresAt`, `actionTokenConsumedAt` | Chuỗi/ngày giờ | `null` | Lưu hash và vòng đời token một lần được cấp sau khi OTP hợp lệ. |
| `cleanupAt` | Ngày giờ | Bắt buộc | Chỉ mục TTL xóa bản ghi sau thời hạn dọn dẹp. |
| timestamps/indexes | Ngày giờ/chỉ mục | Tự động | Chỉ mục theo email/mục đích/thời gian; TTL trên `cleanupAt`; chỉ mục thưa trên hash token. |

Không tìm thấy collection/model thanh toán.

### 5.3 Quan hệ giữa các thực thể

- Mỗi User có thể không có hoặc có một Cart; trường `user` của Cart là duy nhất.
- Một User có thể có nhiều Order và CustomFlowerRequest.
- Category có thể có một danh mục cha và nhiều Product.
- Mặt hàng trong Cart tham chiếu Product và lưu số lượng cùng trạng thái xác nhận giá.
- Mặt hàng trong Order nhúng snapshot tên sản phẩm/giá/số lượng và có thể tham chiếu Product.
- Mặt hàng trong yêu cầu thiết kế tham chiếu Product và nhúng snapshot tên/ảnh/đơn giá.
- Một Conversation có nhiều ChatMessage; tin nhắn có thể liên kết với phản hồi của trợ lý qua `replyTo`.
- Bộ đếm lượt dùng AI là các bản ghi theo nhóm thời gian, không tham chiếu trực tiếp đến tài khoản.

### 5.4 Sơ đồ cơ sở dữ liệu

```mermaid
erDiagram
  USER ||--o| CART : sở_hữu
  USER ||--o{ ORDER : tạo
  USER ||--o{ CUSTOM_FLOWER_REQUEST : gửi
  CATEGORY ||--o{ PRODUCT : chứa
  CATEGORY ||--o{ CATEGORY : danh_mục_cha
  PRODUCT }o--o{ CART : tham_chiếu_trong_giỏ
  PRODUCT }o--o{ ORDER : tham_chiếu_tùy_chọn
  PRODUCT }o--o{ CUSTOM_FLOWER_REQUEST : tham_chiếu_trong_yêu_cầu
  CONVERSATION ||--o{ CHAT_MESSAGE : chứa
  CHAT_MESSAGE o|--o| CHAT_MESSAGE : phản_hồi_cho
```

`AI_USAGE_COUNTER` và `OtpCode` là các collection độc lập, không có quan hệ tham chiếu trực tiếp trong sơ đồ này. Order và yêu cầu thiết kế lưu dòng hàng dưới dạng snapshot; liên kết Product trên sơ đồ không có nghĩa snapshot lịch sử được đọc động từ Product.

### 5.5 Tính toàn vẹn dữ liệu

- Các chỉ mục bảo vệ email, tên danh mục, Google ID (nếu có), giỏ thuộc người dùng, khóa idempotency của đơn hàng, mã yêu cầu, khóa nhóm AI, thứ tự/ID tin nhắn theo hội thoại và truy vấn OTP theo email/mục đích/thời gian.
- Transaction khi checkout và cập nhật có điều kiện theo trạng thái giúp giảm ghi trùng hoặc ghi dữ liệu cũ.
- Service giới hạn dữ liệu theo khách hàng trong truy vấn tài khoản/giỏ/đơn/yêu cầu thiết kế.
- Sản phẩm được xóa mềm để giữ nguyên tham chiếu lịch sử.
- Bộ theo dõi TTL của MongoDB xóa bản ghi chat/bộ đếm/OTP hết hạn không đồng bộ, không đúng chính xác tại một thời điểm.
- Chưa triển khai xóa dây chuyền theo quan hệ tham chiếu hoặc sổ cái thanh toán.

## 6. Cấu hình môi trường

### 6.1 Biến môi trường backend

Dùng `backend/.env.example` làm mẫu. Các giá trị secret để trống trong bảng chỉ là chỗ giữ chỗ.

| Biến | Bắt buộc | Mặc định | Mô tả |
|---|---:|---|---|
| `PORT` | Không | `5000` | Cổng Express lắng nghe request. |
| `NODE_ENV` | Không | Tùy môi trường chạy | Điều khiển cookie bảo mật khi production; dùng `development` ở local và `production` khi triển khai. |
| `MONGODB_URI` | Có | Không có | Chuỗi kết nối `mongodb://...` hoặc `mongodb+srv://...`. |
| `MONGODB_DNS_SERVERS` | Không | DNS resolver của hệ thống | Danh sách địa chỉ DNS tùy chọn, phân cách bằng dấu phẩy, dùng để phân giải SRV. |
| `JWT_SECRET` | Có | Không có | Tối thiểu 32 byte UTF-8; dùng ký/xác minh JWT của ứng dụng. |
| `JWT_EXPIRES_IN` | Không | `8h` | Thời hạn token của endpoint đăng nhập versioned. |
| `JWT_EXPIRES_IN_CUSTOMER` | Không | `7d` | Thời hạn cookie/JWT của khách hàng. |
| `JWT_EXPIRES_IN_ADMIN` | Không | `8h` | Thời hạn cookie/JWT admin trong luồng xác thực bằng cookie. |
| `CLIENT_URL` | Không | `http://localhost:5173` | Origin frontend được phép, nhiều origin phân cách bằng dấu phẩy. |
| `GOOGLE_CLIENT_ID` | Chỉ bắt buộc khi dùng Google | Để trống | Audience token mà server mong đợi. Đây là mã định danh client, không phải secret riêng tư. |
| `GEMINI_API_KEY` | Chỉ bắt buộc khi dùng AI | Để trống | Secret truy cập Gemini; chỉ lưu ở backend. |
| `AI_CHAT_MAX_REQUESTS_PER_DAY` | Không | 20 | Có thể giảm giới hạn số request AI mỗi ngày. |
| `AI_CHAT_MAX_REQUESTS_PER_MINUTE` | Không | 4 | Có thể giảm giới hạn request AI mỗi phút; middleware theo phiên còn bắt buộc cách nhau ít nhất 10 giây. |
| `AI_CHAT_MAX_TOKENS_PER_MINUTE` | Không | 12.000 | Có thể giảm ngân sách token ước tính mỗi phút. |
| `AI_CHAT_MAX_OUTPUT_TOKENS` | Không | 384 | Có thể giảm số token đầu ra tối đa từ provider. |
| `SMTP_HOST` | Không; cần khi gửi OTP | `smtp.gmail.com` | Máy chủ SMTP dùng để gửi mã OTP xác minh đăng ký và đặt lại mật khẩu. |
| `SMTP_PORT` | Không; cần khi gửi OTP | `465` | Cổng SMTP; cổng 465 thường dùng TLS bảo mật ngay từ đầu. |
| `SMTP_SECURE` | Không | Tự suy ra theo cổng; `true` với 465 | Bật TLS bảo mật ngay từ đầu khi kết nối SMTP. |
| `SMTP_USER`, `SMTP_PASS` | Cần khi gửi OTP | Không có | Tài khoản và mật khẩu SMTP; với Gmail dùng mật khẩu ứng dụng. |
| `SMTP_FROM` | Không | Địa chỉ `SMTP_USER` | Tên/địa chỉ người gửi hiển thị trong email OTP. |

Service giới hạn các giá trị AI tùy chọn theo mức tối đa cố định trong code. Các biến `AI_CHAT_MAX_*` được hỗ trợ nhưng hiện không có trong `backend/.env.example`; nếu không khai báo trong `backend/.env`, hệ thống dùng giới hạn mặc định nêu trong bảng. SMTP được dùng bởi các luồng OTP đăng ký và đặt lại mật khẩu; thiếu `SMTP_USER` hoặc `SMTP_PASS` khiến thao tác gửi mã thất bại.

### 6.2 Biến môi trường frontend

| Biến | Bắt buộc | Mặc định | Mô tả |
|---|---:|---|---|
| `VITE_API_URL` | Không nếu dùng mặc định local | `http://localhost:5000` | URL gốc backend cho endpoint không version và service sản phẩm. |
| `VITE_API_BASE_URL` | Không nếu dùng mặc định local | `http://localhost:5000/api/v1` | Base URL API versioned dùng bởi service admin. |
| `VITE_GOOGLE_CLIENT_ID` | Chỉ bắt buộc khi dùng giao diện Google | Để trống | Google OAuth client ID công khai trên trình duyệt; phải khớp cấu hình audience backend. |
| `VITE_SHOP_CONTACT_URL` | Không | Để trống | URL liên hệ công khai của cửa hàng, hiển thị trong giao diện AI. |

Mọi biến có tiền tố `VITE_` được nhúng vào mã client khi build nên không được chứa secret riêng tư.

### 6.3 Thiết lập môi trường

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Lệnh tương đương trong PowerShell:

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

Điền `MONGODB_URI` và `JWT_SECRET` ngẫu nhiên dài tối thiểu 32 byte trong `backend/.env`. Chỉ cấu hình Google ID khớp nhau nếu bật đăng nhập Google. Chỉ đặt `GEMINI_API_KEY` trong env backend. Để gửi OTP đăng ký/đặt lại mật khẩu, điền `SMTP_USER` và `SMTP_PASS`; nếu địa chỉ `SMTP_FROM` khác `SMTP_USER`, nhà cung cấp cần cho phép địa chỉ đó làm alias. `.env` frontend chỉ chứa URL/định danh công khai. Bộ nạp env backend tìm `backend/.env` bất kể thư mục hiện tại của shell; Vite đọc `frontend/.env` từ thư mục gốc frontend.

### 6.4 Lưu ý bảo mật

- Quy tắc `.gitignore` ở root/backend/frontend bỏ qua file `.env` nhưng vẫn cho phép commit `.env.example`.
- Không commit thông tin MongoDB, JWT secret hoặc Gemini key. Thu hồi và tạo lại secret nếu lỡ commit/làm lộ.
- Không đặt secret phía server trong biến `VITE_*`.
- Dùng HTTPS khi triển khai để cookie Secure hoạt động đúng trong production.
- `GOOGLE_CLIENT_ID` là mã định danh, có thể xuất hiện trên trình duyệt; nó không phải secret client riêng tư.
- Giá trị `.env` local của repository không được chép vào hướng dẫn này.

## 7. Cài đặt và phát triển local

### 7.1 Yêu cầu hệ thống

- Git.
- Node.js tương thích yêu cầu của Vite 8: từ 20.19+, 22.12+ hoặc phiên bản mới hơn được hỗ trợ; npm được cài kèm Node.js.
- MongoDB local hoặc URI Atlas. Cần topology hỗ trợ transaction cho checkout/lưu dữ liệu AI.

### 7.2 Sao chép repository

```bash
git clone https://github.com/manh12082005/Nhom9_git.git
cd Nhom9_git
```

### 7.3 Cài dependency backend

```bash
cd backend
npm ci
cd ..
```

### 7.4 Cài dependency frontend

```bash
cd frontend
npm ci
cd ..
```

### 7.5 Cấu hình biến môi trường

Tạo file cấu hình local từ các file mẫu theo Mục 6. Dùng kết nối MongoDB hỗ trợ transaction. Nếu dùng Atlas, hãy tạo database user và cấu hình Network Access cho IP đang phát triển. Không chia sẻ connection string thật.

### 7.6 Cấu hình database và seed tùy chọn

Backend kết nối tới `MONGODB_URI` trước khi mở cổng nhận request. Để nạp dữ liệu mẫu phục vụ phát triển:

```bash
cd backend
npm run seed
```

**Cảnh báo:** `seed.js` xóa dữ liệu trong User, Category, Product, Cart và Order trước khi thêm dữ liệu mẫu. Chỉ chạy trên database phát triển có thể xóa bỏ. Thông tin tài khoản demo không được chép vào tài liệu; hãy kiểm tra mã seed trên máy và không dùng lại thông tin demo khi triển khai.

Để checkout hoạt động, hãy cấu hình MongoDB dạng replica set hoặc dùng dịch vụ hỗ trợ transaction. MongoDB local chạy độc lập có thể trả lỗi `TRANSACTIONS_UNAVAILABLE` khi checkout.

### 7.7 Khởi động backend

Chạy lệnh từ thư mục `backend/`:

```bash
npm run dev
```

Hoặc chạy `npm start` để khởi động backend mà không theo dõi thay đổi file. Cổng mặc định của backend là 5000.

### 7.8 Khởi động frontend

Mở terminal thứ hai, chạy lệnh trong thư mục `frontend/`:

```bash
npm run dev
```

Vite sẽ in URL local thực tế ra terminal; cổng mặc định là 5173. Các biến API frontend cần trỏ đến đường dẫn gốc/base URL của backend.

### 7.9 Chạy đồng thời và kiểm tra local

Tại thư mục gốc repository, có thể chạy cả hai ứng dụng bằng lệnh:

```bash
npm start
```

Lệnh này khởi chạy backend và frontend qua `scripts/start.js`; nếu Vite đã chạy ở cổng 5173 thì sẽ dùng lại tiến trình đó. Nhấn Ctrl+C để dừng các dịch vụ con.

Các bước nhà phát triển có thể tự kiểm tra (đây là quy trình hướng dẫn, không phải kết quả của lần rà soát này):

1. Backend chỉ ghi log `MongoDB connected successfully!` và `Server is running on port ...` sau khi kết nối database và khởi tạo index cho AI.
2. Gửi request `GET http://localhost:5000/`; route gốc trả về JSON có thông báo chào mừng.
3. Gửi request `GET http://localhost:5000/api/categories`; nếu đã nạp dữ liệu danh mục đang hoạt động, API sẽ trả về cây danh mục.
4. Mở URL Vite in trong terminal và truy cập `/products`; request danh mục sản phẩm sử dụng URL backend đã cấu hình.
5. Với các luồng cần đăng nhập, dùng tài khoản thử nghiệm/dữ liệu mẫu local hoặc tự đăng ký tài khoản khách hàng. Không ghi thông tin đăng nhập vào log dùng chung.
6. Chỉ thử checkout trên database thử nghiệm có hỗ trợ transaction; sẽ không phát sinh thanh toán vì dự án chưa tích hợp cổng thanh toán.

## 8. Chi tiết triển khai

### 8.1 Xác thực và phân quyền

Xử lý đăng ký/đăng nhập/phiên nằm trong `authRoutes.js` và `authController.js`; xác minh cookie/JWT và kiểm tra origin nằm trong `middlewares/authMiddleware.js`. Đăng nhập v1 riêng tạo token được dùng bởi `adminAuthService.js` và `apiClient.js`. Request khách xác thực bằng cookie bật `withCredentials:true`. Nhóm route admin áp dụng `authenticateMiddleware` và `authorizeAdminMiddleware` cho mọi route. Nhóm tài khoản/giỏ/đơn/yêu cầu khách áp dụng xác thực cookie và kiểm tra vai trò khách. Service hồ sơ/đơn/yêu cầu lấy `req.user.id` đã xác thực, không nhận owner ID từ trình duyệt.

`User` băm mật khẩu khi lưu thay đổi bằng bcryptjs cost 10. Phiên cookie mặc định hết hạn sau 7 ngày với khách hàng và 8 giờ với admin. Cookie có thuộc tính `HttpOnly`, `SameSite=Lax`, path `/` và `Secure` khi `NODE_ENV=production`. Endpoint đăng nhập versioned cấp JWT HS256, thời hạn lấy từ `JWT_EXPIRES_IN` (mặc định 8 giờ); API client admin đính kèm token Bearer lấy từ session storage. Route guard trình duyệt chỉ hỗ trợ trải nghiệm; middleware vai trò backend mới là ranh giới bảo mật.

Đăng ký cần OTP email đã xác minh: OTP gồm 6 chữ số, hết hạn sau 5 phút, giới hạn 5 lần nhập sai, cách nhau tối thiểu 60 giây giữa các lần gửi và tối đa 5 lần gửi mỗi giờ cho cùng email/mục đích. OTP được lưu dưới dạng hash; xác minh thành công cấp token dùng một lần có hiệu lực 10 phút. Luồng quên mật khẩu dùng OTP và token tương tự. Email được gửi qua Nodemailer/SMTP bằng `SMTP_*`.

### 8.2 Danh mục và quản lý sản phẩm

Logic danh mục công khai được triển khai trong `publicCatalogController` và `services/productService.js`. Service lọc trạng thái sản phẩm và cây danh mục đang hoạt động, escape biểu thức chính quy, áp dụng bộ lọc loại/nổi bật/danh mục/tìm kiếm, sắp xếp và phân trang. Giao diện danh mục công khai gửi `q`, `categoryId`, `sort` và `page`; API còn hỗ trợ lọc loại và sản phẩm nổi bật.

Các thao tác gần với CRUD cho sản phẩm/danh mục quản trị nằm trong controller và nhóm route `/api/v1/admin`. Sản phẩm được xóa mềm qua `DELETE`: controller đặt cả availability và status thành không khả dụng. Admin có thể khôi phục khả dụng bằng `PATCH .../availability`. Danh mục có thể bật/tắt nhưng chưa có endpoint xóa. Trường `stock` trong schema Product hiện không được dùng để kiểm soát checkout.

### 8.3 Giỏ hàng

`CartProvider` đồng bộ trạng thái giỏ trên trình duyệt với `/api/cart`. `cartService` tạo một giỏ cho mỗi khách, giới hạn số lượng 20, lưu giá đã xác nhận, tính lại thành tiền theo document Product hiện tại và báo mặt hàng bị thiếu/không khả dụng/đổi giá. Thao tác sửa giỏ yêu cầu version hiện tại và optimistic concurrency của Mongoose; ghi dữ liệu lỗi thời trả xung đột thay vì âm thầm ghi đè giỏ mới hơn.

### 8.4 Checkout và đơn hàng

`orderService.createOrder` kiểm tra dữ liệu người nhận và idempotency key, mở transaction Mongoose, tìm đơn trước đó khớp user/key, đọc lại giỏ/sản phẩm trong session, từ chối mặt hàng thiếu/không khả dụng/đổi giá, tính tổng và lưu snapshot mặt hàng. Request gửi lại cùng key có thể nhận đơn đã tạo. Chuyển trạng thái đơn dùng cập nhật có điều kiện để ngăn ghi đè trạng thái cũ. Không có thao tác trừ tồn hoặc API thanh toán.

### 8.5 Yêu cầu thiết kế hoa

`CustomFlowerOrderPage` tải các sản phẩm `INDIVIDUAL_FLOWER` đang khả dụng và hỗ trợ chọn sản phẩm, ghi chú, ngày mong muốn và ảnh tham khảo. Service kiểm tra sản phẩm/số lượng không trùng, thông tin người nhận, định dạng/kích thước/số lượng ảnh Data URL được phép và ngày; service lưu snapshot tên/ảnh/đơn giá rồi tạo mã yêu cầu `CFO-...`. Route khách hàng kiểm tra quyền sở hữu. Các chuyển trạng thái của admin tuân theo sơ đồ cụ thể và yêu cầu lý do từ chối.

### 8.6 Chức năng quản trị

- Số liệu dashboard lấy từ `adminDashboardController`; doanh thu được tổng hợp từ đơn hàng và yêu cầu thiết kế đã hoàn tất.
- Quản lý danh mục hỗ trợ tìm kiếm, lọc và chỉnh sửa dữ liệu/trạng thái danh mục.
- Quản lý sản phẩm hỗ trợ tạo, sửa, lọc, bật/tắt khả dụng và xóa mềm.
- Quản lý khách hàng hỗ trợ tìm kiếm và chỉ thay đổi trạng thái khách hàng.
- Quản lý đơn hàng hỗ trợ tìm kiếm/lọc chi tiết và chuyển trạng thái/hủy đơn theo quy tắc chuyển trạng thái.
- Hàng đợi yêu cầu thiết kế hỗ trợ tìm theo mã yêu cầu/khách hàng và cập nhật trạng thái yêu cầu.
- Báo cáo doanh thu liệt kê đơn hàng và yêu cầu đã hoàn tất; tổng tiền yêu cầu thiết kế được tính từ snapshot, không phải bản ghi thanh toán.

### 8.7 Chat AI

`ChatWidget` gọi `/api/ai` và dùng cookie phiên khách. Backend băm ID phiên gốc trước khi lưu, kiểm tra quyền sở hữu trong mọi thao tác hội thoại, từ chối nội dung phát hiện có PII, giới hạn văn bản/ngữ cảnh, áp dụng khoảng chờ ngắn theo phiên cùng hạn mức cấu hình lưu trong MongoDB, gọi Gemini và lưu cặp tin nhắn người dùng/trợ lý trong transaction. Conversation/tin nhắn có trường hết hạn và chỉ mục TTL. System prompt nêu rõ trợ lý không có công cụ tra cứu danh mục/đơn hàng/cửa hàng; backend từ chối kết quả gọi hàm từ nhà cung cấp. Frontend không nhận khóa hoặc lỗi nội bộ của nhà cung cấp.

### 8.8 Xử lý lỗi và phản hồi

`utils/apiResponse.js` cung cấp cấu trúc phản hồi `{success,data,error,meta}` cho API admin/công khai có phiên bản và API yêu cầu thiết kế/AI. Một số API xác thực/tài khoản/giỏ/đơn/công khai không phiên bản vẫn trả cấu trúc cũ khác nhau (ví dụ `{user}`, đối tượng đơn hàng/giỏ thô hoặc `{message,user}`). Service frontend xử lý đúng cấu trúc tương ứng. Express có middleware lỗi cuối cùng trả phản hồi nội bộ chung cho lỗi chưa được xử lý; một số controller/service ánh xạ trước các lỗi validation, không tìm thấy, xung đột và xác thực.

## 9. Tài liệu API

### 9.1 Tổng quan API

URL gốc backend mặc định là `http://localhost:5000`. Máy chủ cung cấp cả nhóm endpoint không phiên bản `/api/*` và nhóm có phiên bản `/api/v1/*`. Có **59 endpoint được khai báo trong router**, ngoài ra còn có handler trạng thái/chào mừng `GET /`. Nhóm `admin` có phiên bản dùng cấu trúc phản hồi `sendSuccess`/`sendError`. Route cũ có thể trả về DTO thô hoặc đối tượng thông báo. CORS cho phép các origin trong `CLIENT_URL`; request ghi có header Origin cũng được kiểm tra bởi `verifyOrigin`.

### 9.2 Quy ước xác thực

- **Xác thực bằng cookie:** `bloomify_token`; frontend gửi cookie kèm request. Dùng cho `/api/account`, `/api/cart`, `/api/orders` và các route yêu cầu thiết kế dành cho khách hàng.
- **Bearer auth:** `Authorization: Bearer <JWT>`; used by `/api/v1/admin/*` and its matching admin UI client.
- **Chat AI khách:** cookie `bloomify_ai_session` riêng; không cần đăng nhập tài khoản khách hàng.
- **Công khai:** các GET danh mục/sản phẩm và endpoint trạng thái gốc.

### 9.3 Danh sách endpoint

Phần lớn request body có định dạng JSON. `sendSuccess` means `{success:true,data:<value>,error:null,meta:<value|null>}`; `sendError` means `{success:false,data:null,error:{code,message},meta:null}`. Endpoints using legacy handlers return their listed raw/message response instead. Lỗi xác thực có thể trả 401; lỗi quyền hạn trả 403. Kiểm tra trường cụ thể được tóm tắt theo từng endpoint; cột cuối ghi tệp triển khai.

#### Kiểm tra trạng thái, danh mục và sản phẩm công khai

| Phương thức / endpoint | Quyền truy cập | Tham số / query / body | Phản hồi thành công | Kiểm tra / lỗi | Tệp triển khai |
|---|---|---|---|---|---|
| `GET /` | Public | None | 200 `{message}` welcome JSON. | 500 if startup has not completed; listener starts only after DB/index init. | `server.js` |
| `GET /api/products` | Public | Query: `q`, `categoryId`, `sort`, `productType`, `isFeatured`, `page`, `limit`. | 200 catalog object with `items` and pagination. | 400 invalid query; 500 catalog failure. Public page size max 12. | `publicCatalogController`, `productService` |
| `GET /api/products/:id` | Public | Path `id`. | 200 public product detail. | 404 invalid/not-public ID; 500 lookup failure. | `publicCatalogController`, `productService` |
| `GET /api/categories` | Public | None. | 200 active category tree. | 500 category query failure. | `publicCatalogController`, `productService` |
| `GET /api/v1/products` | Public | Query `page`, `limit`, `category`, `search`, `sort`. | 200 standard envelope with product array and pagination metadata. | 400 invalid IDs where applied; 500 handled by Express error middleware. | `productController` |
| `GET /api/v1/products/:productId` | Public | Path `productId`. | 200 standard envelope with product DTO. | 400 invalid ID; 404 unavailable/not found. | `productController` |
| `GET /api/v1/categories/active` | Public | None. | 200 standard envelope with active categories. | 500 handled by Express error middleware. | `categoryController` |

#### Xác thực và tài khoản

| Phương thức / endpoint | Quyền truy cập | Tham số / query / body | Phản hồi thành công | Kiểm tra / lỗi | Tệp triển khai |
|---|---|---|---|---|---|
| `POST /api/auth/register` | Public | `{fullName,email,phone?,password}` | 201 `{message,user}`; role assigned CUSTOMER. | 400 invalid fields; 409 email exists; 500 internal. Password 8–64 chars, ≤72 UTF-8 bytes. | `authController.register`, `User` |
| `POST /api/auth/register/send-otp` | Công khai | `{email}` | 200 kèm thông báo đã gửi OTP. | 400 email sai định dạng; 409 email đã đăng ký; 429 vượt giới hạn gửi; 500 lỗi SMTP/cấu hình. | `authController`, `otpService`, `emailService` |
| `POST /api/auth/register/verify-otp` | Công khai | `{email,otp}` | 200 kèm thông báo xác minh và `verificationToken` dùng một lần (hiệu lực 10 phút). | 400 OTP sai/hết hạn; 429 vượt số lần thử; 500 lỗi nội bộ. | `authController`, `otpService` |
| `POST /api/auth/forgot-password/send-otp` | Công khai | `{email}` | 200 với thông báo chung, không tiết lộ email có tài khoản hay không. | 400 email sai định dạng; 429 vượt giới hạn gửi; 500 lỗi SMTP/cấu hình. | `authController`, `otpService`, `emailService` |
| `POST /api/auth/forgot-password/verify-otp` | Công khai | `{email,otp}` | 200 kèm thông báo xác minh và `resetToken` dùng một lần (hiệu lực 10 phút). | 400 OTP sai/hết hạn; 429 vượt số lần thử; 500 lỗi nội bộ. | `authController`, `otpService` |
| `POST /api/auth/forgot-password/reset` | Công khai | `{email,resetToken,newPassword}` | 200 kèm thông báo đặt lại mật khẩu thành công. | 400 mật khẩu/token sai; 401 token sai/hết hạn; 500 lỗi nội bộ. | `authController`, `otpService` |
| `POST /api/auth/login` | Public | `{email,password}` | 200 `{message,user}` and sets `bloomify_token` cookie. | 400 missing/invalid email; 401 invalid credentials; 403 unavailable account; 500 internal/config. | `authController.login` |
| `POST /api/auth/google` | Public | `{credential,mode?}` | 200/201 `{message,user}` and sets cookie. | 401 invalid credential; 4xx account conflict; 500 Google config/network error. | `authController.loginWithGoogle`, `googleAuthService` |
| `POST /api/auth/logout` | Public/session optional | No required body. | 200 `{message}` and clears auth cookie. | Normally 200. | `authController.logout` |
| `GET /api/auth/me` | Cookie-authenticated | Cookie `bloomify_token`. | 200 `{user}` current session DTO. | 401 invalid/missing session. | `authController.getCurrentSession`, auth middleware |
| `POST /api/v1/auth/login` | Public | `{email,password}` | 200 standard envelope with `{token,user}`. Admin client stores token in session storage. | 400 missing fields; 401 invalid credentials; 403 inactive account; 500 missing JWT config. | `authController.loginV1` |
| `GET /api/account/profile` | Cookie + CUSTOMER | None. | 200 `{user}` profile DTO. | 401 unauthenticated; 500 internal. | `accountController`, `accountService` |
| `PATCH /api/account/profile` | Cookie + CUSTOMER | `{fullName,phone?,address?}`. | 200 `{message,user}`. | 400 field validation; 401 missing session/account; 500 internal. | `accountController`, `accountService` |
| `PATCH /api/account/password` | Cookie + CUSTOMER | `{currentPassword,newPassword}`. | 200 `{message}`. | 400 validation/password-not-set; 401 wrong current password/session; 500 internal. | `accountController`, `accountService` |

#### Giỏ hàng và đơn hàng khách hàng

| Phương thức / endpoint | Quyền truy cập | Tham số / query / body | Phản hồi thành công | Kiểm tra / lỗi | Tệp triển khai |
|---|---|---|---|---|---|
| `GET /api/cart` | Cookie + CUSTOMER | None. | 200 raw cart DTO: items, total quantity, subtotal/total, version. | 401/403; 500 cart error. | `cartController`, `cartService` |
| `POST /api/cart/items` | Cookie + CUSTOMER | `{productId,quantity}`. | 200 updated raw cart DTO. | 400 invalid ID/quantity; 404 product missing; 409 unavailable/stale cart; 500. | `cartController`, `cartService` |
| `PATCH /api/cart/items/:productId` | Cookie + CUSTOMER | `{quantity,version}`. | 200 updated raw cart DTO. | 400 invalid data; 404 item missing; 409 stale version; 500. | `cartController`, `cartService` |
| `DELETE /api/cart/items/:productId` | Cookie + CUSTOMER | JSON body `{version}`. | 200 updated raw cart DTO. | 400 invalid version; 404 cart item missing; 409 stale cart; 500. | `cartController`, `cartService` |
| `POST /api/cart/items/:productId/confirm-price` | Cookie + CUSTOMER | `{version}`. | 200 updated raw cart DTO with reviewed current price. | 400 invalid version; 404 item/product missing; 409 stale cart; 500. | `cartController`, `cartService` |
| `POST /api/orders` | Cookie + CUSTOMER | Header `Idempotency-Key`; body `{recipientName,recipientPhone,shippingAddress}`. | 201 new order raw DTO; 200 matching replay. | 400 invalid recipient/key/empty cart; 409 cart changes or key reused with different recipient fields; 503 transaction unsupported; 500. | `orderController`, `orderService` |
| `GET /api/orders` | Cookie + CUSTOMER | None. | 200 raw array of own order DTOs. | 401/403; 500. | `orderController`, `orderService` |
| `GET /api/orders/:id` | Cookie + CUSTOMER | Path `id`. | 200 raw owned order DTO. | 404 not found/not owned; 500. | `orderController`, `orderService` |
| `PATCH /api/orders/:orderId/cancel` | Cookie + CUSTOMER | `{reason?}`. | 200 raw updated order. | 404 missing/not owned; 409 unless PENDING; 401/403. | `orderController.cancelCustomerOrder` |
| `PATCH /api/v1/orders/:orderId/cancel` | Bearer JWT + CUSTOMER | `{reason?}`. | 200 standard? Controller returns raw order DTO in this handler. | Same cancellation restrictions; auth errors. | `api/v1/orderRoutes`, `orderController` |

#### Yêu cầu thiết kế hoa và danh sách xử lý của quản trị viên

| Phương thức / endpoint | Quyền truy cập | Tham số / query / body | Phản hồi thành công | Kiểm tra / lỗi | Tệp triển khai |
|---|---|---|---|---|---|
| `GET /api/custom-flower-requests/available-flowers` | Cookie + CUSTOMER | Query `q`, `page`, `limit` (limit capped at 12). | 200 standard envelope containing available individual flower items and page metadata. | 400 invalid query/page/limit; 401/403; 500. | `customFlowerRequestController`, service |
| `POST /api/custom-flower-requests` | Cookie + CUSTOMER | `{items:[{productId,quantity}],recipientName,recipientPhone,shippingAddress,note?,referenceImages?,preferredDate?}`. | 201 standard envelope containing request DTO/code. | 400 validation; 401/403; 404 unavailable product; 500. | `customFlowerRequestController`, `customFlowerRequestService` |
| `GET /api/custom-flower-requests/my-requests` | Cookie + CUSTOMER | Query `page`, `limit`. | 200 standard envelope with own requests and pagination. | 400 invalid paging; 401/403; 500. | `customFlowerRequestController`, service |
| `GET /api/custom-flower-requests/my-requests/:id` | Cookie + CUSTOMER | Path request ID. | 200 standard envelope with owned request DTO. | 400 invalid ID; 404 missing/not owned; 401/403. | `customFlowerRequestController`, service |
| `GET /api/admin/custom-flower-requests` | Bearer JWT + ADMIN | Query `search`, `status`, `page`, `limit`. | 200 envelope chuẩn với danh sách yêu cầu và phân trang. | 400 trạng thái/tìm kiếm/phân trang sai; 401/403; 500. | `adminCustomFlowerRequestRoutes`, controller/service |
| `GET /api/admin/custom-flower-requests/:id` | Bearer JWT + ADMIN | ID yêu cầu trong path. | 200 envelope chuẩn với DTO yêu cầu/khách hàng. | 400 ID sai; 404 không tìm thấy; 401/403. | `customFlowerRequestController` |
| `PATCH /api/admin/custom-flower-requests/:id/status` | Bearer JWT + ADMIN | `{status,rejectionReason?}`. | 200 envelope chuẩn với yêu cầu đã cập nhật. | 400 trạng thái/body/lý do sai; 404 không tìm thấy; 409 chuyển trạng thái/xung đột dữ liệu cũ; 401/403. | `customFlowerRequestController`, service |

#### Chat AI dành cho khách

| Phương thức / endpoint | Quyền truy cập | Tham số / query / body | Phản hồi thành công | Kiểm tra / lỗi | Tệp triển khai |
|---|---|---|---|---|---|
| `POST /api/ai/conversations` | Guest session cookie | `{}` or empty JSON. | 201 standard envelope `{conversation:{id,status,createdAt,updatedAt,lastMessageAt}}`. | 500 DB error. | `aiChatController`, `aiChatService` |
| `GET /api/ai/conversations` | Guest session cookie | Query `page`, `limit`. | 200 envelope with active owned conversations and pagination. | 400 invalid page/limit; 500. | `aiChatController`, service |
| `GET /api/ai/conversations/:conversationId/messages` | Guest session cookie | Path conversation ID; query `page`,`limit`. | 200 envelope with ordered messages and pagination. | 400 invalid paging; 404 missing/non-owned/expired; 500. | `aiChatController`, service |
| `POST /api/ai/conversations/:conversationId/messages` | Guest session cookie | `{content,clientMessageId}`. | 200 envelope with user/assistant messages, conversation, provider usage and replay flag. | 400 invalid/PII; 404 non-owned; 409 busy/duplicate in progress; 429 rate/quota; 503/504 provider error; 500. | `aiChatController`, AI middleware/service/provider |

#### Bảng điều khiển, danh mục, sản phẩm, khách hàng và đơn hàng của quản trị viên

Tất cả endpoint dưới đây yêu cầu `Authorization: Bearer <JWT>` và tài khoản đã xác thực có vai trò `ADMIN`. Phản hồi thành công của admin dùng cấu trúc `{success,data,error,meta}`.

| Phương thức / endpoint | Tham số / query / body | Dữ liệu trả về | Kiểm tra / lỗi | Tệp triển khai |
|---|---|---|---|---|
| `GET /api/v1/admin/dashboard` | None. | Counts by product/customer/order/request status; revenue submetrics; generated timestamp in meta. | 401/403; partial metric failures may produce null values. | Dashboard controller |
| `GET /api/v1/admin/categories` | Query `search?`, `status?`, `page?`, `limit?`. | Category list with product count, pagination meta. | 400/401/403/500. | Category controller |
| `POST /api/v1/admin/categories` | `{name,description?,image?}`. | 201 created category. | 400 empty/invalid name; 409 duplicate; 401/403/500. | Category controller |
| `GET /api/v1/admin/categories/:categoryId` | Path ID. | Category detail. | 400 invalid ID; 404 missing; 401/403. | Category controller |
| `PUT /api/v1/admin/categories/:categoryId` | Partial supported fields `{name?,description?,image?}`. | Updated category. | 400 no fields/invalid value; 409 duplicate; 404 missing; 401/403. | Category controller |
| `PATCH /api/v1/admin/categories/:categoryId/status` | `{status:ACTIVE\|INACTIVE}`. | Updated category status. | 400 invalid ID/status; 404 missing; 401/403. | Category controller |
| `GET /api/v1/admin/products` | Query `search?`, `category?`, `availability?`, `page?`, `limit?`. | Product list and pagination. | 400? invalid filters are mostly ignored/normalized; 401/403/500. | Product controller |
| `POST /api/v1/admin/products` | `{name,price,category,description?,image?,productType?,isFeatured?}`. | 201 product. | 400 invalid fields/type/featured; 404 category; category must be active; 401/403. | Product controller |
| `GET /api/v1/admin/products/:productId` | Path ID. | Product detail. | 400 invalid ID; 404 missing; 401/403. | Product controller |
| `PUT /api/v1/admin/products/:productId` | Product field object as create, with omitted values merged from current record. | Updated product. | 400 invalid fields/category state; 404 product/category; 401/403. | Product controller |
| `DELETE /api/v1/admin/products/:productId` | Path ID; no body. | 200 updated product marked unavailable (soft delete). | 400 invalid ID; 404 missing; 401/403. | Product controller |
| `PATCH /api/v1/admin/products/:productId/availability` | `{availability:AVAILABLE\|UNAVAILABLE}`. | Updated product status. | 400 invalid ID/status; 404 missing; 401/403. | Product controller |
| `GET /api/v1/admin/customers` | Query `search?`, `status?`, `page?`, `limit?`. | Customer list and pagination. | 401/403; invalid status is ignored unless valid status supplied. | Admin customer controller |
| `GET /api/v1/admin/customers/:customerId` | Path ID. | Customer summary without password. | 400 invalid ID; 404 missing/non-customer; 401/403. | Admin customer controller |
| `PATCH /api/v1/admin/customers/:customerId/status` | `{status:ACTIVE\|INACTIVE}`. | Updated customer summary. | 400 invalid ID/status; 404 missing/non-customer; 401/403. | Admin customer controller |
| `GET /api/v1/admin/orders` | Query `search?`, `status?`, `page?`, `limit?`. | Orders with user/cancellation summaries and pagination. | 400 invalid status; 401/403; 500. | Order controller |
| `GET /api/v1/admin/orders/:orderId` | Path ID. | Order detail with user/cancellation summaries. | 400 invalid ID; 404 missing; 401/403. | Order controller |
| `PATCH /api/v1/admin/orders/:orderId/status` | `{status,reason?}`. | Updated order. | 400 invalid status/reason; 404 missing; 409 invalid/stale transition; 401/403. | Order controller |

Ví dụ request cho các thao tác chính:

```http
POST /api/auth/register
Content-Type: application/json

{"fullName":"Example Customer","email":"customer@example.test","phone":"0900000000","password":"<local-test-password>"}
```

```http
POST /api/orders
Content-Type: application/json
Idempotency-Key: <random-unique-key>
Cookie: bloomify_token=<browser-managed-cookie>

{"recipientName":"Example Recipient","recipientPhone":"0900000000","shippingAddress":"Example address"}
```

```http
POST /api/ai/conversations/<conversation-id>/messages
Content-Type: application/json
Cookie: bloomify_ai_session=<browser-managed-cookie>

{"content":"Tôi muốn chọn hoa sinh nhật","clientMessageId":"msg-12345678"}
```

## 10. Triển khai xác thực và bảo mật

- **Registration:** input validation and email normalization occur in `authController`; user role is fixed to `CUSTOMER`; `User` pre-save middleware hashes password with bcryptjs.
- **Password validation:** registration requires 8–64 characters and ≤72 UTF-8 bytes; account password change applies the same length/byte rule. Schema `minlength:6` is a secondary data constraint.
- **JWT:** HS256, subject is user ID; auth middleware verifies algorithm and user existence/status. Startup rejects missing or under-32-byte `JWT_SECRET`.
- **Session types:** customer flows use HTTP-only cookie; admin v1 flow uses Bearer JWT stored in sessionStorage by frontend. Admin token is removed after a 401 event, but sessionStorage is still accessible to same-origin JavaScript.
- **Role authorization:** `authorizeAdminMiddleware` checks `ADMIN`; `requireRole("CUSTOMER")` guards customer feature routers. Protected backend route group applies middleware independently of React route visibility.
- **Ownership:** cart lookup and customer order/request services scope records by `req.user.id`; account APIs do not accept a target user ID from clients.
- **Validation:** key payloads are validated in backend controllers/services and schemas. Frontend validation supports UX but is not the only enforcement.
- **CORS/origin:** CORS uses `CLIENT_URL`; `verifyOrigin` checks Origin for POST/PUT/PATCH/DELETE requests. Deployments must set exact frontend origins.
- **External keys:** Gemini secret is read only by backend provider. Google client ID is an identifier; token verification checks audience through Google Auth Library.
- **AI privacy:** input PII patterns are blocked, output containing detected PII is replaced by safe response, provider body/prompt is not logged.
- **Limitations:** no dedicated rate limiter for all APIs was found; AI rate limit includes an in-memory 10-second per-session limiter and Mongo usage counters. No security penetration test is reported.

## 11. Hướng dẫn kiểm thử

### 11.1 Chiến lược kiểm thử

Repository có các bài kiểm thử service/controller/route backend dùng `node:test` tích hợp trong Node.js và kiểm thử component/page/service frontend dùng Vitest, Testing Library và jsdom. Đây là bằng chứng từ mã nguồn; đợt rà soát này không chạy kiểm thử.

### 11.2 Kiểm thử đơn vị

Kiểm thử dạng unit ở backend bao phủ service tài khoản/giỏ/đơn/sản phẩm/yêu cầu thiết kế, dashboard controller, chat AI và service xác thực Google. Kiểm thử frontend chạy page, context, component và lớp service với mock.

### 11.3 Kiểm thử tích hợp

Có một số kiểm thử route/controller backend, bao gồm các trường hợp route/controller yêu cầu thiết kế. Không thấy bộ kiểm thử E2E tự động toàn stack dùng MongoDB+Express đang chạy trong các thư mục test đã kiểm tra.

### 11.4 Kiểm thử API và xác thực

Không tìm thấy collection Postman/Insomnia hoặc đặc tả OpenAPI được sinh và lưu trong repository. Có thể kiểm tra API thủ công bằng curl/HTTP client với máy chủ local. Kiểm tra xác thực cần dùng cookie jar cho route khách hàng và header Bearer cho route admin v1.

### 11.5 Kiểm thử frontend

Vitest chạy trong jsdom, dùng `frontend/src/test/setup.js` và `@testing-library/jest-dom/vitest`. Các bài kiểm thử dùng React Testing Library. Chưa thấy bộ tự động hóa trình duyệt.

### 11.6 Lệnh chạy kiểm thử

```bash
cd backend
npm test

cd ../frontend
npm test
```

Các lệnh kiểm tra liên quan:

```bash
cd frontend
npm run lint
npm run build
```

### 11.7 Kết quả và giới hạn kiểm thử

**Trạng thái chạy kiểm thử trong lần làm tài liệu này: CHƯA CHẠY.** Không đưa ra kết quả đạt/trượt hoặc tỷ lệ bao phủ. Dự án có mã kiểm thử nhưng chưa thực thi trong đợt này. E2E, live MongoDB transaction, Google OAuth, and Gemini provider behavior remain unverified.

## 12. Hướng dẫn triển khai (quy trình dự kiến)

### 12.1 Tổng quan triển khai

Đây là kiến trúc dự kiến, chưa phải hệ thống đã triển khai: phục vụ bản build tĩnh Vite từ dịch vụ hosting tĩnh, chạy Express trên nền tảng hỗ trợ Node.js và kết nối tới MongoDB replica set/Atlas được quản lý. Chưa xác nhận nhà cung cấp hoặc cấu hình môi trường production.

### 12.2 Triển khai frontend

1. Configure production `VITE_API_URL`, `VITE_API_BASE_URL`, and optional public OAuth/contact values before build.
2. Build with the existing script: `npm --prefix frontend run build`.
3. Publish `frontend/dist` on the chosen static host and configure SPA fallback so client routes return `index.html`.
4. Configure the production origin in backend `CLIENT_URL`.

Nhà cung cấp hosting và URL **chưa được chọn/xác minh**.

### 12.3 Triển khai backend

1. nnstall backend dependencies from lockfile (`npm ci` in `backend/`).
2. Supply secrets through the hosting platform's secret/environment manager, not a committed `.env`.
3. Set `NODE_ENV=production`, `PORT` according to host, `MONGODB_URI`, `JWT_SECRET` (≥32 bytes), and exact `CLIENT_URL`.
4. Start using existing script `npm --prefix backend start` or the host's configured working directory `backend` with `npm start`.
5. Ensure uploaded/static assets under `backend/upload` are included or replace with a persistent asset strategy before deployment. No cloud asset storage adapter is present.

Nhà cung cấp backend và URL **chưa được chọn/xác minh**.

### 12.4 Cấu hình database

Dùng MongoDB replica set hoặc dịch vụ quản lý tương thích vì checkout và lưu tin nhắn AI sử dụng transaction. Trước khi phục vụ người dùng, hãy cấu hình quyền truy cập mạng, tài khoản database theo nguyên tắc quyền tối thiểu, URI hỗ trợ TLS, chính sách sao lưu/lưu trữ và các chỉ mục. Không chạy seed trên production.

### 12.5 Biến môi trường production

Backend: `PORT`, `NODE_ENV`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL` và các biến tùy chọn `JWT_EXPIRES_IN*`, `MONGODB_DNS_SERVERS`, `GOOGLE_CLIENT_ID`, `GEMINI_API_KEY`, `AI_CHAT_MAX_*` tùy nhu cầu.

Frontend lúc build: `VITE_API_URL`, `VITE_API_BASE_URL`, tùy chọn `VITE_GOOGLE_CLIENT_ID`, `VITE_SHOP_CONTACT_URL`. Giá trị frontend là công khai; không đặt thông tin xác thực backend ở đây.

### 12.6 Cấu hình CORS và cookie

Đặt `CLIENT_URL` đúng bằng origin frontend production; chỉ phân cách bằng dấu phẩy khi cần nhiều origin đáng tin cậy. Dùng HTTPS để `NODE_ENV=production` bật cookie xác thực Secure. Trước khi phát hành, kiểm tra cookie hoạt động đúng với cách bố trí domain frontend/backend đã chọn.

### 12.7 Lệnh build và khởi động

```bash
npm --prefix frontend ci
npm --prefix frontend run build
npm --prefix backend ci
npm --prefix backend start
```

Các lệnh này sử dụng script hiện có trong package. Việc tích hợp hosting và hành vi khi chạy chưa được xác minh.

### 12.8 Kiểm tra sau triển khai

- Xác nhận log backend báo kết nối MongoDB thành công và máy chủ bắt đầu lắng nghe.
- Kiểm tra `GET /` trả về JSON chào mừng theo triển khai.
- Kiểm tra endpoint danh mục/danh sách sản phẩm công khai.
- Xác minh CORS và đăng nhập khách hàng bằng cookie từ origin frontend đã triển khai.
- Xác minh quyền Bearer của admin và việc từ chối tài khoản không phải admin.
- Thử checkout bằng giỏ thử có thể xóa và database hỗ trợ transaction; xác nhận luồng không đồng nghĩa đã thanh toán.
- Xác minh yêu cầu thiết kế, chuyển trạng thái, cấu hình nhà cung cấp AI, chỉ mục TTL, tệp tĩnh, log và bản sao lưu.
- Kiểm tra chính sách source map/secret của production và bảo đảm không công khai tệp `.env`.

### 12.9 Trạng thái triển khai

**Dự án chưa được triển khai production. Hướng dẫn trong mục này mô tả quy trình dự kiến, chưa được kiểm chứng trên môi trường production.**

## 13. Khắc phục sự cố

| Sự cố | Nguyên nhân có thể | Cách xử lý |
|---|---|---|
| Backend exits with `MONGODB_URI is missing` | `backend/.env` absent, wrong working setup, or value blank. | Copy backend example to `.env`, set URI, restart. Backend loader resolves that file explicitly. |
| `querySrv ECONNREFUSED` / SRV lookup failure | Current network DNS blocks/fails Atlas SRV lookup. | Check Atlas hostname and Network Access; try another resolver through optional `MONGODB_DNS_SERVERS`; restart backend. |
| MongoDB connection timeout/refused | DB stopped, IP not allowed, wrong URI/credentials, or network egress blocked. | Confirm cluster state, current public IP allow-list, database user, and connection string without exposing it in logs. |
| Checkout returns `TRANSACTIONS_UNAVAILABLE` | MongoDB topology does not support transactions, e.g. standalone local server. | Use MongoDB Atlas or configure local replica set. |
| `JWT_SECRET` startup configuration error | ởissing or fewer than 32 UTF-8 bytes. | Generate a random secret and set only in `backend/.env`/secret store. |
| 401 on customer route | ởissing/expired cookie or Axios not sending credentials. | Use login path; ensure frontend requests use `withCredentials` and browser accepts local cookies. |
| 401/403 on admin route | ởissing/expired Bearer token or non-admin role. | Sign in as active admin through admin login flow; do not rely on URL guard alone. |
| CORS/origin rejection | `CLIENT_URL` does not exactly match browser origin, including scheme/port. | Set correct origin(s), restart backend, and check browser request origin. |
| Frontend cannot reach API | Wrong `VITE_API_URL`/`VITE_API_BASE_URL`, backend not listening, or changed port. | Verify URL values and backend root response; restart Vite after env changes. |
| Google sign-in unavailable | Client ID missing/mismatched, OAuth origin not configured, or Google network error. | Configure matching browser/server client ID and authorized origin in Google console. |
| AI reports not configured/provider unavailable | `GEMINI_API_KEY` missing, quota/provider/network problem, or request limit reached. | Set backend key if using the feature; check provider availability and configured quota without logging key. |
| Vite install/build fails due Node | Node version below Vite dependency engine requirement. | Use supported Node 20.19+, 22.12+, or compatible newer release; reinstall with `npm ci`. |
| Seed appears to remove data | Seed intentionally deletes selected collections. | Use only disposable local database; restore from backup if a wrong DB was targeted. |

## 14. Hướng dẫn bảo trì và phát triển

### Thêm trang frontend

1. Thêm trang trong `frontend/src/pages/` (hoặc `pages/admin/` cho màn hình quản trị).
2. Thêm route trong `frontend/src/App.jsx`; bọc trang khách hàng/quản trị bằng route guard hiện có khi phù hợp.
3. Dùng service trong `frontend/src/services/` thay vì viết URL request trực tiếp trong trang.
4. Chỉ dùng Context cho state được chia sẻ giữa các route/trang; khi phù hợp, giữ state biểu mẫu/loading ở phạm vi cục bộ.
5. Bổ sung trạng thái loading, rỗng, lỗi, thành công và thử lại phù hợp với luồng; thêm kiểm thử component/trang trong thư mục source tương ứng.

### Thêm endpoint/phân hệ backend

1. Thêm route vào nhóm phù hợp hiện có; tuân theo quy ước `/api` hoặc `/api/v1`, hoặc ghi rõ lý do cần nhóm mới.
2. Gắn middleware xác thực/vai trò cần thiết ở router hoặc endpoint.
3. Đặt validation request và ánh xạ HTTP status/DTO trong controller; đặt quy tắc nghiệp vụ có thể tái sử dụng trong service nếu module đang dùng service.
4. Dùng model Mongoose để lưu dữ liệu và không tin giá/ID chủ sở hữu do client gửi lên.
5. Trả cấu trúc phản hồi nhất quán với nhóm route và cập nhật bảng API trong tài liệu này.
6. Thêm kiểm thử theo mẫu `node:test` của Node hoặc Vitest/Testing Library phía frontend.

### Thêm/cập nhật model

1. Chỉ tạo/sửa schema trong `backend/models/` sau khi kiểm tra quan hệ và snapshot hiện có.
2. Khai báo rõ kiểu dữ liệu, ràng buộc bắt buộc/mặc định/enum/min/max, tham chiếu và chỉ mục.
3. Xem xét khả năng tương thích migration với dữ liệu seed hiện có và cách viết hoa trạng thái cũ.
4. Ghi lại ảnh hưởng của schema và migration/seed; không chạy seed có thao tác xóa trên dữ liệu quan trọng.

### Cập nhật cấu hình

1. Thêm biến chỉ dùng backend vào `backend/.env.example`; chỉ thêm biến an toàn phía trình duyệt có tiền tố `VITE_` vào `frontend/.env.example`.
2. Chỉ đọc biến backend qua `process.env` sau khi nạp `config/loadEnv.js` dùng chung; không đưa secret vào frontend.
3. Cập nhật bảng biến trong README và tài liệu này; giữ các tệp `.env` thật ngoài Git.

### Xử lý lỗi và tài liệu

- Ưu tiên lỗi validation rõ ràng và thông báo an toàn; không trả stack trace hoặc nội dung phản hồi từ nhà cung cấp.
- Duy trì kiểm tra quyền sở hữu và vai trò ở backend ngay cả khi frontend có route guard.
- Cập nhật yêu cầu chức năng, ca sử dụng, quy tắc nghiệp vụ, danh mục route, schema và ma trận truy vết khi hành vi thay đổi.
- Đánh dấu rõ tính năng dự kiến và hành vi chưa xác minh khi chạy; không xem tài liệu đặc tả là bằng chứng đã triển khai.

## 15. Tài liệu tham khảo

### Tài liệu trong dự án

- [README và thiết lập local](../README.md)
- [Đặc tả chức năng](FUNCTIONAL_SPECIFICATION.md)
- [Yêu cầu toàn dự án](../.sdd/requirements.md)
- [Quy ước dự án](../.sdd/constitution.md)
- [Danh mục tính năng](../.sdd/features/README.md)
- [Tài liệu kiến trúc AI](../.sdd/features/ai/BLOOMIFY_AI_ARCHITECTURE.md)
- [Tài liệu rà soát AI](../.sdd/features/ai/BLOOMIFY_AI_AUDIT.md)

### Tài liệu công nghệ chính thức

- [React documentation](https://react.dev/learn)
- [Vite environment variables and modes](https://vite.dev/guide/env-and-mode.html)
- [Vite build guide](https://vite.dev/guide/build.html)
- [Express 5 API reference](https://expressjs.com/en/5x/api/)
- [Mongoose schemas](https://mongoosejs.com/docs/guide.html)
- [Mongoose transactions](https://mongoosejs.com/docs/transactions.html)
- [MongoDB transactions](https://www.mongodb.com/docs/manual/core/transactions/)
- [Node.js test runner](https://nodejs.org/api/test.html)
- [Google server-side ID token verification](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token)
- [Gemini API getting started](https://ai.google.dev/gemini-api/docs/get-started)
