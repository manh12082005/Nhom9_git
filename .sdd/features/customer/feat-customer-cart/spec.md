# Đặc tả tính năng: Giỏ hàng Customer

**Feature ID:** `feat-customer-cart`  
**FR gốc:** FR-09, FR-10, FR-11  
**Trạng thái:** TARGET; Cart model có nhưng API/UI chưa được triển khai.

## Clarifications

### Session 2026-12-07

- Q-CART-003 → Nếu giá Product khác giá Customer đã xem trong cart, không cho
  checkout; Customer cần xem lại giá mới và xác nhận trước khi thử đặt lại.
  Backend vẫn lấy giá Product hiện tại để tính Order; giá từ client không được
  dùng làm giá tính tiền.
- Q-CART-001 → Giới hạn tối đa N = 20 cho mỗi dòng; quantity phải là số nguyên
  từ 1 đến 20.
- Q-CART-002 → Cart lưu server-side theo Customer; không guest/local cart,
  merge cart hoặc tự hết hạn.
- Price review → Cho phép bổ sung `reviewedPrice` do server quản lý trên Cart
  item và API xác nhận giá mới; không nhận giá do client gửi để lưu/làm giá tính.
- Q-CART-004 → Dùng optimistic concurrency với version; cập nhật stale trả
  `409` để Frontend reload Cart và cho Customer thử lại.
- Khi thêm lại Product đã có, cộng quantity vào dòng hiện tại; từ chối nếu tổng
  quantity vượt 20.
- Add lại Product không xác nhận giá đã thay đổi; `reviewedPrice` hiện tại
  được giữ cho tới khi Customer dùng confirm-price.
- Response Cart bao gồm current price, `reviewedPrice`, price-review state,
  total quantity và server-calculated totals. Stale mutation trả `409`;
  Product ref bị thiếu vẫn phải có thể được nhận diện và xóa.
- Cart API dùng lỗi `{ message, error: { code } }`; input sai trả 400,
  Product/dòng không tồn tại trả 404, Product unavailable hoặc stale version
  trả 409; Auth middleware tiếp tục sở hữu 401/403. Product ref bị thiếu trả
  `product: null`, `isMissing: true`, và totals null khi có line thiếu; line
  vẫn có thể xóa.
- Auth session/access-control đã có trong source; Cart tái sử dụng middleware
  Customer do Auth cung cấp, không tự triển khai auth.

## 1. Tổng quan tính năng và bối cảnh nghiệp vụ

Customer gom các hoa đang khả dụng vào giỏ, điều chỉnh số lượng và xem tạm tính trước khi đặt. Bloomify dùng trạng thái khả dụng do Admin đặt, không dùng tồn kho định lượng. Giỏ phải giữ một dòng đã thêm nếu hoa chuyển thành `Unavailable`, để Customer chủ động xóa trước checkout.

## 2. Phạm vi

- Backend/API: thêm/sửa/xóa dòng, kiểm tra Customer ownership, trạng thái khi
  thêm và quantity 1..20; add cùng Product cộng quantity, tối đa 20.
- Frontend: hiển thị dòng hàng, số lượng, subtotal/total, nhãn
  “Hiện không có sẵn” và giá cần review, loading/empty/error.
- Tích hợp: Cart server-side theo Customer; checkout chặn nếu còn dòng
  `Unavailable` hoặc giá chưa được review/xác nhận.
- Dữ liệu: Cart không tự hết hạn; dùng `reviewedPrice` server-owned và
  optimistic concurrency/version.
- Nghiệm thu: chỉ thêm hoa `Available`; hàng đổi sang `Unavailable` vẫn ở giỏ
  nhưng chặn checkout; giá đổi yêu cầu review; stale mutation yêu cầu reload.

## 3. Ngoài phạm vi

- Trang catalog/search/detail: catalog features.
- Checkout/tạo đơn/lịch sử: `feat-customer-order`.
- Tồn kho theo số lượng: không thuộc nghiệp vụ Bloomify đã chốt.
- Giỏ ẩn danh/local hoặc merge cart: không thuộc feature đã chốt.

## 4. Tác nhân và tóm tắt phân quyền

| Tác nhân | Quyền |
|---|---|
| Customer | Thêm, sửa, xóa và xem giỏ của mình. |
| Visitor | Chưa có quyền giỏ theo requirements hiện tại; cart yêu cầu đăng nhập. |
| Admin | Không thao tác giỏ Customer qua feature này. |

## 5. Câu chuyện người dùng và kiểm thử độc lập

### Story CART-1 — Thêm và sửa giỏ

Với tư cách Customer, tôi muốn thêm hoa khả dụng và chọn số lượng để tính tiền trước khi checkout.

**Kiểm thử độc lập:** với Customer đã xác thực và Product `Available`, thêm dòng, sửa số lượng, so sánh subtotal/total với giá hiện tại.

**Kịch bản chấp nhận:**

- **Given** Customer chọn hoa `Available`, **When** thêm với số lượng hợp lệ, **Then** dòng xuất hiện trong giỏ tài khoản đó.
- **Given** số lượng là số nguyên trong 1..20, **When** cập nhật dòng,
  **Then** subtotal/total được tính lại.
- **Given** Customer đổi số lượng hợp lệ, **When** rời khỏi ô nhập số lượng,
  **Then** hệ thống tự lưu thay đổi và tính lại subtotal/total mà không cần bấm nút cập nhật.
- **Given** hoa `Unavailable`, **When** Customer thử thêm, **Then** Backend từ chối.

### Story CART-2 — Xử lý hoa hết khả dụng trong giỏ

Với tư cách Customer, tôi muốn nhận biết hoa trong giỏ không còn khả dụng và xóa nó trước khi đặt.

**Kiểm thử độc lập:** thêm hoa `Available`, chuyển trạng thái thành `Unavailable`, tải lại cart và thử checkout.

**Kịch bản chấp nhận:**

- **Given** hoa trong cart chuyển thành `Unavailable`, **When** Customer mở cart, **Then** dòng vẫn còn và có nhãn “Hiện không có sẵn”.
- **Given** cart còn dòng `Unavailable`, **When** Customer bắt đầu checkout, **Then** Backend kiểm tra lại trạng thái và từ chối cho đến khi dòng bị xóa.

## 6. Trường hợp biên

- Số lượng null, string, decimal, zero, âm hoặc lớn hơn 20: reject.
- Product bị xóa/không tồn tại hoặc đổi state giữa read/update: lỗi dùng được và không tính theo dữ liệu stale.
- Customer yêu cầu Cart ID của người khác: không lộ dữ liệu.
- Hai update đồng thời cùng dòng: stale version bị từ chối bằng `409`.
- API lỗi khi update quantity: UI giữ dữ liệu server gần nhất và báo lỗi.

## 7. Quy tắc nghiệp vụ

- **BR-CART-001 [TARGET]**: Chỉ hoa `Available` được thêm mới; trạng thái do Admin đặt, không phải số tồn. Nguồn sở hữu: `feat-admin-product-management`, FR-10.
- **BR-CART-002 [RESOLVED]**: Mỗi dòng có số nguyên từ 1 đến 20. Add cùng
  Product cộng quantity vào dòng hiện tại và từ chối nếu tổng vượt 20. N không
  biểu thị tồn kho.
- **BR-CART-003 [TARGET]**: Nếu đã nằm trong cart rồi chuyển `Unavailable`, giữ dòng và gắn nhãn; không xóa tự động.
- **BR-CART-004 [TARGET]**: Cart có dòng `Unavailable` hoặc giá chưa được
  review/xác nhận không thể checkout; kiểm tra server-side tại thời điểm đặt.
- **BR-CART-005 [AS-BUILT]**: Model Cart hiện liên kết user và items product/quantity; không xác nhận persistence behavior API vì API chưa có.

## 8. Yêu cầu chức năng

- **FR-CART-001 [TARGET | FR-09]**: Customer thêm được hoa `Available` vào cart của mình.
- **FR-CART-002 [TARGET | FR-10]**: Số lượng dòng là số nguyên từ 1 đến 20;
  server kiểm tra cả add và update.
- **FR-CART-003 [TARGET | FR-11]**: Customer xóa dòng và xem subtotal/total.
- **FR-CART-004 [TARGET | FR-10]**: Hoa đổi sang `Unavailable` vẫn hiển thị với nhãn “Hiện không có sẵn”.
- **FR-CART-005 [TARGET | FR-10, FR-12]**: Server từ chối checkout khi Cart
  còn dòng `Unavailable` hoặc giá chưa được review/xác nhận.
- **FR-CART-006 [TARGET | NFR-04]**: Customer chỉ đọc/sửa cart của mình.

## 9. Yêu cầu phi chức năng

- **NFR-CART-001 [TARGET]**: Server kiểm tra ownership và trạng thái khả dụng, không tin dữ liệu client. Nguồn: NFR-01/04.
- **NFR-CART-002 [TARGET]**: Lỗi/loading/empty có thể phân biệt, thông báo dễ hiểu. Nguồn: NFR-06/07.
- Không đặt giới hạn hiệu năng số học.

## 10. Thực thể chính

- **Cart [AS-BUILT/TARGET]:** model hiện gắn một user và danh sách item
  product/quantity; bổ sung server-side `reviewedPrice` để phát hiện giá đổi
  và xác nhận giá mới; dùng optimistic concurrency/version cho mutation.
- **Product [AS-BUILT]:** model hiện có price, stock, category và status
  `Available`/`Unavailable`; nghiệp vụ dùng status, không dùng stock.
- **Quantity limit N [RESOLVED]:** mỗi dòng từ 1 đến 20; không biểu thị tồn kho.

## 11. Tiêu chí thành công

- **SC-CART-001 [TARGET]**: Mọi dòng mới được thêm đều thuộc product `Available`.
- **SC-CART-002 [TARGET]**: Số lượng invalid bị server từ chối; số lượng hợp lệ tính lại tổng đúng theo giá hiện hành.
- **SC-CART-003 [TARGET]**: Dòng chuyển `Unavailable` được giữ/đánh nhãn và checkout bị chặn đến khi xóa.
- **SC-CART-004 [TARGET]**: Không thể đọc/sửa cart người khác.

## 12. Giả định

- **[TARGET]** Chỉ Customer đăng nhập dùng giỏ.
- **[AS-BUILT]** Cart model hiện có user/items.
- **[RESOLVED]** Giỏ lưu server-side theo Customer, không guest/local/merge và
  không tự hết hạn. Cập nhật concurrent dùng optimistic concurrency; stale
  request yêu cầu reload.

## 13. Phụ thuộc

- `feat-auth-session`, `feat-auth-access-control` để nhận diện và kiểm tra Customer.
- `feat-catalog-browsing` / `feat-admin-product-management` cung cấp Product identity, giá và availability contract.
- `feat-customer-order` phải dùng cùng cart/status rule khi checkout.

## 14. Câu hỏi mở

- **Q-CART-001 [RESOLVED]** N = 20; add trùng Product cộng quantity nhưng không
  vượt giới hạn.
- **Q-CART-002 [RESOLVED]** Server-side theo Customer, không guest/local/merge,
  không tự hết hạn.
- **Q-CART-003 [RESOLVED]** Nếu giá đổi, checkout bị chặn tới khi Customer xem
  lại và xác nhận giá mới; contract Cart cần hỗ trợ phát hiện việc giá đã đổi.
- **Q-CART-004 [RESOLVED]** Optimistic concurrency/version; stale update trả
  `409` và yêu cầu tải lại Cart.
- **API semantics [RESOLVED]** Một dòng cho mỗi Product; add trùng cộng
  quantity. Cart lỗi dùng `{ message, error: { code } }`; Product ref thiếu
  được giữ để xóa, với `product: null`, `isMissing: true` và totals null.
