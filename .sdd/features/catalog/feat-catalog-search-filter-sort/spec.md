# Đặc tả tính năng: Tìm kiếm, lọc và sắp xếp catalog

**Feature ID:** `feat-catalog-search-filter-sort`  
**FR gốc:** FR-05, FR-06, FR-07  
**Trạng thái:** AS-BUILT; search, category filter, price sort và pagination đã được triển khai theo contract đã duyệt.

## 1. Tổng quan tính năng và bối cảnh nghiệp vụ

Khách tìm mẫu hoa theo tên, thu hẹp kết quả theo danh mục và sắp xếp theo giá để duyệt catalog hiệu quả. Feature bổ sung thao tác truy vấn cho catalog; dữ liệu và chi tiết sản phẩm công khai thuộc `feat-catalog-browsing`.

## Clarifications

### Session 2026-12-07

- Q-CFS-001 → Search không phân biệt hoa thường, chỉ tìm trên tên Product; trim query và coi chuỗi rỗng/whitespace là không áp dụng search. Không tìm trong mô tả.
- Q-CFS-002 → Có phân trang server-side, cố định 12 sản phẩm/trang; khi giá bằng nhau, sắp xếp phụ theo `_id` tăng dần.
- Q-CFS-002 → Response phân trang dùng `{ items, pagination: { page, pageSize, totalItems, totalPages } }`.
- Q-CFS-003 → Chọn phương án B của FR-15: ẩn Product thuộc Category `Inactive`, thống nhất với `feat-catalog-browsing`.
- API query contract được duyệt: `q`, `categoryId`, `sort=price_asc|price_desc`, `page`; giữ HTTP 400 cho query không hợp lệ và áp dụng search/category đồng thời.

## 2. Phạm vi

- Backend/API: hỗ trợ truy vấn tên, category và thứ tự giá theo contract sẽ được duyệt.
- Frontend: điều khiển tìm kiếm/lọc/sắp xếp và kết quả phù hợp; giữ trạng thái filter/sort rõ ràng.
- Tích hợp: chỉ áp dụng trên hoa được phép xuất hiện theo catalog browsing và FR-15.
- Dữ liệu: đọc Product/Category hiện có; không thay đổi dữ liệu.
- Nghiệm thu: điều kiện đồng thời cho kết quả khớp tên/category, đúng thứ tự giá và phân trang 12 sản phẩm/trang.

## 3. Ngoài phạm vi

- Tạo/sửa Product/Category: Admin features.
- Chi tiết hoa: `feat-catalog-browsing`.
- Tìm trong mô tả và filter URL persistence: ngoài phạm vi; pagination 12 sản phẩm/trang thuộc phạm vi.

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
- **Given** từ khóa trùng tên một Category đang hoạt động, **When** khách tìm kiếm, **Then** catalog chọn Category đó và hiển thị sản phẩm thuộc Category (kể cả danh mục con nếu tìm danh mục cha).
- **Given** không có tên khớp, **When** tìm kiếm, **Then** hiển thị trạng thái rỗng.

### Story CFS-2 — Lọc và sắp xếp

Với tư cách khách, tôi muốn lọc theo category và xem giá tăng/giảm để so sánh hoa.

**Kiểm thử độc lập:** áp dụng category cùng thứ tự giá trên bộ dữ liệu có nhiều giá.

**Kịch bản chấp nhận:**

- **Given** một category và một thứ tự giá được chọn, **When** áp dụng đồng thời, **Then** mọi kết quả thuộc category đó và có thứ tự giá tương ứng.
- **Given** category `Inactive`, **When** mở bộ lọc hoặc tìm trong catalog, **Then** category không xuất hiện và sản phẩm thuộc category đó không được trả về theo phương án B của FR-15.

## 6. Trường hợp biên

- Chuỗi tìm kiếm rỗng/whitespace được trim và tương đương không áp dụng search; khi khách xóa nội dung trường tìm kiếm, trang trở về trang 1 và tải kết quả hiện hành.
- Không khớp tên/category hoặc tổ hợp filter không có sản phẩm: empty state.
- Filter category không còn active trong lúc request: không trả category như lựa chọn hợp lệ.
- Query whitespace được trim và bỏ qua; giá bằng nhau sắp xếp theo `_id` tăng dần.
- Page không hợp lệ trả HTTP 400; page vượt quá tổng số trang trả `items` rỗng cùng metadata hiện tại.
- API lỗi: thông báo theo NFR-07.

## 7. Quy tắc nghiệp vụ

- **BR-CFS-001 [TARGET]**: Search khớp toàn bộ hoặc một phần tên. Nguồn: FR-05.
- **BR-CFS-002 [TARGET]**: Filter theo danh mục. Nguồn: FR-06.
- **BR-CFS-003 [TARGET]**: Sort giá tăng dần/giảm dần. Nguồn: FR-07.
- **BR-CFS-004 [TARGET]**: Không để `Unavailable` lọt vào kết quả tìm kiếm; tham chiếu `BR-CB-001` tại `feat-catalog-browsing`.
- **BR-CFS-005 [RESOLVED]**: Product thuộc Category `Inactive` không xuất hiện trong catalog/search; Category đó không có trong bộ lọc. Dùng phương án B của FR-15.

## 8. Yêu cầu chức năng

- **FR-CFS-001 [TARGET | FR-05]**: Người dùng tìm theo toàn bộ/một phần tên sản phẩm; từ khóa khớp duy nhất tên Category đang hoạt động được hiểu là lọc theo Category đó.
- **FR-CFS-002 [TARGET | FR-06]**: Người dùng lọc sản phẩm theo danh mục đang được cung cấp trong catalog.
- **FR-CFS-003 [TARGET | FR-07]**: Người dùng sắp xếp giá tăng dần hoặc giảm dần.
- **FR-CFS-004 [TARGET | FR-05–07]**: Khi kết hợp tìm/lọc/sort, kết quả thỏa đồng thời các điều kiện.
- **FR-CFS-005 [RESOLVED]**: Search không phân biệt hoa thường và chỉ tìm trong tên; whitespace không áp dụng search. Catalog phân trang 12 sản phẩm/trang; Product cùng giá được xếp theo `_id` tăng dần.

## 9. Yêu cầu phi chức năng

- **NFR-CFS-001 [TARGET]**: Kết quả phân biệt trạng thái loading/empty/error và dùng được bằng bàn phím. Nguồn: NFR-06/07.
- Không đặt ngưỡng latency, page size hoặc giới hạn query chưa được thống nhất.

## 10. Thực thể chính

- **Product [AS-BUILT]:** hiện có `name`, `price`, `category` và các trường sản phẩm khác.
- **Category [AS-BUILT]:** entity có model hiện tại và `status` `Active`/`Inactive`.
- **Search/filter criteria [TARGET]:** input logic, không phải entity lưu trữ mới.

## 11. Tiêu chí thành công

- **SC-CFS-001 [TARGET]**: Search trả đúng sản phẩm khớp toàn bộ/một phần tên.
- **SC-CFS-002 [TARGET]**: Filter category và sort giá có thể phối hợp và cho kết quả kiểm chứng được.
- **SC-CFS-003 [TARGET]**: Không có kết quả `Unavailable` trong truy vấn công khai.

## 12. Giả định

- **[AS-BUILT]** Product có trường tên/giá và reference category.
- **[TARGET]** Tính năng áp dụng trên catalog công khai.
- Search case-insensitive, chỉ trên tên; pagination 12 sản phẩm/trang và tie-break `_id` tăng dần đã được xác nhận.

## 13. Phụ thuộc

- `feat-catalog-browsing` sở hữu tập sản phẩm công khai và trạng thái loading/error base.
- Category data từ `feat-admin-category-management`; chọn filter dùng chung ID category.
- Availability rule từ `feat-admin-product-management`.

## 14. Câu hỏi mở

Không còn câu hỏi mở ảnh hưởng đến contract của feature. Các quyết định đã chốt được ghi trong mục Clarifications.
