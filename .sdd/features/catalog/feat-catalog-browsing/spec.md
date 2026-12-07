# Đặc tả tính năng: Duyệt catalog và chi tiết hoa

**Feature ID:** `feat-catalog-browsing`  
**FR gốc:** FR-04, FR-08  
**Trạng thái:** TARGET; catalog đang được triển khai theo hợp đồng đã được xác nhận.

## 1. Tổng quan tính năng và bối cảnh nghiệp vụ

Visitor và Customer cần xem mẫu hoa đang được cửa hàng chào bán, giá, ảnh và thông tin để chọn trước khi mua. Feature này cung cấp trang catalog công khai và trang chi tiết cho hoa khả dụng. Trạng thái khả dụng do Admin đặt theo `feat-admin-product-management`.

## 2. Phạm vi

- Backend/API: truy xuất catalog và chi tiết hoa công khai theo Product contract đã được plan duyệt.
- Category: tổ chức danh mục thành nhóm cha/con; các nhóm cha là `Hoa thả bình`, `Hoa thành phẩm`, `Hoa sự kiện`.
- Frontend: trình bày cây danh mục để chọn nhóm cha hoặc mục con; lọc catalog theo lựa chọn; trình bày danh sách và chi tiết gồm tên, ảnh, giá, mô tả, danh mục.
- Tích hợp: chỉ hiển thị sản phẩm `Available`; không khả dụng không được trả như kết quả công khai.
- Dữ liệu: đọc Product/Category; không tạo/sửa dữ liệu Admin.
- Nghiệm thu: list/detail khớp dữ liệu nguồn và không lộ hoa `Unavailable`.

## 3. Ngoài phạm vi

- Tìm kiếm và sắp xếp giá: `feat-catalog-search-filter-sort`.
- CRUD/đổi trạng thái khả dụng sản phẩm: `feat-admin-product-management`.
- Quản trị CRUD danh mục: `feat-admin-category-management`; catalog chỉ đọc danh mục.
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
- **Given** có cây danh mục hoa, **When** Visitor mở catalog, **Then** chỉ thấy “Tất cả hoa” và ba nhóm cha; chọn nhóm cha lọc toàn bộ sản phẩm thuộc nhóm đó, còn di chuột hoặc focus bàn phím vào nhóm cha sẽ mở các mục con tương ứng để chọn. Trên màn hình cảm ứng, nút mở danh mục con cung cấp thao tác tương đương.

### Story CAT-BROWSE-2 — Xem chi tiết hoa

Với tư cách Visitor, tôi muốn mở một hoa đang khả dụng để xem thông tin trước khi quyết định.

**Kiểm thử độc lập:** mở chi tiết một Product `Available`; thử truy cập trực tiếp ID một Product `Unavailable`.

**Kịch bản chấp nhận:**

- **Given** hoa `Available`, **When** mở chi tiết, **Then** thấy tên, mô tả, giá, ảnh và danh mục.
- **Given** hoa `Unavailable` hoặc không tồn tại, **When** mở URL chi tiết, **Then** không trả dữ liệu hoa và hiển thị trạng thái không tìm thấy.

## 6. Trường hợp biên

- Product bị chuyển sang `Unavailable` trong lúc trang đang mở: dữ liệu mới phải được xác minh lại trước thao tác mua ở cart/checkout.
- Ảnh URL rỗng/hỏng: giao diện vẫn đọc được tên và thông tin còn lại; xử lý ảnh dự phòng cụ thể thuộc UI plan.
- Category reference bị thiếu hoặc không tồn tại: bỏ qua sản phẩm đó khỏi catalog công khai, không làm hỏng danh sách.
- API lỗi hoặc kết nối mất: hiển thị lỗi/thử lại theo NFR-07.
- Product thuộc Category `Inactive` hoặc nhóm cha `Inactive` không hiển thị công khai (phương án B đã chọn).

## 7. Quy tắc nghiệp vụ

- **BR-CB-001 [TARGET]**: Catalog công khai chỉ hiển thị hoa được Admin đặt `Available`; quy tắc sở hữu tại `feat-admin-product-management`.
- **BR-CB-002 [TARGET]**: Chi tiết hoa `Unavailable` không tiết lộ thông tin qua catalog hoặc truy cập trực tiếp.
- **BR-CB-003 [RESOLVED]**: Theo lựa chọn B của FR-15, ẩn hoa thuộc Category `Inactive`.
- **BR-CB-004 [TARGET]**: Product thuộc danh mục con của nhóm cha được hiển thị khi chọn nhóm cha; chọn danh mục con chỉ hiển thị Product gắn trực tiếp với mục con.

## 8. Yêu cầu chức năng

- **FR-CB-001 [TARGET | FR-04]**: Visitor/Customer xem danh sách hoa `Available` với tên, ảnh và giá.
- **FR-CB-002 [TARGET | FR-08]**: Chi tiết hoa `Available` hiển thị mô tả, giá, ảnh và danh mục.
- **FR-CB-003 [TARGET | FR-04, FR-08]**: API/UI công khai không trả chi tiết Product `Unavailable`.
- **FR-CB-004 [TARGET | NFR-07]**: Catalog/detail phân biệt loading, empty, error và not-found.
- **FR-CB-005 [TARGET]**: Public category API trả cây danh mục đang Active; catalog hỗ trợ lọc theo danh mục cha hoặc con mà không trả sản phẩm `Unavailable` hoặc thuộc danh mục `Inactive`.

## 9. Yêu cầu phi chức năng

- **NFR-CB-001 [TARGET]**: Catalog công khai không yêu cầu role; dữ liệu Admin/nhạy cảm không được trả. Nguồn: FR-04, NFR-04.
- **NFR-CB-002 [TARGET]**: Điều khiển và trạng thái dùng được ở màn hình nhỏ, bàn phím và có nhãn chữ. Nguồn: NFR-05/06.
- Không đặt SLA hoặc mục tiêu ảnh chưa được xác nhận.

## 10. Thực thể chính

- **Product [AS-BUILT]:** model có name, description, price, image, stock, category và status (`Available`/`Unavailable`).
- **Category [TARGET]:** model có `name`, `description`, `image`, `status`, và `parentCategory` tham chiếu Category cha; danh mục cha không có `parentCategory`.
- Public API: `GET /api/categories` trả cây `{ _id, name, children }`; `GET /api/products?categoryId={id}` lọc theo một danh mục hoặc toàn bộ con trực tiếp của danh mục cha.

## 11. Tiêu chí thành công

- **SC-CB-001 [TARGET]**: Không có hoa `Unavailable` trong kết quả catalog/detail công khai.
- **SC-CB-002 [TARGET]**: Mỗi hoa khả dụng có đủ dữ liệu FR-04/08 hoặc trạng thái thiếu dữ liệu rõ ràng.
- **SC-CB-003 [TARGET]**: Loading/empty/error/not-found đều có thể quan sát và kiểm thử.

## 12. Giả định

- **[AS-BUILT]** Product/Category Mongoose models tồn tại.
- **[TARGET]** Admin là nguồn đặt trạng thái khả dụng.
- **[RESOLVED]** Category `Inactive` và sản phẩm thuộc danh mục đó không xuất hiện công khai (phương án B).

## 13. Phụ thuộc

- Product/Category model hiện có.
- Tích hợp dữ liệu với `feat-admin-product-management` để quản trị availability.
- `feat-catalog-search-filter-sort` dùng tập dữ liệu/định danh sản phẩm công khai do feature này định nghĩa.

## 14. Câu hỏi mở

- **Q-CB-002 [NEEDS CLARIFICATION]** Gallery nhiều ảnh, ảnh dự phòng, pagination và currency format là gì? Không tự thêm vào acceptance.
