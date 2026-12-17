# Bloomify

Bloomify là website bán hoa trực tuyến. Khách có thể tìm và xem sản phẩm, tạo tài khoản, đặt hàng và theo dõi đơn; quản trị viên quản lý sản phẩm, danh mục, khách hàng, đơn hàng và yêu cầu đặt hoa.

## Công nghệ

- Frontend: React, Vite, React Router và Axios
- Backend: Node.js, Express và Mongoose
- Database: MongoDB
- Xác thực: JWT, bcryptjs và tùy chọn Google Sign-In

## Yêu cầu trước khi cài đặt

- Git
- Node.js **22.12 trở lên trong nhánh 22.x** và npm (cả frontend/backend khai báo `^22.12.0`)
- MongoDB replica set local đang chạy, hoặc một MongoDB Atlas cluster có thể truy cập từ máy của bạn. Checkout và lưu tin nhắn AI dùng transaction, nên MongoDB standalone không hỗ trợ đầy đủ các luồng này.

Frontend dùng Vite 8; các phiên bản Node thấp hơn yêu cầu trên có thể không chạy được.

## Lấy mã nguồn và cài dependencies

```bash
git clone https://github.com/manh12082005/Nhom9_git.git
cd Nhom9_git

cd backend
npm ci
cd ../frontend
npm ci
cd ..
```

Trên PowerShell cũng có thể dùng các lệnh `cd backend`, `cd ../frontend` và `cd ..` như trên.

## Cấu hình môi trường

Tạo hai file cấu hình từ mẫu:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Trên Windows PowerShell, nếu `cp` không hoạt động, dùng:

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

Mở `backend/.env` và điền ít nhất:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/bloomify
JWT_SECRET=thay-bang-chuoi-bi-mat-ngau-nhien-dai-it-nhat-32-byte
CLIENT_URL=http://localhost:5173
```

`JWT_SECRET` phải có ít nhất 32 byte. Có thể tạo chuỗi ngẫu nhiên bằng Node.js:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Sao chép kết quả vào `JWT_SECRET`. Không dùng ví dụ ở trên làm secret thật.

### Kết nối MongoDB

- **MongoDB local:** cài và khởi động MongoDB trước khi chạy backend. URI mẫu ở trên tạo/sử dụng database `bloomify` trên máy hiện tại. Nếu MongoDB local chạy standalone, các API cơ bản vẫn có thể dùng được nhưng checkout và lưu hội thoại AI có thể lỗi do không hỗ trợ transaction; cần cấu hình replica set local hoặc dùng Atlas cho các luồng này.
- **MongoDB Atlas:** tạo cluster và database user, thêm IP công cộng hiện tại vào **Network Access**, rồi thay `MONGODB_URI` bằng connection string Atlas. Thay phần `<password>` trong URI bằng mật khẩu database user; nếu mật khẩu có ký tự đặc biệt, URL-encode ký tự đó.
- Nếu mạng không phân giải được địa chỉ SRV của Atlas, có thể thử đặt `MONGODB_DNS_SERVERS=1.1.1.1,8.8.8.8` trong `backend/.env`, rồi khởi động lại backend.

`backend/.env.example` liệt kê các cấu hình tùy chọn khác. Google Sign-In cần cùng một Google Client ID ở `GOOGLE_CLIENT_ID` trong backend và `VITE_GOOGLE_CLIENT_ID` trong frontend. Tính năng chat AI cần `GEMINI_API_KEY`; các thiết lập giới hạn sử dụng có thể giữ mặc định.

> **Lưu ý về email OTP:** Đăng ký và đặt lại mật khẩu hỗ trợ gửi OTP qua Google Apps Script HTTPS hoặc SMTP Gmail. Mẫu `backend/.env.example` chọn `EMAIL_PROVIDER=google_apps_script`; cần điền `GOOGLE_APPS_SCRIPT_URL` và `GOOGLE_APPS_SCRIPT_SECRET`. Secret phải trùng với thuộc tính `SCRIPT_SHARED_SECRET` trong Apps Script. Muốn dùng SMTP, đặt `EMAIL_PROVIDER=smtp` và cấu hình `SMTP_USER`, `SMTP_PASS`; Gmail cần mật khẩu ứng dụng. Hướng dẫn Apps Script chi tiết ở [backend/scripts/GOOGLE_APPS_SCRIPT.md](backend/scripts/GOOGLE_APPS_SCRIPT.md).

Mở `frontend/.env` và dùng các URL mặc định cho chạy local:

```env
VITE_API_URL=http://localhost:5000
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

Nếu backend chạy ở host hoặc port khác, cập nhật cả hai URL cho khớp. Các biến `VITE_*` được đưa vào mã frontend khi chạy/build, vì vậy không đặt secret hoặc mật khẩu trong đó.

### Phân chia biến môi trường

| File | Biến | Trách nhiệm |
|---|---|---|
| `backend/.env` | `PORT`, `NODE_ENV` | Cổng API và chế độ chạy backend. |
| `backend/.env` | `MONGODB_URI`, `MONGODB_DNS_SERVERS` | Kết nối MongoDB và DNS tùy chọn cho Atlas. |
| `backend/.env` | `JWT_SECRET`, `JWT_EXPIRES_IN`, `JWT_EXPIRES_IN_CUSTOMER`, `JWT_EXPIRES_IN_ADMIN` | Ký JWT và thời hạn phiên. `JWT_EXPIRES_IN` dùng cho endpoint đăng nhập versioned; hai biến theo role dùng cho phiên khách/admin chính. |
| `backend/.env` | `CLIENT_URL`, `CORS_ORIGIN` | Origin frontend được Express cho phép qua CORS và kiểm tra origin. `CORS_ORIGIN` được ưu tiên; có thể khai báo nhiều origin, phân cách bằng dấu phẩy. |
| `backend/.env` | `GOOGLE_CLIENT_ID` | Backend xác minh Google ID token. |
| `backend/.env` | `GEMINI_API_KEY`, `AI_CHAT_MAX_*` | Khóa Gemini và giới hạn sử dụng AI phía server. Giới hạn chỉ có thể thấp hơn hoặc bằng ngưỡng cứng trong code. |
| `backend/.env` | `EMAIL_PROVIDER`, `GOOGLE_APPS_SCRIPT_URL`, `GOOGLE_APPS_SCRIPT_SECRET` | Chọn `google_apps_script` để gửi OTP qua HTTPS; secret backend phải khớp với `SCRIPT_SHARED_SECRET` trong Apps Script. |
| `backend/.env` | `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Cấu hình gửi OTP qua Gmail SMTP khi `EMAIL_PROVIDER=smtp`. Dùng mật khẩu ứng dụng Gmail. |
| `frontend/.env` | `VITE_API_URL`, `VITE_API_BASE_URL` | URL backend dùng cho API legacy/root và API `/api/v1`. |
| `frontend/.env` | `VITE_GOOGLE_CLIENT_ID` | Google OAuth client ID công khai cần cho Google Sign-In trong trình duyệt; đặt cùng client ID với backend. Đây không phải client secret. |
| `frontend/.env` | `VITE_SHOP_CONTACT_URL` | Địa chỉ liên hệ công khai do chủ cửa hàng xác nhận, dùng trong giao diện chat. |

Backend chỉ nạp `backend/.env`; file `.env` ở thư mục gốc không được backend sử dụng. Không đưa `MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY` hoặc bất kỳ secret nào vào biến `VITE_*`.

## Tạo dữ liệu mẫu

Sau khi MongoDB hoạt động và `backend/.env` đã có `MONGODB_URI`, có thể nạp danh mục, sản phẩm và tài khoản demo:

```bash
cd backend
npm run seed
cd ..
```

Tài khoản demo:

- Admin: `admin@bloomify.com` / `123456`
- Khách hàng: `customer@bloomify.com` / `123456`

**Cảnh báo:** seed xóa dữ liệu cũ trong các collection User, Category, Product, Cart và Order trước khi tạo dữ liệu mẫu. Chỉ chạy trên database phát triển; không chạy trên dữ liệu cần giữ. Mật khẩu demo chỉ dùng local.

## Chạy ứng dụng

### Chạy cả frontend và backend

Từ thư mục gốc repository:

```bash
npm start
```

Frontend thường chạy tại <http://localhost:5173> và backend tại <http://localhost:5000>. Nhấn `Ctrl+C` để dừng.

### Chạy riêng từng phần

Mở hai terminal tại thư mục gốc.

Terminal 1 — backend:

```bash
cd backend
npm run dev
```

Terminal 2 — frontend:

```bash
cd frontend
npm run dev
```

Vite sẽ in địa chỉ frontend trong terminal. Backend chỉ khởi động sau khi kết nối MongoDB thành công. Nếu đổi mạng và Atlas báo lỗi DNS hoặc kết nối, kiểm tra Network Access của Atlas và khả năng truy cập MongoDB từ mạng mới.

## Deploy Vercel và Render

Frontend hiện được cấu hình cho Vercel trong `frontend/vercel.json`; backend là Express service riêng. Cần đặt URL backend vào frontend và cho backend biết origin Vercel để API/cookie hoạt động xuyên domain.

### Vercel

- Root Directory: `frontend`
- Build Command: `npm run build`
- Output Directory: `dist`
- Environment Variables:
  - `VITE_API_URL=https://<backend-render-domain>`
  - `VITE_API_BASE_URL=https://<backend-render-domain>/api/v1`
  - `VITE_GOOGLE_CLIENT_ID` nếu bật Google Sign-In

Thay `<backend-render-domain>` bằng domain backend Render thật, không thêm dấu `/` ở cuối URL gốc.

### Render

- Root Directory: `backend`
- Build Command: `npm ci`
- Start Command: `npm start`
- Dùng Node.js `22.x` phiên bản `22.12` trở lên.
- Environment Variables tối thiểu: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET` (ít nhất 32 byte) và `CORS_ORIGIN=https://bloomifyflower.vercel.app`. `CORS_ORIGIN` được ưu tiên hơn `CLIENT_URL`.
- Để bật chat AI, đặt `GEMINI_API_KEY`.
- Để gửi OTP theo cấu hình hiện tại, đặt `EMAIL_PROVIDER=google_apps_script`, `GOOGLE_APPS_SCRIPT_URL` và `GOOGLE_APPS_SCRIPT_SECRET`. Secret phải trùng với `SCRIPT_SHARED_SECRET` trong Apps Script. Xem [hướng dẫn Google Apps Script](backend/scripts/GOOGLE_APPS_SCRIPT.md). Nếu chọn SMTP, đặt `EMAIL_PROVIDER=smtp` cùng các biến `SMTP_*` cần thiết.

Sau khi thay đổi environment variables, deploy/restart service để backend nạp cấu hình mới. Không đưa secret vào frontend hoặc Git.

## Lệnh hữu ích

Chạy từ thư mục `frontend/`:

- `npm run lint` — kiểm tra lint
- `npm run build` — tạo bản build production
- `npm test` — chạy frontend tests
- `npm run preview` — xem thử bản build

Chạy từ thư mục `backend/`:

- `npm test` — chạy backend tests
- `npm start` — chạy backend
- `npm run seed` — tạo lại dữ liệu demo (có xóa dữ liệu như cảnh báo ở trên)

## Cấu trúc repository

```text
backend/       Express API, cấu hình MongoDB, models, routes, services và seed
frontend/      Ứng dụng React/Vite
scripts/       Script chạy đồng thời frontend và backend
.sdd/          Đặc tả và kế hoạch tính năng
docs/          Đặc tả chức năng và hướng dẫn triển khai kỹ thuật
```

## Tài liệu dự án

- [Đặc tả chức năng](docs/FUNCTIONAL_SPECIFICATION.md)
- [Hướng dẫn triển khai kỹ thuật](docs/IMPLEMENTATION_GUIDE.md)
- [Hướng dẫn chạy dự án](README.md)

- [Yêu cầu chung](.sdd/requirements.md)
- [Hiến chương dự án](.sdd/constitution.md)
- [Danh sách tính năng](.sdd/features/README.md)
- [Bối cảnh repository](.sdd/shared_context.md)
- [Báo cáo audit Bloomify AI](.sdd/features/ai/BLOOMIFY_AI_AUDIT.md)
- [Kiến trúc Bloomify AI](.sdd/features/ai/BLOOMIFY_AI_ARCHITECTURE.md)
- [Kế hoạch triển khai Bloomify AI](.sdd/features/ai/BLOOMIFY_AI_IMPLEMENTATION_PLAN.md)
- [Tiến độ Bloomify AI](.sdd/features/ai/BLOOMIFY_AI_PROGRESS.md)
