# Bloomify – Website bán hoa trực tuyến

Bloomify là website giúp khách hàng khám phá sản phẩm hoa, chọn sản phẩm, đặt hàng và theo dõi trạng thái đơn. Admin quản lý danh mục, sản phẩm, tồn kho, đơn hàng và tài khoản khách.

> **Trạng thái hiện tại:** Backend đã có cấu hình Express, kết nối MongoDB, các model chính và dữ liệu seed. Giao diện Frontend hiện vẫn là màn hình khởi tạo Vite; các luồng bán hàng đang được đặc tả và phát triển.

## Công nghệ

- **Frontend:** React 19, Vite, React Router DOM, Axios, Bootstrap
- **Backend:** Node.js, Express 5, CommonJS
- **Database:** MongoDB với Mongoose
- **Xác thực dự kiến:** JWT và bcryptjs

## Cấu trúc repository

```text
backend/
  config/       Kết nối database
  models/       User, Category, Product, Cart, Order
  server.js     Express server
  seed.js       Tạo dữ liệu mẫu phát triển
frontend/
  src/          Ứng dụng React
.sdd/
  requirements.md  Yêu cầu sản phẩm chung
  constitution.md  Nguyên tắc kỹ thuật và làm việc nhóm
  features/        Spec theo từng lát cắt nghiệp vụ
  shared_context.md
.agents/
  AGENTS.md        Hướng dẫn cho coding agent
```

## Cài đặt và chạy

Cần cài Node.js và có MongoDB local hoặc một MongoDB URI có thể truy cập. Cài dependency một lần trong từng ứng dụng:

### Backend

Mở terminal tại thư mục gốc repository:

```powershell
cd backend
npm install
cd ..\frontend
npm install
cd ..
```

Thiết lập `backend/.env` dựa trên `backend/.env.example`, bao gồm `MONGODB_URI` và `JWT_SECRET`. Chạy cả backend và frontend từ thư mục gốc:

```powershell
npm start
```

Backend chạy trên cổng `5000`; Vite in địa chỉ frontend, thường là `http://localhost:5173/`. Nhấn `Ctrl+C` để dừng.

## Lệnh sẵn có

Trong thư mục gốc:

- `npm start` — chạy backend và frontend cùng lúc

Trong `frontend/`:

- `npm run dev` — chạy Vite ở chế độ phát triển
- `npm run lint` — chạy Oxlint
- `npm run build` — tạo bản build production
- `npm run preview` — xem thử bản build

Trong `backend/`:

- `npm run dev` — chạy server với Nodemon
- `npm start` — chạy server
- `npm run seed` — xóa dữ liệu trong các collection được seed rồi tạo lại dữ liệu mẫu

> Chỉ chạy seed trên database phát triển có thể xóa. Lệnh này xóa dữ liệu hiện có trong các collection mà seed sử dụng.

Hiện tại các package chưa khai báo test script.

## Đặc tả và quy trình

- [Yêu cầu chung](.sdd/requirements.md)
- [Hiến chương dự án](.sdd/constitution.md)
- [Danh sách lát cắt và thứ tự phụ thuộc](.sdd/features/README.md)
- [Bối cảnh repository](.sdd/shared_context.md)

Mỗi feature được phát triển theo lát cắt dọc gồm Backend/API, dữ liệu, giao diện, tích hợp và nghiệm thu. Hoàn thiện `spec.md` trước `plan.md`, rồi `tasks.md` và code.

## Bloomify AI

Phase 0 audit và kiến trúc đề xuất đã hoàn tất. Phase 1 đang chờ chốt LLM provider, chính sách phiên chat/lưu trữ và review đặc tả trước khi triển khai:

- [Báo cáo audit](docs/BLOOMIFY_AI_AUDIT.md)
- [Kiến trúc đề xuất](docs/BLOOMIFY_AI_ARCHITECTURE.md)
- [Kế hoạch Phase 0–7](docs/BLOOMIFY_AI_IMPLEMENTATION_PLAN.md)
- [Tiến độ](docs/BLOOMIFY_AI_PROGRESS.md)
- [Đặc tả Phase 1](.sdd/features/ai/feat-ai-chat/spec.md)
- [Kế hoạch kỹ thuật Phase 1](.sdd/features/ai/feat-ai-chat/plan.md)
- [Tasks Phase 1](.sdd/features/ai/feat-ai-chat/tasks.md)
