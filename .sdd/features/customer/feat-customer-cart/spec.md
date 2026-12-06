# Đặc tả tính năng: Giỏ hàng Customer

**Feature ID:** `feat-customer-cart`  
**FR gốc:** FR-09, FR-10, FR-11  
**Trạng thái:** TARGET; UI hiện là Vite starter, cart model có nhưng luồng chưa được triển khai.

## 1. Tổng quan tính năng và bối cảnh nghiệp vụ

Customer gom các hoa đang khả dụng vào giỏ, điều chỉnh số lượng và xem tạm tính trước khi đặt. Bloomify dùng trạng thái khả dụng do Admin đặt, không dùng tồn kho định lượng. Giỏ phải giữ một dòng đã thêm nếu hoa chuyển thành `Unavailable`, để Customer chủ động xóa trước checkout.

## 2. Phạm vi

- Backend/API: thêm/sửa/xóa dòng, kiểm tra Customer ownership, kiểm tra trạng thái khi thêm và số lượng 1..N.
- Frontend: hiển thị dòng hàng, số lượng, subtotal, total, nhãn “Hiện không có sẵn”, loading/empty/error.
- Tích hợp: xác thực Customer và Product availability; checkout chặn nếu còn dòng `Unavailable`.
- Dữ liệu: Cart gắn user và item product/quantity theo model hiện có; không suy diễn nơi lưu ngoài DB.
- Nghiệm thu: chỉ thêm hoa `Available`; hàng đổi sang `Unavailable` vẫn ở giỏ nhưng chặn checkout; N chờ xác nhận.

## 3. Ngoài phạm vi

- Trang catalog/search/detail: catalog features.
- Checkout/tạo đơn/lịch sử: `feat-customer-order`.
- Tồn kho theo số lượng: không thuộc nghiệp vụ Bloomify đã chốt.
- Giỏ ẩn danh/merge cart: chưa được xác nhận.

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
- **Given** số lượng là số nguyên trong 1..N đã được nhóm xác nhận, **When** cập nhật dòng, **Then** subtotal/total được tính lại.
- **Given** hoa `Unavailable`, **When** Customer thử thêm, **Then** Backend từ chối.

### Story CART-2 — Xử lý hoa hết khả dụng trong giỏ

Với tư cách Customer, tôi muốn nhận biết hoa trong giỏ không còn khả dụng và xóa nó trước khi đặt.

**Kiểm thử độc lập:** thêm hoa `Available`, chuyển trạng thái thành `Unavailable`, tải lại cart và thử checkout.

**Kịch bản chấp nhận:**

- **Given** hoa trong cart chuyển thành `Unavailable`, **When** Customer mở cart, **Then** dòng vẫn còn và có nhãn “Hiện không có sẵn”.
- **Given** cart còn dòng `Unavailable`, **When** Customer bắt đầu checkout, **Then** Backend kiểm tra lại trạng thái và từ chối cho đến khi dòng bị xóa.

## 6. Trường hợp biên

- Số lượng null, string, decimal, zero, âm hoặc lớn hơn N: reject.
- Product bị xóa/không tồn tại hoặc đổi state giữa read/update: lỗi dùng được và không tính theo dữ liệu stale.
- Customer yêu cầu Cart ID của người khác: không lộ dữ liệu.
- Hai update đồng thời cùng dòng: quy tắc concurrency chưa xác định.
- API lỗi khi update quantity: UI giữ dữ liệu server gần nhất và báo lỗi.

## 7. Quy tắc nghiệp vụ

- **BR-CART-001 [TARGET]**: Chỉ hoa `Available` được thêm mới; trạng thái do Admin đặt, không phải số tồn. Nguồn sở hữu: `feat-admin-product-management`, FR-10.
- **BR-CART-002 [TARGET]**: Mỗi dòng có số nguyên dương tối đa N; N đề xuất 20 hoặc 50, chưa chốt. N không biểu thị tồn kho.
- **BR-CART-003 [TARGET]**: Nếu đã nằm trong cart rồi chuyển `Unavailable`, giữ dòng và gắn nhãn; không xóa tự động.
- **BR-CART-004 [TARGET]**: Cart có dòng `Unavailable` không thể checkout cho tới khi xóa dòng; kiểm tra server-side tại thời điểm đặt.
- **BR-CART-005 [AS-BUILT]**: Model Cart hiện liên kết user và items product/quantity; không xác nhận persistence behavior API vì API chưa có.

## 8. Yêu cầu chức năng

- **FR-CART-001 [TARGET | FR-09]**: Customer thêm được hoa `Available` vào cart của mình.
- **FR-CART-002 [TARGET | FR-10]**: Số lượng dòng là số nguyên từ 1 đến N sau khi nhóm xác nhận N.
- **FR-CART-003 [TARGET | FR-11]**: Customer xóa dòng và xem subtotal/total.
- **FR-CART-004 [TARGET | FR-10]**: Hoa đổi sang `Unavailable` vẫn hiển thị với nhãn “Hiện không có sẵn”.
- **FR-CART-005 [TARGET | FR-10, FR-12]**: Server từ chối checkout khi cart còn dòng `Unavailable`.
- **FR-CART-006 [TARGET | NFR-04]**: Customer chỉ đọc/sửa cart của mình.

## 9. Yêu cầu phi chức năng

- **NFR-CART-001 [TARGET]**: Server kiểm tra ownership và trạng thái khả dụng, không tin dữ liệu client. Nguồn: NFR-01/04.
- **NFR-CART-002 [TARGET]**: Lỗi/loading/empty có thể phân biệt, thông báo dễ hiểu. Nguồn: NFR-06/07.
- Không đặt giới hạn hiệu năng số học.

## 10. Thực thể chính

- **Cart [AS-BUILT]:** model gắn một user và danh sách item product/quantity.
- **Product [AS-BUILT/TARGET]:** model hiện có price, stock, category; cờ availability chưa có và cần được quyết định trong plan.
- **Quantity limit N [NEEDS CLARIFICATION]:** constraint nghiệp vụ, không phải field tồn kho.

## 11. Tiêu chí thành công

- **SC-CART-001 [TARGET]**: Mọi dòng mới được thêm đều thuộc product `Available`.
- **SC-CART-002 [TARGET]**: Số lượng invalid bị server từ chối; số lượng hợp lệ tính lại tổng đúng theo giá hiện hành.
- **SC-CART-003 [TARGET]**: Dòng chuyển `Unavailable` được giữ/đánh nhãn và checkout bị chặn đến khi xóa.
- **SC-CART-004 [TARGET]**: Không thể đọc/sửa cart người khác.

## 12. Giả định

- **[TARGET]** Chỉ Customer đăng nhập dùng giỏ.
- **[AS-BUILT]** Cart model hiện có user/items.
- **[NEEDS CLARIFICATION]** Giỏ lưu server-side, thời hạn, xử lý nhiều tab và merge sau login cần xác nhận trong plan; không suy đoán API behavior.

## 13. Phụ thuộc

- `feat-auth-session`, `feat-auth-access-control` để nhận diện và kiểm tra Customer.
- `feat-catalog-browsing` / `feat-admin-product-management` cung cấp Product identity, giá và availability contract.
- `feat-customer-order` phải dùng cùng cart/status rule khi checkout.

## 14. Câu hỏi mở

- **Q-CART-001 [NEEDS CLARIFICATION]** Chọn N = 20 hay 50?
- **Q-CART-002 [NEEDS CLARIFICATION]** Cart lưu server-side như model hiện có hay có hỗ trợ guest/local storage? Thời hạn/merge là gì?
- **Q-CART-003 [NEEDS CLARIFICATION]** Nếu giá đổi trước checkout, UI chỉ cập nhật hay yêu cầu Customer xác nhận lại?
- **Q-CART-004 [NEEDS CLARIFICATION]** Cập nhật đồng thời quantity xử lý ra sao?
