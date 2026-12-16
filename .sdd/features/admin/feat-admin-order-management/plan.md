# Kế hoạch triển khai: Quản lý và xử lý đơn hàng (Admin Order Management)

**Ngữ cảnh Speckit**: `feat-admin-order-management` | **Đặc tả**: [spec.md](./spec.md)

**Đầu vào**: Đặc tả tính năng, model Order/Mongoose hiện có và feature customer order/auth.

## Tóm tắt

Trang Admin xem danh sách/chi tiết đơn, cập nhật trạng thái theo luồng một chiều, ghi nhận thông tin hủy khi hủy theo quyền; Customer hủy PENDING và xác nhận nhận hàng từ SHIPPING cho đơn của mình. Quyết định ngày 2026-12-15 vẫn giữ Admin không hủy đơn SHIPPING; mở rộng này DEFERRED.

## Bối cảnh kỹ thuật

**Ngôn ngữ/Phiên bản**: Node.js CommonJS, Express 5; React 19 + JSX, Vite  
**Phụ thuộc chính**: Mongoose, Axios, React Router DOM, Bootstrap  
**Lưu trữ**: MongoDB; Order có user, snapshot items, totalAmount, shippingAddress, status và timestamps  
**Kiểm thử**: Repo chưa cấu hình test runner; nghiệm thu state transition, quyền sở hữu và metadata  
**Nền tảng đích**: React SPA + Express REST API.

## Kiểm tra Constitution

| Điều khoản | Tuân thủ | Ghi chú |
|---|---|---|
| Tech Stack | ✅ | Mongoose, Express 5, React 19 |
| Coding Standards | ✅ | Tên theo convention dự án |
| API Format | ✅ | JSON envelope `{ success, data, error, meta }` |
| DB Access | ✅ | Mongoose; cập nhật trạng thái có điều kiện để tránh race |
| Security & RBAC | ✅ | Admin role và customer ownership được kiểm tra phía server |
| Order integrity | ✅ | Giữ snapshot item; không sửa lịch sử/đảo trạng thái |

## Cấu trúc dự án

```text
backend/
├── models/Order.js                    # Cancellation metadata
├── routes/                            # Admin orders và customer cancellation
├── controllers/                       # List/detail/transition handlers
└── middleware/                        # Auth/RBAC dùng chung
frontend/src/
├── pages/admin/OrderManagementPage.jsx
├── services/orderService.js
└── App.jsx                            # Route Admin
```

## Sơ đồ luồng xử lý chính

```text
OrderManagementPage → adminOrderService → /api/v1/admin/orders
→ authenticate → authorize(ADMIN) → controller → Order

Transition request → validate current status + allowed next status
→ conditional update → persist cancellation actor/time/reason when cancelled

Customer cancel → authenticate → match order.user to req.user.id
→ allow only PENDING → mark CANCELLED
```

## Hợp đồng API dự kiến

| Method / Path | Quyền | Hành vi |
|---|---|---|
| `GET /api/v1/admin/orders` | ADMIN | Danh sách, lọc status, tìm theo mã/khách, phân trang |
| `GET /api/v1/admin/orders/:orderId` | ADMIN | Chi tiết đơn và snapshot |
| `PATCH /api/v1/admin/orders/:orderId/status` | ADMIN | Chuyển tiến hợp lệ; hủy PENDING/CONFIRMED; hủy CONFIRMED cần reason |
| `PATCH /api/v1/orders/:orderId/cancel` | Customer | Chỉ chủ đơn và chỉ status PENDING |
| `PATCH /api/orders/:orderId/received` và `/api/v1/orders/:orderId/received` | Customer | Chỉ chủ đơn ở SHIPPING; chuyển có điều kiện sang COMPLETED |

Envelope `{ success, data, error, meta }`. Status transition phải kiểm tra current status ở server và xử lý cạnh tranh bằng filter có status hiện hành. Cả Admin/Customer cancellation ghi `cancelledBy`, `cancelledAt`, `cancellationReason` với lý do phù hợp.

## Dữ liệu và quy tắc

- Enum hiện có: `PENDING`, `CONFIRMED`, `SHIPPING`, `COMPLETED`, `CANCELLED`.
- Cho phép `PENDING → CONFIRMED → SHIPPING → COMPLETED`; nhánh hủy từ PENDING/CONFIRMED; trạng thái cuối không thể đổi tiếp.
- Customer chỉ hủy PENDING của mình. Admin hủy CONFIRMED phải cung cấp lý do.
- Customer xác nhận đã nhận hàng chỉ khi đơn của mình đang ở SHIPPING; backend cập nhật với điều kiện `{ _id, user, status: SHIPPING }`. Trạng thái COMPLETED không thể chuyển ngược.
- Q-ORDER-ADMIN-001 [RESOLVED / DEFERRED]: Admin không được hủy SHIPPING. Giữ hành vi hiện tại, không thêm status/API cho đến quyết định mới.
- Không sửa `items` snapshot khi Product đổi tên/giá; không thêm payment/refund/carrier logic.

## Rủi ro và phụ thuộc

- Phụ thuộc `feat-auth-access-control`, `feat-customer-order`; dashboard đọc các trạng thái này.
- Cần đồng bộ customer-order API để tránh hai quy tắc cancellation xung đột.
- Mọi cập nhật trạng thái cần chống ghi đè trạng thái stale từ tab/request đồng thời.

## Giả định cần chốt

- `cancelledBy` lưu ObjectId User và được populate an toàn khi Admin xem; `cancelledAt` dùng timestamp UTC.
- Lý do hủy của Customer có thể là chuỗi rỗng hoặc reason cố định; spec chưa yêu cầu bắt buộc. Chốt trước khi UI submit.

## Thiết kế giao diện Admin

- Dùng `AdminLayout` và điều hướng sidebar chung được tạo trong feature Category.
- Trang Đơn hàng mở đầu bằng tiêu đề và bộ lọc trạng thái, tìm kiếm mã đơn/tên khách, khoảng ngày nếu dữ liệu hỗ trợ; bảng thể hiện mã, khách hàng, ngày tạo, tổng tiền, trạng thái và nút xem.
- Chi tiết đơn trình bày rõ snapshot sản phẩm, địa chỉ giao, tổng tiền và trạng thái hiện tại; hành động chuyển trạng thái chỉ hiện khi hợp lệ. Hủy CONFIRMED yêu cầu lý do; không hiển thị hoặc gửi thao tác hủy SHIPPING.
- Trạng thái dùng nhãn chữ nhất quán; trạng thái cuối không có control chỉnh sửa. Loading, empty, lỗi API và lỗi transition được đặt gần vùng thao tác.
- Responsive theo `DESIGN.md`: bảng có cuộn nội bộ hoặc layout hàng gọn; detail xếp dọc trên mobile; modal/form hỗ trợ keyboard, focus và label.
