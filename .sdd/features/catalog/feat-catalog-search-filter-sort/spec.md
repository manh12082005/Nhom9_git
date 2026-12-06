# Đặc tả tính năng: Tìm kiếm, lọc và sắp xếp catalog

**Feature ID:** `feat-catalog-search-filter-sort`  
**FR gốc:** FR-05, FR-06, FR-07  
**Trạng thái:** TARGET; các điều khiển catalog chưa được triển khai.

## 1. Tổng quan tính năng và bối cảnh nghiệp vụ

Khách tìm mẫu hoa theo tên, thu hẹp kết quả theo danh mục và sắp xếp theo giá để duyệt catalog hiệu quả. Feature bổ sung thao tác truy vấn cho catalog; dữ liệu và chi tiết sản phẩm công khai thuộc `feat-catalog-browsing`.

## 2. Phạm vi

- Backend/API: hỗ trợ truy vấn tên, category và thứ tự giá theo contract sẽ được duyệt.
- Frontend: điều khiển tìm kiếm/lọc/sắp xếp và kết quả phù hợp; giữ trạng thái filter/sort rõ ràng.
- Tích hợp: chỉ áp dụng trên hoa được phép xuất hiện theo catalog browsing và FR-15.
- Dữ liệu: đọc Product/Category hiện có; không thay đổi dữ liệu.
- Nghiệm thu: điều kiện đồng thời cho kết quả khớp tên/category và đúng thứ tự giá.

## 3. Ngoài phạm vi

- Tạo/sửa Product/Category: Admin features.
- Chi tiết hoa: `feat-catalog-browsing`.
- Tìm trong mô tả, pagination, filter URL persistence: chưa xác nhận.

## 4. Tác nhân và tóm tắt phân quyền

| Tác nhân | Quyền |
|---|---|
| Visitor | Tìm/lọc/sắp xếp catalog công khai. |
| Customer | Như Visitor. |
| Admin | Không dùng feature này để sửa dữ liệu. |

Không cần đăng nhập cho catalog theo requirements.

## 5. Câu chuyện người dùng và kiểm thử độc lập

### Story CFS-1 — Tìm hoa theo tên

Với tư cách khách, tôi muốn tìm toàn bộ hoặc một phần tên hoa để rút ngắn danh sách mẫu.

**Kiểm thử độc lập:** tạo fixture tên hoa có phần trùng/không trùng, áp dụng tìm kiếm và so kết quả.

**Kịch bản chấp nhận:**

- **Given** có sản phẩm tên chứa cụm tìm kiếm, **When** khách tìm toàn bộ hoặc một phần tên, **Then** sản phẩm khớp được trả về.
- **Given** không có tên khớp, **When** tìm kiếm, **Then** hiển thị trạng thái rỗng.

### Story CFS-2 — Lọc và sắp xếp

Với tư cách khách, tôi muốn lọc theo category và xem giá tăng/giảm để so sánh hoa.

**Kiểm thử độc lập:** áp dụng category cùng thứ tự giá trên bộ dữ liệu có nhiều giá.

**Kịch bản chấp nhận:**

- **Given** một category và một thứ tự giá được chọn, **When** áp dụng đồng thời, **Then** mọi kết quả thuộc category đó và có thứ tự giá tương ứng.
- **Given** category `Inactive`, **When** mở bộ lọc, **Then** category không xuất hiện; hành vi sản phẩm thuộc category đó theo phương án FR-15 chưa xác nhận.

## 6. Trường hợp biên

- Chuỗi tìm kiếm rỗng/whitespace: hành vi reset hoặc trả danh sách chưa có mô tả trong FR, cần plan xác định.
- Không khớp tên/category hoặc tổ hợp filter không có sản phẩm: empty state.
- Filter category không còn active trong lúc request: không trả category như lựa chọn hợp lệ.
- Giá bằng nhau: thứ tự phụ khi tie chưa được xác định.
- API lỗi: thông báo theo NFR-07.

## 7. Quy tắc nghiệp vụ

- **BR-CFS-001 [TARGET]**: Search khớp toàn bộ hoặc một phần tên. Nguồn: FR-05.
- **BR-CFS-002 [TARGET]**: Filter theo danh mục. Nguồn: FR-06.
- **BR-CFS-003 [TARGET]**: Sort giá tăng dần/giảm dần. Nguồn: FR-07.
- **BR-CFS-004 [TARGET]**: Không để `Unavailable` lọt vào kết quả tìm kiếm; tham chiếu `BR-CB-001` tại `feat-catalog-browsing`.
- **BR-CFS-005 [NEEDS CLARIFICATION]**: Quy tắc products thuộc category `Inactive` theo FR-15.

## 8. Yêu cầu chức năng

- **FR-CFS-001 [TARGET | FR-05]**: Người dùng tìm theo toàn bộ hoặc một phần tên sản phẩm.
- **FR-CFS-002 [TARGET | FR-06]**: Người dùng lọc sản phẩm theo danh mục đang được cung cấp trong catalog.
- **FR-CFS-003 [TARGET | FR-07]**: Người dùng sắp xếp giá tăng dần hoặc giảm dần.
- **FR-CFS-004 [TARGET | FR-05–07]**: Khi kết hợp tìm/lọc/sort, kết quả thỏa đồng thời các điều kiện.
- **FR-CFS-005 [NEEDS CLARIFICATION]**: Case sensitivity, tìm trong mô tả, tie-break và pagination chưa được requirements chốt.

## 9. Yêu cầu phi chức năng

- **NFR-CFS-001 [TARGET]**: Kết quả phân biệt trạng thái loading/empty/error và dùng được bằng bàn phím. Nguồn: NFR-06/07.
- Không đặt ngưỡng latency, page size hoặc giới hạn query chưa được thống nhất.

## 10. Thực thể chính

- **Product [AS-BUILT]:** hiện có `name`, `price`, `category` và các trường sản phẩm khác.
- **Category [AS-BUILT]:** entity có model hiện tại; `Active`/`Inactive` là TARGET, field chưa tồn tại.
- **Search/filter criteria [TARGET]:** input logic, không phải entity lưu trữ mới.

## 11. Tiêu chí thành công

- **SC-CFS-001 [TARGET]**: Search trả đúng sản phẩm khớp toàn bộ/một phần tên.
- **SC-CFS-002 [TARGET]**: Filter category và sort giá có thể phối hợp và cho kết quả kiểm chứng được.
- **SC-CFS-003 [TARGET]**: Không có kết quả `Unavailable` trong truy vấn công khai.

## 12. Giả định

- **[AS-BUILT]** Product có trường tên/giá và reference category.
- **[TARGET]** Tính năng áp dụng trên catalog công khai.
- **[NEEDS CLARIFICATION]** Search case sensitivity, mô tả và tie-break.

## 13. Phụ thuộc

- `feat-catalog-browsing` sở hữu tập sản phẩm công khai và trạng thái loading/error base.
- Category data từ `feat-admin-category-management`; chọn filter dùng chung ID category.
- Availability rule từ `feat-admin-product-management`.

## 14. Câu hỏi mở

- **Q-CFS-001 [NEEDS CLARIFICATION]** Tìm kiếm có phân biệt hoa thường không và có tìm trong mô tả không?
- **Q-CFS-002 [NEEDS CLARIFICATION]** Có pagination không, page size bao nhiêu và tie giá xử lý thế nào?
- **Q-CFS-003 [NEEDS CLARIFICATION]** Chọn phương án nào cho category `Inactive` theo FR-15?
