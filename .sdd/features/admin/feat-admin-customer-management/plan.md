# Kế hoạch triển khai: Quản lý tài khoản khách hàng (Admin Customer Management)

**Ngữ cảnh Speckit**: `feat-admin-customer-management` | **Đặc tả**: [spec.md](./spec.md)

**Đầu vào**: Đặc tả tính năng, model User hiện có, auth/access-control spec và giao diện Admin dự kiến.

## Tóm tắt

Xây dựng trang Admin tra cứu, lọc và xem thông tin cơ bản của tài khoản `CUSTOMER`; response được tạo theo allowlist để tuyệt đối loại password/password hash/JWT và trường bí mật. Admin chuyển `ACTIVE`/`INACTIVE`; tài khoản Inactive bị từ chối login và mỗi API request ngay theo status hiện hành trong DB.

## Bối cảnh kỹ thuật

**Ngôn ngữ/Phiên bản**: Node.js CommonJS, Express 5; React 19 + JSX, Vite  
**Phụ thuộc chính**: Mongoose, Axios, React Router DOM, Bootstrap, jsonwebtoken/bcryptjs cho auth hiện hữu  
**Lưu trữ**: MongoDB; `User` hiện có fullName, email, password, phone, address, role  
**Kiểm thử**: Chưa cấu hình test runner; kiểm tra response serialization và RBAC theo tiêu chí nghiệm thu  
**Nền tảng đích**: React SPA + Express REST API.

## Kiểm tra Constitution

| Điều khoản | Tuân thủ | Ghi chú |
|---|---|---|
| Tech Stack | ✅ | Dùng Mongoose/Express/React theo repo |
| Coding Standards | ✅ | PascalCase component, camelCase JS, kebab-case API |
| API Format | ✅ | JSON envelope `{ success, data, error, meta }` |
| DB Access | ✅ | Mongoose hiện hữu |
| Security & RBAC | ✅ | Mọi endpoint quản trị yêu cầu role `ADMIN` server-side |
| Sensitive data | ✅ | Response dùng allowlist; không serialize password/hash/token |

## Cấu trúc dự án

```text
backend/
├── models/User.js                     # Thêm status khi chính sách được chốt
├── routes/                            # Admin customer endpoints
├── controllers/                       # Search/detail/status handler
└── middleware/                        # Auth/RBAC dùng chung
frontend/src/
├── pages/admin/CustomerManagementPage.jsx
├── services/customerService.js
└── App.jsx                            # Route Admin
```

## Sơ đồ luồng xử lý chính

```text
CustomerManagementPage → adminCustomerService → /api/v1/admin/customers
→ authenticate → authorize(ADMIN) → controller
→ User.find({ role: CUSTOMER }) + explicit safe projection → response

Status mutation (deferred until policy approval) → validate allowed transition
→ persist status/session semantics → return safe customer DTO
```

## Hợp đồng API dự kiến

| Method / Path | Quyền | Hành vi |
|---|---|---|
| `GET /api/v1/admin/customers` | ADMIN | Tìm kiếm/phân trang Customer, chỉ trả trường cơ bản |
| `GET /api/v1/admin/customers/:customerId` | ADMIN | Chi tiết Customer theo allowlist |
| `PATCH /api/v1/admin/customers/:customerId/status` | ADMIN, sau khi chốt | Khóa/mở theo policy được duyệt |

Response dùng `{ success, data, error, meta }`. Allowlist hiện hành là `_id`, `fullName`, `email`, `phone`, `createdAt`, `status`; tuyệt đối không trả `password`, `passwordHash`, `accessToken`, `refreshToken`, `resetToken`, secret hoặc thông tin xác thực khác. Chỉ tìm User role `CUSTOMER`, không thao tác Admin account qua luồng này. Backend bắt buộc enforce role `ADMIN`.

## Dữ liệu và câu hỏi chưa chốt

- Nhóm đã chốt `ACTIVE`/`INACTIVE`; status `INACTIVE` bị từ chối tại login và mọi request xác thực. Middleware truy vấn User hiện hành, nên token cũ không tiếp tục truy cập.
- Q-USER-003 [RESOLVED — ACCEPTED, 2026-12-15]: giữ allowlist tối thiểu theo source hiện tại `_id`, `fullName`, `email`, `phone`, `createdAt`, `status`; không mở rộng trường được xem nếu chưa có quyết định mới.
- Lịch sử đơn được giữ nguyên; không xóa user vật lý.
- Trang lookup và safe DTO có thể triển khai độc lập; status mutation là task phụ thuộc quyết định nghiệp vụ.

## Rủi ro và phụ thuộc

- Phụ thuộc `feat-auth-access-control` cho middleware và `feat-admin-dashboard` cho cách đếm trạng thái customer.
- Middleware truy vấn status hiện tại ở mỗi request; account Inactive bị chặn dù JWT chưa hết hạn. JWT logout phía client không revoke token server-side.
- Thông tin cá nhân chỉ hiển thị tối thiểu cần thiết cho vận hành.

## Giả định cần chốt

- Lookup chỉ bao gồm role `CUSTOMER`; Admin không xuất hiện trong danh sách.
- Status chuyển ACTIVE/INACTIVE và mở lại được; không xóa account hay lịch sử đơn.

## Thiết kế giao diện Admin

- Dùng khung `AdminLayout`/sidebar dùng chung đã được dựng ở feature Category.
- Trang Khách hàng ưu tiên tra cứu: tiêu đề, ô tìm kiếm theo tên/email/số điện thoại, bảng tên–email–điện thoại–ngày tạo và thao tác xem; chỉ hiển thị các trường được allowlist trong spec.
- Xem chi tiết bằng drawer hoặc trang chi tiết có nhãn rõ, không đưa dữ liệu xác thực vào DOM/response. Trạng thái khóa/mở chỉ có control khi policy FR-USER-002 được chốt.
- Có loading, empty/no results, error và pagination; dữ liệu cá nhân trình bày vừa đủ, không thêm số liệu mẫu hoặc hành động xóa tài khoản.
- Responsive theo `DESIGN.md`: bảng chuyển thành danh sách gọn hoặc cuộn trong vùng nội dung; thao tác xem dùng được bàn phím và focus rõ.
