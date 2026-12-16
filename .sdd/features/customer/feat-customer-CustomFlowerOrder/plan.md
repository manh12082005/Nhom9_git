# Kế hoạch triển khai: Custom Flower Order – Đặt hoa theo yêu cầu

**Feature ID:** `feat-custom-flower-order`

**Nguồn yêu cầu:** [spec.md](./spec.md)

**Trạng thái:** Implementation complete; local tests pass. MongoDB-backed integration remains unverified.

## 1. Mục tiêu

Cho phép Customer chọn các loại hoa lẻ đủ điều kiện, điều chỉnh số lượng, gửi yêu cầu bó hoa và theo dõi tiến độ. Admin tiếp nhận, xem chi tiết và cập nhật trạng thái theo đúng vòng đời đã mô tả trong `spec.md`.

Đây là yêu cầu đặt hoa, không phải đơn hàng thương mại: không tự tạo `Order`, không thanh toán, không thêm vào Cart và không thay đổi tồn kho.

## 2. Hiện trạng liên quan đã kiểm tra

- `backend/models/Product.js` hiện có tên, giá, ảnh, tồn kho, trạng thái, danh mục và availability; chưa có trường phân biệt hoa lẻ với bó hoa thành phẩm.
- `Category` chỉ có tên, trạng thái và quan hệ cha/con. Danh mục `Hoa thả bình` hiện có sản phẩm seed là “White Peony Vase Arrangement”, nên chưa thể coi danh mục này là dấu hiệu đáng tin cậy để xác định hoa bán lẻ theo cành.
- Backend hiện có Admin API tại `/api/v1/admin`, nhưng contract feature trong `spec.md` dùng `/api/admin/custom-flower-requests`. Quyết định giữ đúng path riêng theo spec; feature dùng authenticated client có base `/api`.
- Dự án đã có bảo vệ route Customer bằng `ProtectedRoute` và khu vực Admin bằng `AdminRoute`/`AdminLayout`; tái sử dụng các cơ chế này.
- Điểm vào Customer gồm CTA trên Homepage và mục “Đặt hoa theo yêu cầu” ở đầu điều hướng chính theo yêu cầu người dùng. Route tiếp tục được bảo vệ bằng role `CUSTOMER`.

## 3. Quyết định triển khai

1. **Phân loại hoa lẻ:** Dùng trường `productType` với enum `INDIVIDUAL_FLOWER` / `READY_MADE_BOUQUET` như gợi ý trong spec. Sản phẩm hiện hữu chưa có giá trị sẽ không được coi là hoa lẻ; Admin phải phân loại rõ khi sửa sản phẩm. Sản phẩm mới mặc định là `READY_MADE_BOUQUET`. Không chạy migration/seed trên database hiện tại.
2. **Admin API path:** Giữ nguyên contract của spec: `/api/admin/custom-flower-requests`. Route mới dùng middleware Bearer JWT và Admin hiện có; Frontend dùng authenticated Axios client trỏ tới `/api`.
3. **Validation:** Bắt buộc ít nhất một item; `productId` hợp lệ và không trùng; quantity là số nguyên dương. Tên người nhận bắt buộc 2–100 ký tự, điện thoại 8–30 ký tự, địa chỉ 5–300 ký tự sau khi trim; giới hạn đồng bộ với checkout. Không đặt giới hạn tối đa số lượng hoa chưa có trong spec. Note là chuỗi được trim; preferredDate là trường tùy chọn và phải là ngày hợp lệ.
4. **Giá và mã yêu cầu:** `Product.price` hiện là bắt buộc, vì vậy luôn lưu `unitPrice` snapshot. Backend tính `subtotal = Σ(unitPrice × quantity)`, `serviceFee = Math.round(subtotal × 20%)`, `totalAmount = subtotal + serviceFee`, lưu và trả cả ba giá trị; không nhận tổng/giá từ client. Giao diện tách tiền hoa, phí thiết kế 20% và tổng tạm tính; đây chưa phải giá cuối cửa hàng xác nhận. Sinh `requestCode` dạng `CFO-YYYYMMDD-<mã ngẫu nhiên>` với unique index và retry khi va chạm.
5. **Thông báo:** Chỉ xác nhận submit trên giao diện và hiển thị trạng thái trong trang yêu cầu; không gửi email/SMS/push theo yêu cầu chung hiện chưa hỗ trợ các kênh này.

## 4. Phạm vi và giới hạn

### Trong phạm vi

- Danh sách sản phẩm hoa lẻ đủ điều kiện và giao diện chọn thành phần.
- Tạo yêu cầu, lưu snapshot sản phẩm và thông tin Customer.
- Customer xem danh sách/chi tiết yêu cầu của chính mình.
- Admin xem danh sách/chi tiết và cập nhật trạng thái.
- Kiểm tra quyền sở hữu, trạng thái sản phẩm, dữ liệu đầu vào và chuyển trạng thái.
- Giao diện responsive và kiểm thử cho các acceptance criteria trong `spec.md`.

### Ngoài phạm vi

- Tạo hoặc cập nhật `Order`, thanh toán, vận chuyển, Cart, giữ/chỉnh tồn kho.
- Thay đổi quy trình đăng nhập, vai trò hoặc quyền Customer/Admin.
- Tự gửi email/SMS khi chưa có quyết định về kênh thông báo.
- Thay đổi API/schema ngoài các phần được xác nhận ở mục 3.

## 5. Thiết kế đề xuất

### 5.1. Dữ liệu và backend

- Tạo model riêng `CustomFlowerRequest`; không tái sử dụng `Order`.
- Lưu `requestCode` duy nhất; `customer` lấy từ phiên đăng nhập; lưu snapshot `recipientName`, `recipientPhone`, `shippingAddress` từ form sau khi backend validate; `items` chứa tham chiếu Product cùng snapshot tên/ảnh/giá (giá theo quyết định ở mục 3), số lượng; lưu `note`, `preferredDate`, `status`, `rejectionReason` và timestamps theo spec.
- Tạo index unique cho `requestCode`. Quy tắc sinh mã và xử lý va chạm phải được chốt trước khi hoàn thiện service.
- Tách nghiệp vụ vào service/controller theo cấu trúc backend hiện có. Dùng lỗi có mã/trạng thái rõ ràng theo convention hiện tại; không trả về thành công giả khi Product hoặc request không còn hợp lệ.
- Với POST, chỉ nhận product ID, số lượng và thông tin nhận hoa từ client; xác định Customer từ `req.user`; truy vấn lại Product ở server để xác nhận loại, trạng thái/availability và lấy snapshot. Không tin snapshot hoa, giá, customer ID hoặc status do client gửi.
- Với danh sách/chi tiết Customer, luôn giới hạn theo Customer đang đăng nhập. Với Admin, dùng middleware xác thực và phân quyền hiện có.
- Giữ state machine theo spec: `PENDING → CONFIRMED → PREPARING → SHIPPING → COMPLETED`, hoặc `PENDING → REJECTED`/`CANCELLED`; Customer chỉ hủy yêu cầu của mình ở `PENDING`, và có thể xác nhận đã nhận yêu cầu của mình ở `SHIPPING`. Backend kiểm tra owner/trạng thái bằng cập nhật có điều kiện; yêu cầu lý do khi Admin từ chối.
- Không tạo side effect lên Order, Cart hoặc stock.

### 5.2. API

Triển khai đúng contract trong spec:

- Customer: `GET /api/custom-flower-requests/available-flowers`, `POST /api/custom-flower-requests`, `GET /api/custom-flower-requests/my-requests`, `GET /api/custom-flower-requests/my-requests/:id`, `PATCH /api/custom-flower-requests/my-requests/:id/cancel` và `PATCH /api/custom-flower-requests/my-requests/:id/received`.
- Admin: `GET /api/admin/custom-flower-requests`, `GET /api/admin/custom-flower-requests/:id` và `PATCH /api/admin/custom-flower-requests/:id/status`.

Giữ request/response fields đã nêu trong `spec.md`; POST nhận ba trường người nhận bắt buộc và response của Customer/Admin trả ba trường snapshot. List response dùng `sendSuccess` với `meta` phân trang theo convention hiện tại. Tận dụng response/error helpers hiện có.

### 5.3. Frontend

- Thêm route Customer được bảo vệ với role `CUSTOMER`; unauthenticated Customer được chuyển qua luồng đăng nhập hiện có.
- Tạo trang chọn hoa, trang danh sách yêu cầu của Customer và trang chi tiết/trạng thái. Tách service API và component theo convention của frontend.
- Form tạo yêu cầu gọi `fetchAccountProfile()` theo best-effort để điền tên, số điện thoại và địa chỉ; cho phép sửa, báo lỗi từng trường và không gửi khi thông tin nhận hoa thiếu/sai.
- Tạo CTA Homepage và mục đầu tiên trong điều hướng chính theo yêu cầu người dùng; giữ route Customer có bảo vệ role.
- Thêm mục điều hướng Admin và trang danh sách/chi tiết yêu cầu trong `AdminLayout`; chỉ Admin truy cập được.
- Hiển thị loading, empty, validation và API error states tường minh. Không hiển thị giá tổng hoặc khẳng định giá cuối cùng nếu chưa được xác nhận.

## 6. Trình tự triển khai

1. Giải quyết prerequisite và chốt contract; cập nhật tài liệu nếu có thay đổi được duyệt.
2. Hoàn thiện phân loại/điều kiện Product đủ tư cách (nếu được duyệt), bao gồm backfill và Admin product form cần thiết.
3. Tạo model, service và API Customer; kiểm thử validation, snapshot, quyền sở hữu và không tạo Order.
4. Tạo API Admin và kiểm thử quyền Admin, danh sách/chi tiết, lý do từ chối và state machine.
5. Triển khai flow Customer và khu vực quản lý Admin; thêm route/CTA phù hợp.
6. Chạy test backend/frontend liên quan, lint/build theo scripts hiện có; đối chiếu từng acceptance criterion trong spec và cập nhật task bằng bằng chứng.

## 7. Kiểm thử và tiêu chí nghiệm thu

- Product không đủ điều kiện, không khả dụng, ID không hợp lệ, số lượng sai hoặc payload thiếu item không tạo request.
- Server lưu customer/snapshot từ dữ liệu tin cậy; client không thể giả mạo owner, tên, ảnh, giá hoặc trạng thái.
- Customer chỉ xem được request của mình; Admin API và trang quản trị từ chối người không có quyền.
- Từ chối yêu cầu thiếu lý do; không cho phép chuyển trạng thái ngoài state machine.
- Customer có thể chọn, chỉnh số lượng, xóa item, gửi yêu cầu và xem trạng thái; Admin có thể xem và xử lý request.
- Yêu cầu mới lưu đủ tên người nhận, số điện thoại và địa chỉ; hồ sơ sẵn có được prefill, Customer được sửa và Admin/Customer xem lại đúng snapshot.
- Không có Order mới được tạo, không thay đổi Cart/stock/payment.
- Các test cần ánh xạ rõ ràng tới CFO-01…CFO-16 trong `spec.md`; chỉ đánh dấu đạt khi có kết quả kiểm thử thực tế.

## 8. Rủi ro và nguyên tắc thực hiện

- Nếu chưa chốt tiêu chí hoa lẻ, endpoint lấy catalog có thể trả nhầm bó thành phẩm; không mở endpoint cho đến khi phân loại được xác nhận.
- Thay đổi `Product.productType` chỉ để phân biệt eligibility; không thay đổi stock, Cart, Order hay các status hiện có.
- Không sửa các thay đổi Homepage/Cart chưa liên quan; chỉ chạm các file cần thiết cho feature.
- `spec.md` hiện có tiêu đề “Kế hoạch triển khai” dù là file nguồn được yêu cầu dùng làm spec. Tài liệu này giữ nguyên file đó, dùng các yêu cầu/API/model trong nội dung làm nguồn và không tự sửa tiêu đề.
- Backend tests: 61/61 pass; Frontend tests: 64/64 pass; `npm run lint` không warning/error; `npm run build` thành công. Không kết nối MongoDB, chạy seed hoặc migration; vì vậy nghiệm thu lưu trữ/integration thật còn mở.
