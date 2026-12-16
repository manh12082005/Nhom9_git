---
description: Danh sách công việc triển khai tìm kiếm, lọc và sắp xếp catalog
---

# Công việc: Tìm kiếm, lọc và sắp xếp catalog

**Ngữ cảnh Speckit**: `feat-catalog-search-filter-sort`

**Đầu vào**: `spec.md`, `plan.md`, API/service catalog và UI `CatalogPage`
đang được triển khai trong `feat-catalog-browsing`.

## Điều kiện tiên quyết

- [x] Đã rà soát `backend/controllers/productController.js`,
  `backend/services/productService.js`, `frontend/src/services/productService.js`
  và `frontend/src/pages/CatalogPage.jsx`.
- [x] API `GET /api/products` hiện hỗ trợ `categoryId`; service đã lọc Product
  `Available`, Category `Active` và cây danh mục cha/con.
- [x] Q-CFS-001: search không phân biệt hoa thường, chỉ tìm trên `name`;
  trim query và coi chuỗi rỗng/whitespace như không có search.
- [x] Q-CFS-002: phân trang server-side, 12 sản phẩm/trang; giá bằng nhau
  dùng `_id` tăng dần làm thứ tự phụ.
- [x] Q-CFS-003: tái sử dụng quyết định FR-15 phương án B của
  `feat-catalog-browsing`; không hiển thị sản phẩm thuộc Category `Inactive`.
  Spec CFS đã được đồng bộ với quyết định này.
- [x] API query contract được duyệt: `q`, `categoryId`,
  `sort=price_asc|price_desc`, `page`; response `{ items, pagination }`,
  sort/page/category không hợp lệ trả HTTP 400.

## Giai đoạn 1: Chốt yêu cầu và contract

- [x] T001 Rà soát API và luồng catalog hiện tại để xác định điểm mở rộng.
  **Kết quả:** Xác nhận route, controller, service và trang catalog có sẵn;
  chưa có search hoặc sort.
- [x] T002 Xác minh feature dùng lại category hierarchy và visibility rule
  từ catalog browsing, không thay đổi schema.
- [x] T003 Giải quyết Q-CFS-001 và cập nhật search/whitespace trong spec.
- [x] T004 Giải quyết Q-CFS-002: page size 12, tie-break `_id` tăng dần;
  cập nhật spec.
- [x] T005 Chốt query params, validation và response contract; response phân
  trang có `items` và metadata `pagination`.
- [x] T006 Đồng bộ Q-CFS-003 với FR-15 phương án B đã chốt; không tạo quy tắc
  Category Inactive riêng.

## Giai đoạn 2: Backend/API

- [x] T007 Mở rộng `getPublicCatalog` để kết hợp search theo tên, category,
  sort và server pagination; trả `{ items, pagination }`.
- [x] T008 Validate `q`, `page`, `sort`, `categoryId` trong controller và giữ
  lỗi HTTP 400 theo contract.
- [x] T009 Bảo đảm mọi truy vấn tiếp tục dùng visibility rule hiện có cho
  Product Available và Category Active.
- [x] T010 Bổ sung backend tests cho search/regex, category, sort hai chiều,
  tie-break, page boundaries, page size, tổ hợp query và visibility.
  **Bằng chứng:** `backend` `npm test` đạt 10/10; bao gồm regex escaping,
  category cha/con, sort/tie-break, page 2/ngoài phạm vi, page size và
  validate/forward contract của controller.

## Giai đoạn 3: Frontend

- [x] T011 Mở rộng `getCatalog` để truyền search/category/sort/page và nhận
  response pagination đã duyệt.
- [x] T012 Thêm form search, sort control và pagination control có label,
  keyboard support và responsive theo `DESIGN.md`.
- [x] T013 Giữ criteria khi thay đổi điều khiển; reset page về 1 khi search,
  category hoặc sort đổi; xóa nội dung trường search tự reset về trang 1 và
  không hiển thị nút xóa search riêng.
- [x] T014 Bổ sung frontend tests cho search, sort, kết hợp category, chuyển
  trang, reset page, loading/empty/error và bàn phím.
  **Bằng chứng:** `frontend` `npm test` đạt 15/15; có kiểm tra phối hợp
  category/search/sort, reset page, clear search và pagination controls.
- [x] T018 Nhận diện tên Category duy nhất khi khách tìm kiếm; chọn Category và hiển thị hoa thuộc danh mục đó. Chuẩn hóa typography của các điều khiển tìm kiếm/lọc.
  **Bằng chứng:** frontend production build và lint đạt; `git diff --check` sạch; không chạy test suite trong lượt cập nhật này.

## Giai đoạn 4: Tích hợp và nghiệm thu

- [x] T015 Kiểm thử API với search/category/sort/page đồng thời; xác nhận kết
  quả, metadata và thứ tự giá.
- [x] T016 Kiểm tra không có Product Unavailable hoặc thuộc Category Inactive
  trong bất kỳ tổ hợp query nào; kiểm tra category cha/con.
- [x] T017 Chạy backend tests, frontend tests, lint và production build; ghi
  bằng chứng và cập nhật trạng thái task.
  **Bằng chứng:** backend tests 10/10; frontend tests 15/15; `npm run lint`
  không có lỗi; `npm run build` thành công.

## Ma trận FR ↔ Task

| Yêu cầu | Task | Bằng chứng nghiệm thu |
|---|---|---|
| FR-CFS-001 / BR-CFS-001 | T003, T007, T010–T015 | Match tên đầy đủ/một phần theo quy tắc đã duyệt |
| FR-CFS-002 / BR-CFS-002 | T005, T007, T011–T015 | Filter Category độc lập và kết hợp với search/sort |
| FR-CFS-003 / BR-CFS-003 | T004, T007–T008, T010–T015 | Giá tăng/giảm; tie-break theo contract |
| FR-CFS-004 | T007, T010–T015 | Các điều kiện áp dụng đồng thời theo AND |
| BR-CFS-004 / SC-CFS-003 | T009–T010, T016 | Không trả Product Unavailable |
| BR-CFS-005 | T006, T009, T016 | Category Inactive tuân thủ FR-15 đã chốt |
| NFR-CFS-001 | T012–T014, T017 | Loading/empty/error và thao tác bàn phím |
| FR-CFS-005 | T003–T006 | Câu hỏi mở được chốt hoặc ghi rõ ngoài phạm vi |

## Phụ thuộc thực hiện

1. T003–T006 đã hoàn tất; backend và frontend có thể triển khai theo contract
   thống nhất.
2. T007–T010 (backend) và T011–T014 (frontend) có thể triển khai song song;
   T015 cần cả hai nhánh hoàn tất.
3. T016 và T017 phụ thuộc kết quả tích hợp; không đánh dấu hoàn thành khi
   chưa có test/build evidence.

## Ghi chú

- T001–T006 là prerequisite/contract đã hoàn thành và có câu trả lời ghi trong
  `spec.md`; chưa đánh dấu task triển khai hoàn tất.
- Không tìm trong description, không lưu filter vào URL, không đổi schema/index
  hoặc thêm dependency.
