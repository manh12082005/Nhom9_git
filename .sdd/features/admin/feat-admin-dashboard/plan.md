# Kế hoạch triển khai: Dashboard quản trị (Admin Dashboard)

**Ngữ cảnh Speckit**: `feat-admin-dashboard` | **Đặc tả**: [spec.md](./spec.md)

**Đầu vào**: Đặc tả tính năng, các Mongoose model hiện có, plan của product/customer/order và DESIGN.md.

## Tóm tắt

Tạo trang Dashboard chỉ dành cho Admin với shortcut tới công cụ quản trị và số liệu tổng hợp Available/Unavailable products, đơn theo năm trạng thái, cùng Customer ACTIVE/INACTIVE theo FR-16 đã chốt. Doanh thu vẫn chưa được định nghĩa nên không đưa vào dashboard.

## Bối cảnh kỹ thuật

**Ngôn ngữ/Phiên bản**: Node.js CommonJS, Express 5; React 19 + JSX, Vite  
**Phụ thuộc chính**: Mongoose, Axios, React Router DOM, Bootstrap  
**Lưu trữ**: MongoDB; `Product`, `Order`, `User` models; User status gồm ACTIVE/INACTIVE  
**Kiểm thử**: Repo chưa có test runner; nghiệm thu số đếm so với collection và phân quyền  
**Nền tảng đích**: React SPA + Express REST API.

## Kiểm tra Constitution

| Điều khoản | Tuân thủ | Ghi chú |
|---|---|---|
| Tech Stack | ✅ | Theo package manifest hiện tại |
| Coding Standards | ✅ | Dashboard component PascalCase, service camelCase |
| API Format | ✅ | JSON envelope `{ success, data, error, meta }` |
| DB Access | ✅ | Mongo aggregation/count query qua Mongoose |
| Security & RBAC | ✅ | Endpoint chỉ role `ADMIN` truy cập |
| Data integrity | ✅ | Chỉ hiển thị metric có định nghĩa, không suy diễn doanh thu |

## Cấu trúc dự án

```text
backend/
├── routes/                            # Admin dashboard endpoint
├── controllers/                       # Summary handler
└── models/                            # Aggregation qua Product/Order/User
frontend/src/
├── pages/admin/AdminDashboardPage.jsx
├── services/dashboardService.js
└── App.jsx                            # Route mặc định Admin
```

## Sơ đồ luồng xử lý chính

```text
AdminDashboardPage → adminDashboardService → GET /api/v1/admin/dashboard
→ authenticate → authorize(ADMIN) → aggregate product/order/customer metrics
→ return zero-filled status totals → render cards and admin shortcuts
```

## Hợp đồng API dự kiến

| Method / Path | Quyền | Hành vi |
|---|---|---|
| `GET /api/v1/admin/dashboard` | ADMIN | Tổng số Product theo availability, Order theo status và Customer ACTIVE/INACTIVE |

Envelope `{ success, data, error, meta }`. Các status được trả đầy đủ kể cả count 0. Thiết kế response có thể mở rộng nhóm dữ liệu nhưng không trả doanh thu trước khi Q-DASH-001/002 được quyết định.

## Dữ liệu và quy tắc

- Product: count `AVAILABLE`/`UNAVAILABLE` theo product availability field của feature admin product.
- Order: luôn trả count cho `PENDING`, `CONFIRMED`, `SHIPPING`, `COMPLETED`, `CANCELLED`.
- Customer counts dùng cùng enum `ACTIVE`/`INACTIVE` với customer management.
- Collection rỗng hoặc status không có bản ghi trả số 0.
- Shortcut trỏ tới route Admin đã khai báo trong SPA; mọi route đích tiếp tục được bảo vệ.

## Rủi ro và phụ thuộc

- Phụ thuộc `feat-admin-product-management`, `feat-admin-order-management`, `feat-admin-customer-management`, `feat-auth-access-control`.
- Nên hoàn thiện các feature nguồn và thống nhất enum/field trước dashboard aggregation.
- Dashboard chỉ cần số tổng quan; không biến thành báo cáo tài chính/analytics.

## Giả định cần chốt

- Doanh thu bỏ khỏi MVP cho tới khi công thức, phí/giảm giá, ngày ghi nhận và timezone được thống nhất.
- Customer metric dùng chung policy đã chốt tại FR-16; doanh thu vẫn ngoài MVP.
- Cập nhật dữ liệu phản ánh tại thời điểm request; chưa có yêu cầu realtime/cache.

## Thiết kế giao diện Admin

- Dùng `AdminLayout`/sidebar dùng chung được tạo trong feature Category; dashboard là trang vào tổng quan, không dựng một shell riêng.
- Bố cục theo thứ bậc: tiêu đề “Tổng quan”, nhóm metric sản phẩm (Available/Unavailable), nhóm đơn hàng (năm trạng thái), sau đó là shortcut dạng liên kết rõ ràng tới Sản phẩm, Danh mục, Khách hàng và Đơn hàng.
- Metric card hiển thị nhãn, số đếm và liên kết tới danh sách liên quan; không thêm chart/doanh thu khi chưa có định nghĩa.
- Loading skeleton giữ kích thước card, lỗi có hành động thử lại, trạng thái không có dữ liệu hiện 0; không dùng màu làm tín hiệu duy nhất.
- Responsive theo `DESIGN.md`: lưới metric co từ nhiều cột xuống một cột, vùng nội dung không tràn ngang, keyboard/focus và tương phản rõ.
