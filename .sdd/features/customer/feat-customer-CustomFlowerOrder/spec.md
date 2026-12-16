# Kế hoạch triển khai: Custom Flower Order – Đặt hoa theo yêu cầu

**Feature ID:** `feat-custom-flower-order` | **Ngày:** 2026-12-14  
**Đặc tả:** `spec.md`  
**Trạng thái:** Planned

## 1. Mục tiêu

Xây dựng chức năng đặt hoa theo yêu cầu, cho phép Customer tự thiết kế thành phần bó hoa bằng cách lựa chọn các loại hoa lẻ đang được cửa hàng cung cấp.

Thay vì chỉ mua những bó hoa có sẵn, Customer có thể:

- Xem danh sách các loại hoa lẻ có trong cửa hàng.
- Chọn một hoặc nhiều loại hoa khác nhau.
- Chọn số lượng cho từng loại hoa.
- Xem lại danh sách hoa đã lựa chọn.
- Gửi yêu cầu đặt hoa đến cửa hàng.
- Theo dõi trạng thái xử lý yêu cầu đặt hoa.

Phía Shop/Admin có thể:

- Tiếp nhận yêu cầu đặt hoa từ Customer.
- Xem chi tiết các loại hoa và số lượng khách đã chọn.
- Kiểm tra khả năng thực hiện yêu cầu.
- Xác nhận yêu cầu và chuẩn bị thành phẩm.
- Cập nhật trạng thái xử lý.
- Thông báo kết quả cho Customer.

**Mục tiêu cuối cùng:** Tạo ra một quy trình đặt hoa theo yêu cầu, trong đó Customer tự lựa chọn thành phần hoa và Shop chịu trách nhiệm kết hợp chúng thành một bó hoa hoàn chỉnh.

## 2. Phạm vi và nguyên tắc

### Trong phạm vi

- Trang danh sách hoa lẻ có thể sử dụng để thiết kế bó hoa.
- Trang lựa chọn hoa theo yêu cầu.
- Chọn nhiều loại hoa trong cùng một yêu cầu.
- Điều chỉnh số lượng từng loại hoa.
- Xem danh sách hoa đã chọn.
- Xóa loại hoa khỏi danh sách lựa chọn.
- Gửi yêu cầu đặt hoa đến Shop.
- Lưu thông tin yêu cầu vào MongoDB.
- Admin xem danh sách yêu cầu.
- Admin xem chi tiết từng yêu cầu.
- Admin xác nhận hoặc từ chối yêu cầu.
- Admin cập nhật trạng thái thực hiện.
- Customer xem lịch sử và trạng thái yêu cầu đặt hoa.

### Ngoài phạm vi

- Customer tự thiết kế hình ảnh bó hoa bằng công cụ kéo thả.
- AI tự động thiết kế bó hoa.
- Tích hợp thanh toán trực tuyến.
- Quản lý nguyên liệu và tồn kho chi tiết.
- Tự động tính phí giao hàng.
- Tự động tạo Product mới từ yêu cầu của Customer.
- Quản lý quy trình vận chuyển.
- Chat trực tiếp giữa Customer và Shop.

## 3. Đối tượng sử dụng và phân quyền

### 3.1. Customer

Customer đã đăng nhập có thể:

- Truy cập chức năng Custom Flower Order.
- Xem danh sách hoa lẻ đang Available.
- Lựa chọn nhiều loại hoa.
- Chọn số lượng cho từng loại.
- Gửi yêu cầu đặt hoa.
- Nhập tên người nhận, số điện thoại và địa chỉ nhận hoa; hệ thống điền sẵn từ hồ sơ nếu có.
- Xem danh sách yêu cầu đã gửi.
- Xem chi tiết yêu cầu.
- Theo dõi trạng thái xử lý.

Customer chỉ được xem và quản lý các yêu cầu thuộc tài khoản của mình.

### 3.2. Admin

Admin có thể:

- Xem tất cả yêu cầu đặt hoa.
- Tìm kiếm yêu cầu theo mã yêu cầu hoặc Customer.
- Lọc yêu cầu theo trạng thái.
- Xem chi tiết các loại hoa và số lượng.
- Xác nhận yêu cầu.
- Từ chối yêu cầu và cung cấp lý do.
- Cập nhật tiến độ thực hiện.
- Đánh dấu hoàn thành khi bó hoa đã được chuẩn bị xong.

## 4. Customer Workflow

### 4.1. Truy cập chức năng đặt hoa theo yêu cầu

Customer truy cập chức năng Custom Flower Order từ Homepage hoặc Navigation.

Hiển thị danh sách các loại hoa lẻ có thể sử dụng để thiết kế bó hoa.

Mỗi Flower Card gồm:

- Flower Image.
- Flower Name.
- Flower Description.
- Unit Price (nếu có).
- Availability Status.
- Quantity Selector.
- Add to Selection Button.

Chỉ hiển thị những loại hoa có trạng thái `Available`.

### 4.2. Lựa chọn các loại hoa

Customer có thể lựa chọn nhiều loại hoa khác nhau để kết hợp thành một bó hoa.

Ví dụ:

| Loại hoa | Số lượng |
|---|---:|
| Hoa hồng đỏ | 10 |
| Hoa baby trắng | 5 |
| Hoa tulip hồng | 3 |
| Hoa hướng dương | 2 |

Yêu cầu:

- Cho phép chọn nhiều loại hoa.
- Mỗi loại hoa có số lượng riêng.
- Không cho phép số lượng bằng 0 hoặc số âm.
- Có thể tăng hoặc giảm số lượng.
- Có thể xóa một loại hoa khỏi danh sách.
- Không cho phép lựa chọn Product Unavailable.
- Không tạo nhiều dòng trùng lặp cho cùng một loại hoa.

### 4.3. Review Custom Flower Selection

Trước khi gửi yêu cầu, Customer có thể xem lại thành phần bó hoa.

Thông tin hiển thị:

- Danh sách các loại hoa đã chọn.
- Hình ảnh từng loại hoa.
- Tên hoa.
- Số lượng.
- Đơn giá (nếu có).
- Thành tiền tạm tính (nếu có).
- Tổng số lượng hoa.

Customer có thể quay lại điều chỉnh số lượng hoặc xóa loại hoa trước khi gửi.

### 4.4. Submit Custom Flower Request

Customer nhấn nút Submit Request để gửi yêu cầu đến Shop.

Thông tin gửi đi:

- Danh sách Product ID.
- Số lượng từng loại hoa.
- Tên người nhận, số điện thoại và địa chỉ nhận hoa (bắt buộc).
- Ghi chú bổ sung (không bắt buộc).
- Thời gian mong muốn nhận hoa (nếu có).

Tên, số điện thoại và địa chỉ được điền sẵn từ hồ sơ Customer nếu hồ sơ đã có dữ liệu; Customer có thể chỉnh sửa trước khi gửi. Backend bắt buộc kiểm tra và lưu snapshot thông tin nhận hoa cùng yêu cầu.

Backend thực hiện:

- Kiểm tra Customer đã đăng nhập.
- Kiểm tra danh sách hoa không rỗng.
- Validate Product ID.
- Validate số lượng.
- Kiểm tra Product còn Available.
- Lấy thông tin Product từ Database.
- Lưu yêu cầu vào MongoDB.
- Gán yêu cầu cho Customer hiện tại.
- Tạo mã yêu cầu duy nhất.
- Thiết lập trạng thái ban đầu `PENDING`.

Không tin tưởng thông tin Product Name và Price do Frontend gửi lên.

Sau khi gửi thành công, Customer nhận thông báo xác nhận và có thể xem chi tiết yêu cầu.

### 4.5. My Custom Flower Requests

Customer có thể truy cập trang My Custom Orders để xem các yêu cầu đã gửi.

Thông tin hiển thị:

- Request Code.
- Request Date.
- Number of Flower Types.
- Total Flower Quantity.
- Request Status.
- View Details.

Customer có thể mở từng yêu cầu để xem chi tiết thành phần và tiến độ thực hiện.

## 5. Admin Workflow

### 5.1. Manage Custom Flower Requests

Admin truy cập khu vực quản lý yêu cầu đặt hoa.

Hiển thị danh sách yêu cầu với các thông tin:

- Request Code.
- Customer Name.
- Request Date.
- Number of Flower Types.
- Request Status.
- View Details.

Chức năng:

- Xem tất cả yêu cầu.
- Tìm kiếm theo Request Code hoặc Customer Name.
- Lọc theo trạng thái.
- Sắp xếp theo ngày tạo.
- Xem chi tiết yêu cầu.

### 5.2. View Request Details

Admin xem đầy đủ thông tin Customer đã gửi.

Thông tin gồm:

- Request Code.
- Customer Information.
- Tên người nhận, số điện thoại và địa chỉ nhận hoa đã lưu cùng yêu cầu.
- Request Date.
- Danh sách các loại hoa.
- Hình ảnh từng loại hoa.
- Số lượng từng loại.
- Giá tại thời điểm gửi yêu cầu (nếu có).
- Ghi chú của Customer.
- Thời gian mong muốn nhận hoa.
- Request Status.

### 5.3. Process Custom Flower Request

Admin tiếp nhận và xử lý yêu cầu.

Các thao tác:

**Confirm Request**

- Xác nhận có thể thực hiện yêu cầu.
- Chuyển trạng thái sang `CONFIRMED`.

**Reject Request**

- Từ chối yêu cầu nếu không thể thực hiện.
- Bắt buộc nhập lý do từ chối.
- Chuyển trạng thái sang `REJECTED`.

**Start Preparing**

- Shop bắt đầu kết hợp các loại hoa để tạo thành phẩm.
- Chuyển trạng thái sang `PREPARING`.

**Start Shipping**

- Sau khi bó hoa đã chuẩn bị xong, Admin chuyển yêu cầu sang `SHIPPING` khi bàn giao cho đơn vị giao hàng.
- Customer nhìn thấy trạng thái `SHIPPING` như ở luồng đơn hàng chuẩn.

**Complete Request**

- Xác nhận bó hoa đã được giao cho Customer.
- Chuyển trạng thái sang `COMPLETED`.

## 6. Request Status

Các trạng thái đề xuất:

| Status | Ý nghĩa |
|---|---|
| PENDING | Customer đã gửi yêu cầu, đang chờ Shop xử lý |
| CONFIRMED | Shop đã xác nhận yêu cầu |
| PREPARING | Shop đang chuẩn bị và thiết kế bó hoa |
| SHIPPING | Bó hoa đã bàn giao và đang được giao |
| COMPLETED | Customer đã nhận bó hoa |
| REJECTED | Shop từ chối yêu cầu |
| CANCELLED | Customer hủy khi yêu cầu còn chờ xác nhận |

Luồng trạng thái:

```text
        PENDING
           |
      +----+----+---------+
      |         |         |
      v         v         v
  CONFIRMED   REJECTED  CANCELLED
      |
      v
  PREPARING
      |
      v
  SHIPPING
      |
      v
  COMPLETED (Shop hoặc Customer xác nhận đã nhận)
```

Customer chỉ được hủy yêu cầu của chính mình ở `PENDING`; khi yêu cầu ở `SHIPPING`, Customer có thể xác nhận đã nhận để chuyển sang `COMPLETED`. Hai thao tác phải kiểm tra ownership và trạng thái hiện tại ở backend; các trạng thái terminal không thể thay đổi tiếp. Không cho phép chuyển trạng thái tùy ý.

## 7. Data Model

### CustomFlowerRequest Model

Dự kiến tạo Model `CustomFlowerRequest` trong MongoDB.

Các trường:

| Field | Type | Description |
|---|---|---|
| _id | ObjectId | Request ID |
| requestCode | String | Mã yêu cầu duy nhất |
| customer | ObjectId | Reference đến User |
| recipientName | String | Tên người nhận snapshot, bắt buộc |
| recipientPhone | String | Số điện thoại người nhận snapshot, bắt buộc |
| shippingAddress | String | Địa chỉ nhận hoa snapshot, bắt buộc |
| items | Array | Danh sách hoa Customer lựa chọn |
| note | String | Ghi chú bổ sung |
| preferredDate | Date | Ngày mong muốn nhận hoa |
| status | String | Trạng thái yêu cầu |
| rejectionReason | String | Lý do từ chối |
| createdAt | Date | Ngày tạo |
| updatedAt | Date | Ngày cập nhật |

### CustomFlowerRequest Item

Mỗi phần tử trong `items` gồm:

| Field | Type | Description |
|---|---|---|
| product | ObjectId | Reference đến Product |
| productName | String | Tên hoa tại thời điểm gửi |
| productImage | String | Ảnh hoa tại thời điểm gửi |
| quantity | Number | Số lượng Customer lựa chọn |
| unitPrice | Number | Giá tại thời điểm gửi (nếu áp dụng) |

Sử dụng snapshot để giữ thông tin yêu cầu ban đầu ngay cả khi Product thay đổi sau đó.

Lưu ý:

- `product` vẫn giữ reference đến Product.
- `productName`, `productImage` và `unitPrice` là dữ liệu snapshot.
- Backend tự lấy thông tin từ Database khi tạo request.
- Không sử dụng giá do Frontend gửi lên.

### Product Model Dependency

Cần xác định cách phân biệt:

- Hoa lẻ dùng để khách hàng lựa chọn.
- Bó hoa thành phẩm được bán trực tiếp trên Website.

Nếu Product Model hiện tại chưa hỗ trợ phân biệt hai loại này, có thể mở rộng bằng trường `productType`, ví dụ:

- `INDIVIDUAL_FLOWER`
- `READY_MADE_BOUQUET`

Không tạo Product Model mới.

## 8. API Contract

Các API dự kiến:

### Customer APIs

**1. GET `/api/custom-flower-requests/available-flowers`**

Lấy danh sách hoa lẻ có thể sử dụng để thiết kế bó hoa.

- Chỉ trả về Product thuộc loại hoa lẻ.
- Chỉ trả về Product có status `Available`.
- Có thể hỗ trợ search và pagination.

**2. POST `/api/custom-flower-requests`**

Tạo yêu cầu đặt hoa.

Body đề xuất:

```json
{
  "items": [
    {
      "productId": "product_id_1",
      "quantity": 10
    },
    {
      "productId": "product_id_2",
      "quantity": 5
    }
  ],
  "recipientName": "Nguyen An",
  "recipientPhone": "0901234567",
  "shippingAddress": "123 Pho Hue, Ha Noi",
  "note": "Please arrange the flowers in a romantic style.",
  "preferredDate": "2026-12-20"
}
```

Backend tự xác định Customer từ `req.user`.
Ba trường người nhận là bắt buộc; API kiểm tra tên 2–100 ký tự, điện thoại 8–30 ký tự và địa chỉ 5–300 ký tự sau khi trim.

**3. GET `/api/custom-flower-requests/my-requests`**

Lấy danh sách yêu cầu của Customer hiện tại.

**4. GET `/api/custom-flower-requests/my-requests/:id`**

Lấy chi tiết một yêu cầu thuộc Customer hiện tại.

### Admin APIs

**5. GET `/api/admin/custom-flower-requests`**

Lấy danh sách tất cả yêu cầu đặt hoa.

Hỗ trợ:

- Search.
- Filter theo Status.
- Pagination.
- Sort theo ngày tạo.

**6. GET `/api/admin/custom-flower-requests/:id`**

Xem chi tiết yêu cầu.

**7. PATCH `/api/admin/custom-flower-requests/:id/status`**

Cập nhật trạng thái yêu cầu.

Body đề xuất:

```json
{
  "status": "CONFIRMED"
}
```

Nếu từ chối:

```json
{
  "status": "REJECTED",
  "rejectionReason": "Some selected flowers are currently unavailable."
}
```

Tất cả API phải kiểm tra Authentication, Authorization và quyền sở hữu dữ liệu tương ứng.

## 9. Kiến trúc triển khai

### Backend

Cấu trúc đề xuất:

```text
backend/
│
├── models/
│   └── CustomFlowerRequest.js
│
├── routes/
│   └── customFlowerRequestRoutes.js
│
├── controllers/
│   └── customFlowerRequestController.js
│
├── services/
│   └── customFlowerRequestService.js
│
└── ...
```

Trách nhiệm:

- Model: Quản lý cấu trúc dữ liệu yêu cầu.
- Routes: Định nghĩa API và Middleware.
- Controller: Nhận Request và trả Response.
- Service: Xử lý nghiệp vụ, validate dữ liệu, kiểm tra Product và lưu MongoDB.

Sử dụng Auth middleware hiện có. Không triển khai Authentication riêng.

### Frontend

Cấu trúc đề xuất:

```text
frontend/src/
│
├── pages/
│   ├── CustomFlowerOrderPage.jsx
│   ├── MyCustomRequestsPage.jsx
│   └── CustomRequestDetailPage.jsx
│
├── components/
│   └── custom-flower-order/
│       ├── FlowerSelectionList.jsx
│       ├── FlowerSelectionCard.jsx
│       ├── SelectedFlowers.jsx
│       ├── CustomRequestSummary.jsx
│       └── RequestStatusBadge.jsx
│
├── services/
│   └── customFlowerRequestService.js
│
└── ...
```

Các trang Admin:

```text
frontend/src/
│
├── pages/
│   └── admin/
│       ├── CustomRequestManagementPage.jsx
│       └── CustomRequestDetailPage.jsx
```

Cần tuân thủ cấu trúc thư mục và convention hiện tại của dự án.

## 10. UI/UX Requirements

### Customer Interface

Trang Custom Flower Order cần có:

- Tiêu đề: "Design Your Own Bouquet".
- Danh sách các loại hoa lẻ.
- Hình ảnh từng loại hoa.
- Tên và giá hoa (nếu có).
- Nút tăng/giảm số lượng.
- Nút Add to Selection.
- Khu vực Selected Flowers.
- Tổng số lượng hoa đã chọn.
- Ghi chú yêu cầu.
- Ngày mong muốn nhận hoa.
- Nút Submit Request.

Thiết kế theo phong cách Bloomify: nhẹ nhàng, hiện đại, sử dụng màu sắc phù hợp với thương hiệu hoa.

### Admin Interface

Trang quản lý yêu cầu gồm:

- Request List.
- Search.
- Status Filter.
- Request Details.
- Customer Information.
- Flower Selection Details.
- Status Update Actions.
- Rejection Reason.

### Responsive

- Desktop: Hiển thị danh sách hoa dạng Grid.
- Tablet: Grid 2–3 cột.
- Mobile: Grid 1–2 cột.
- Khu vực Selected Flowers dễ truy cập và thao tác.
- Form có label và validation message rõ ràng.

## 11. Validation & Business Rules

- Customer phải đăng nhập mới được gửi yêu cầu.
- Một yêu cầu phải có ít nhất một loại hoa.
- Không cho phép Product ID không hợp lệ.
- Không cho phép số lượng null, string, decimal, 0 hoặc âm.
- Mỗi Product chỉ xuất hiện một lần trong danh sách items.
- Không cho phép thêm Product Unavailable.
- Backend phải kiểm tra lại trạng thái Product tại thời điểm submit.
- Không tin tưởng thông tin giá và tên sản phẩm từ Frontend.
- Customer chỉ được xem yêu cầu thuộc tài khoản của mình.
- Admin chỉ được cập nhật trạng thái theo các transition hợp lệ.
- Từ chối yêu cầu phải có lý do.
- Không tự động tạo Order khi Customer gửi Custom Flower Request.

## 12. Testing & Acceptance Criteria

### Backend Tests

- Customer tạo yêu cầu thành công.
- Không cho phép Visitor tạo yêu cầu.
- Không cho phép Admin truy cập Customer API nếu không đúng role.
- Validate danh sách hoa rỗng.
- Validate Product ID không hợp lệ.
- Validate quantity.
- Kiểm tra Product Available/Unavailable.
- Không cho phép Product không thuộc loại hoa lẻ.
- Customer A không thể xem yêu cầu của Customer B.
- Admin có thể xem danh sách yêu cầu.
- Admin cập nhật trạng thái đúng quy tắc.
- Không cho phép chuyển trạng thái không hợp lệ.
- Từ chối yêu cầu phải có lý do.

### Frontend Tests

- Hiển thị danh sách hoa lẻ.
- Chọn nhiều loại hoa.
- Tăng/giảm số lượng.
- Xóa hoa khỏi danh sách lựa chọn.
- Hiển thị đúng tổng số lượng.
- Gửi yêu cầu thành công.
- Hiển thị lỗi khi gửi thất bại.
- Hiển thị danh sách yêu cầu của Customer.
- Hiển thị chi tiết yêu cầu.
- Hiển thị đúng trạng thái.
- Admin xem và xử lý yêu cầu thành công.

### Acceptance Criteria

1. Customer có thể xem các loại hoa lẻ đang Available.
2. Customer có thể chọn nhiều loại hoa trong cùng một yêu cầu.
3. Customer có thể điều chỉnh số lượng từng loại hoa.
4. Customer có thể xem lại và chỉnh sửa lựa chọn trước khi gửi.
5. Customer gửi yêu cầu thành công và dữ liệu được lưu trong MongoDB.
6. Admin nhận được yêu cầu và xem được chi tiết.
7. Admin có thể xác nhận hoặc từ chối yêu cầu.
8. Admin có thể cập nhật tiến độ chuẩn bị bó hoa.
9. Customer theo dõi được trạng thái yêu cầu.
10. Dữ liệu giữa các Customer được phân tách theo quyền sở hữu.
11. Không ảnh hưởng đến Catalog, Cart và Order hiện có.
12. Yêu cầu mới bắt buộc lưu tên người nhận, số điện thoại và địa chỉ; hồ sơ Customer được điền sẵn nếu có, và Customer/Admin xem lại được snapshot này.

## 13. Implementation Tasks

| ID | Task | Priority |
|---|---|---|
| CFO-01 | Kiểm tra Product Model và phân loại hoa lẻ/bó hoa | High |
| CFO-02 | Thiết kế CustomFlowerRequest Model | High |
| CFO-03 | Xây dựng Backend Service | High |
| CFO-04 | Xây dựng Customer Request APIs | High |
| CFO-05 | Xây dựng Available Flowers API | High |
| CFO-06 | Xây dựng Flower Selection Page | High |
| CFO-07 | Xây dựng Selected Flowers Component | High |
| CFO-08 | Xây dựng Submit Request Function | High |
| CFO-09 | Xây dựng My Custom Requests Page | High |
| CFO-10 | Xây dựng Request Detail Page | High |
| CFO-11 | Xây dựng Admin Request Management | High |
| CFO-12 | Xây dựng Admin Request Detail | High |
| CFO-13 | Xây dựng Request Status Management | High |
| CFO-14 | Responsive Design | Medium |
| CFO-15 | Backend & Frontend Testing | High |
| CFO-16 | Integration Testing | High |

## 14. Những nguyên tắc không được tự ý thay đổi

- Không triển khai lại Authentication.
- Không tạo Product Model trùng lặp.
- Không nhận Customer ID từ Frontend để xác định chủ sở hữu.
- Không tin tưởng Product Name, Price từ Client.
- Không cho phép lựa chọn hoa Unavailable.
- Không tạo Order tự động khi gửi yêu cầu.
- Không tự ý thay đổi Cart và Order logic.
- Không tự ý triển khai Payment.
- Không triển khai quản lý tồn kho nếu chưa có đặc tả riêng.
- Không thêm dependency nếu không thực sự cần thiết.

**Kết quả mong đợi:** Customer có thể tự lựa chọn nhiều loại hoa lẻ và số lượng tương ứng để tạo thành một yêu cầu đặt bó hoa riêng. Shop/Admin tiếp nhận yêu cầu, xác nhận và tiến hành kết hợp các loại hoa thành phẩm theo lựa chọn của Customer.
