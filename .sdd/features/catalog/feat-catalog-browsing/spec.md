# Đặc tả tính năng: Duyệt catalog và chi tiết hoa

**Feature ID:** `feat-catalog-browsing`  
**FR gốc:** FR-04, FR-08  
**Trạng thái:** TARGET; frontend hiện là starter Vite và chưa có catalog Bloomify.

## 1. Tổng quan tính năng và bối cảnh nghiệp vụ

Visitor và Customer cần xem mẫu hoa đang được cửa hàng chào bán, giá, ảnh và thông tin để chọn trước khi mua. Feature này cung cấp trang catalog công khai và trang chi tiết cho hoa khả dụng. Trạng thái khả dụng do Admin đặt theo `feat-admin-product-management`.

## 2. Phạm vi

- Backend/API: truy xuất catalog và chi tiết hoa công khai theo Product contract đã được plan duyệt.
- Frontend: trình bày danh sách và chi tiết gồm tên, ảnh, giá, mô tả, danh mục; thể hiện loading/empty/error/not-found.
- Tích hợp: chỉ hiển thị sản phẩm `Available`; không khả dụng không được trả như kết quả công khai.
- Dữ liệu: đọc Product/Category; không tạo/sửa dữ liệu Admin.
- Nghiệm thu: list/detail khớp dữ liệu nguồn và không lộ hoa `Unavailable`.

## 3. Ngoài phạm vi

- Tìm kiếm, lọc và sắp xếp: `feat-catalog-search-filter-sort`.
- CRUD/đổi trạng thái khả dụng sản phẩm: `feat-admin-product-management`.
- Chính sách sản phẩm thuộc danh mục `Inactive`: FR-15, trạng thái `NEEDS CLARIFICATION`.
- Giỏ và đặt hàng: `feat-customer-cart`, `feat-customer-order`.

## 4. Tác nhân và tóm tắt phân quyền

| Tác nhân | Quyền |
|---|---|
| Visitor | Xem catalog và chi tiết hoa công khai. |
| Customer | Như Visitor; chi tiết đơn/giỏ thuộc feature khác. |
| Admin | Quản lý dữ liệu ở feature Admin; catalog này chỉ đọc. |

## 5. Câu chuyện người dùng và kiểm thử độc lập

### Story CAT-BROWSE-1 — Xem catalog khả dụng

Với tư cách Visitor, tôi muốn xem các hoa cửa hàng đang đánh dấu `Available` để khám phá mẫu có thể đặt.

**Kiểm thử độc lập:** chuẩn bị một Product `Available` và một `Unavailable`; gọi catalog và so sánh kết quả với Product nguồn.

**Kịch bản chấp nhận:**

- **Given** có hoa `Available` và `Unavailable`, **When** Visitor mở catalog, **Then** danh sách chỉ chứa hoa `Available` và mỗi mục có tên, ảnh, giá.
- **Given** không có hoa khả dụng, **When** catalog tải, **Then** hiển thị empty state rõ ràng.

### Story CAT-BROWSE-2 — Xem chi tiết hoa

Với tư cách Visitor, tôi muốn mở một hoa đang khả dụng để xem thông tin trước khi quyết định.

**Kiểm thử độc lập:** mở chi tiết một Product `Available`; thử truy cập trực tiếp ID một Product `Unavailable`.

**Kịch bản chấp nhận:**

- **Given** hoa `Available`, **When** mở chi tiết, **Then** thấy tên, mô tả, giá, ảnh và danh mục.
- **Given** hoa `Unavailable` hoặc không tồn tại, **When** mở URL chi tiết, **Then** không trả dữ liệu hoa và hiển thị trạng thái không tìm thấy.

## 6. Trường hợp biên

- Product bị chuyển sang `Unavailable` trong lúc trang đang mở: dữ liệu mới phải được xác minh lại trước thao tác mua ở cart/checkout.
- Ảnh URL rỗng/hỏng: giao diện vẫn đọc được tên và thông tin còn lại; xử lý ảnh dự phòng cụ thể thuộc UI plan.
- Category reference bị thiếu hoặc không tồn tại: không làm hỏng toàn bộ catalog; cách biểu diễn thiếu danh mục cần contract.
- API lỗi hoặc kết nối mất: hiển thị lỗi/thử lại theo NFR-07.
- Product `Available` thuộc category `Inactive`: cách hiển thị còn phụ thuộc lựa chọn FR-15.

## 7. Quy tắc nghiệp vụ

- **BR-CB-001 [TARGET]**: Catalog công khai chỉ hiển thị hoa được Admin đặt `Available`; quy tắc sở hữu tại `feat-admin-product-management`.
- **BR-CB-002 [TARGET]**: Chi tiết hoa `Unavailable` không tiết lộ thông tin qua catalog hoặc truy cập trực tiếp.
- **BR-CB-003 [NEEDS CLARIFICATION]**: Hoa khả dụng thuộc category `Inactive` hiển thị theo phương án A/B ở FR-15.

## 8. Yêu cầu chức năng

- **FR-CB-001 [TARGET | FR-04]**: Visitor/Customer xem danh sách hoa `Available` với tên, ảnh và giá.
- **FR-CB-002 [TARGET | FR-08]**: Chi tiết hoa `Available` hiển thị mô tả, giá, ảnh và danh mục.
- **FR-CB-003 [TARGET | FR-04, FR-08]**: API/UI công khai không trả chi tiết Product `Unavailable`.
- **FR-CB-004 [TARGET | NFR-07]**: Catalog/detail phân biệt loading, empty, error và not-found.

## 9. Yêu cầu phi chức năng

- **NFR-CB-001 [TARGET]**: Catalog công khai không yêu cầu role; dữ liệu Admin/nhạy cảm không được trả. Nguồn: FR-04, NFR-04.
- **NFR-CB-002 [TARGET]**: Điều khiển và trạng thái dùng được ở màn hình nhỏ, bàn phím và có nhãn chữ. Nguồn: NFR-05/06.
- Không đặt SLA hoặc mục tiêu ảnh chưa được xác nhận.

## 10. Thực thể chính

- **Product [AS-BUILT]:** model hiện có name, description, price, image, stock, category. `isAvailable` chưa có; availability là TARGET, không phải AS-BUILT.
- **Category [AS-BUILT]:** model hiện có name, description, image; trạng thái `Active`/`Inactive` chưa có trong model.
- Không quy định API response fields hay schema mới trong spec.

## 11. Tiêu chí thành công

- **SC-CB-001 [TARGET]**: Không có hoa `Unavailable` trong kết quả catalog/detail công khai.
- **SC-CB-002 [TARGET]**: Mỗi hoa khả dụng có đủ dữ liệu FR-04/08 hoặc trạng thái thiếu dữ liệu rõ ràng.
- **SC-CB-003 [TARGET]**: Loading/empty/error/not-found đều có thể quan sát và kiểm thử.

## 12. Giả định

- **[AS-BUILT]** Product/Category Mongoose models tồn tại.
- **[TARGET]** Admin là nguồn đặt trạng thái khả dụng.
- **[NEEDS CLARIFICATION]** Hiển thị hoa thuộc category `Inactive` theo FR-15.

## 13. Phụ thuộc

- Product/Category model hiện có.
- Tích hợp dữ liệu với `feat-admin-product-management`; cần chốt Product availability contract trước integration.
- `feat-catalog-search-filter-sort` dùng tập dữ liệu/định danh sản phẩm công khai do feature này định nghĩa.

## 14. Câu hỏi mở

- **Q-CB-001 [NEEDS CLARIFICATION]** FR-15 chọn phương án A hay B cho hoa thuộc category `Inactive`?
- **Q-CB-002 [NEEDS CLARIFICATION]** Gallery nhiều ảnh, ảnh dự phòng, pagination và currency format là gì? Không tự thêm vào acceptance.
