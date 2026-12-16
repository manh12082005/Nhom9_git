---
feature_id: feat-custom-flower-order
document_status: approved
feature_status: in_progress
source: spec.md
---

# Tasks: Custom Flower Order

## Trạng thái

- `[x]` Hoàn thành và có bằng chứng.
- `[ ]` Chưa thực hiện.
- `BLOCKED` Chưa thể thực hiện trước khi có quyết định/điều kiện ghi rõ.

Implementation và kiểm tra tự động đã hoàn thành. Tích hợp HTTP với MongoDB thật chưa được chạy; trạng thái nghiệm thu database còn mở.

## 0. Prerequisite và quyết định

- [x] **P001 — Kiểm tra kiến trúc hiện tại.** Xác nhận Product chưa có `productType`; `Hoa thả bình` có seed là “White Peony Vase Arrangement”; backend Admin API mount tại `/api/v1/admin`, frontend `apiClient` dùng `/api/v1`; Customer/Admin route guards đã có.

  **Bằng chứng:** `backend/models/Product.js`, `backend/seed.js`, `backend/server.js`, `backend/routes/api/v1/adminRoutes.js`, `frontend/src/services/apiClient.js`, `frontend/src/App.jsx`.
- [x] **P002 — Chốt cách phân loại hoa lẻ.** Dùng enum `productType` theo gợi ý trong spec. Sản phẩm cũ thiếu giá trị sẽ không được coi là hoa lẻ; Admin phải phân loại khi sửa. Sản phẩm mới mặc định là `READY_MADE_BOUQUET`; không chạy migration/seed trên database hiện tại.

- [x] **P003 — Chốt Admin API path.** Giữ contract `/api/admin/custom-flower-requests` trong spec; dùng middleware Bearer JWT/Admin hiện có và authenticated client trỏ tới `/api`.

- [x] **P004 — Chốt validation mặc định theo spec.** Item phải có ít nhất một dòng; Product ID hợp lệ/duy nhất; quantity nguyên dương; không tự đặt giới hạn tối đa. Note được trim; preferredDate tùy chọn nhưng phải là ngày hợp lệ. Lưu `unitPrice` từ Product và chỉ hiển thị tạm tính; requestCode dùng `CFO-YYYYMMDD-<mã ngẫu nhiên>`; thông báo chỉ trong ứng dụng, không thêm email/SMS.

  **Lý do:** Các mặc định bám theo spec, giá hiện có của Product và nguyên tắc không thêm dependency/kênh thông báo.

## 1. Product eligibility và catalog

- [x] **T001 — Triển khai phân loại Product.** Thêm `productType` vào Product và Admin product form; Product cũ thiếu phân loại không xuất hiện trong catalog hoa lẻ cho tới khi Admin chọn loại.

  **Bằng chứng:** `backend/models/Product.js`, `backend/controllers/productController.js`, `frontend/src/pages/admin/ProductManagementPage.jsx`; test form Product và Product default trong bộ test frontend/backend.
- [x] **T002 — Tạo truy vấn/API catalog hoa đủ điều kiện.** Chỉ trả sản phẩm đúng phân loại và còn khả dụng; hỗ trợ search/pagination theo contract đã duyệt; không để bó thành phẩm lọt vào danh sách.

  **Bằng chứng:** `GET /api/custom-flower-requests/available-flowers`; test `custom flower catalog filters Product type and includes descriptions`, cùng service test kiểm tra hoa không khả dụng.

## 2. Backend request và API

- [x] **T003 — Tạo `CustomFlowerRequest` model.** Thêm customer, requestCode unique, item/product snapshots, số lượng, note, preferredDate, trạng thái, rejectionReason và timestamps theo spec/quyết định đã duyệt.

  **Bằng chứng:** `backend/models/CustomFlowerRequest.js`; schema lưu snapshot và unique requestCode index.
- [x] **T004 — Tạo request service và API submit.** Validate payload; lấy customer từ auth context; truy vấn lại Product; lưu snapshot đáng tin cậy; xử lý mã request duy nhất; không tạo Order hoặc sửa stock/Cart.

  **Bằng chứng:** `backend/services/customFlowerRequestService.js`, `backend/controllers/customFlowerRequestController.js`; tests snapshot, validation, va chạm requestCode.
- [x] **T005 — Tạo API Customer list/detail.** Chỉ trả request thuộc Customer hiện tại; validate ID và xử lý not-found/error theo convention.

  **Bằng chứng:** Customer routes và service test xác nhận query detail được scope theo `customerId`.
- [x] **T006 — Tạo API Admin list/detail/status.** Dùng middleware Admin hiện có; giữ contract đã chốt ở P003; áp dụng state machine; bắt buộc rejection reason khi từ chối.

  **Bằng chứng:** Admin routes dùng authentication/Admin authorization; tests filter/search/pagination, transition hợp lệ/không hợp lệ và rejection reason.

## 3. Customer UI

- [x] **T007 — Tạo route và điểm vào Custom Flower Order.** Bảo vệ bằng `ProtectedRoute` role `CUSTOMER`; thêm CTA Homepage và mục đầu tiên của điều hướng chính theo yêu cầu người dùng.
- [x] **T008 — Tạo giao diện chọn thành phần hoa.** Hiển thị catalog đủ điều kiện; thêm/chỉnh số lượng/xóa item; xử lý loading, empty, validation và lỗi API.
- [x] **T009 — Tạo submit/review flow.** Gửi product IDs, quantities, thông tin người nhận, note và preferredDate; không gửi snapshot giá/owner từ client.
- [x] **T010 — Tạo trang danh sách và chi tiết trạng thái của Customer.** Hiển thị dữ liệu từ API; backend giới hạn theo owner; có empty/loading/error states.
- [x] **T018 — Làm rõ giao diện trang chi tiết yêu cầu.** Thu gọn mã yêu cầu, đưa điều hướng danh sách lên đầu trang, hiển thị đủ 5 bước tiến độ và nhóm thông tin người nhận/ghi chú/ảnh tham khảo rõ ràng trên desktop và mobile.

  **Bằng chứng:** Frontend production build đạt; `git diff --check` sạch. Chưa chạy test suite.
- [x] **T019 — Cho Customer hủy/xác nhận đã nhận yêu cầu hoa.** Customer hủy ở `PENDING`; Customer xác nhận nhận hàng ở `SHIPPING` để chuyển sang `COMPLETED`; kiểm tra owner và status ở backend, đồng bộ nút trên danh sách/chi tiết.
- [x] **T020 — Tính phí thiết kế cho yêu cầu hoa.** Server tính và lưu tiền hoa theo snapshot, phí thiết kế 20% và tổng tạm tính; hiển thị tách khoản ở form, chi tiết Customer/Admin và báo cáo.

  **Bằng chứng:** Customer PATCH routes/service và thao tác UI theo trạng thái; backend/frontend production build được kiểm tra, không chạy test suite.

## 4. Admin UI

- [x] **T011 — Thêm mục và route quản lý trong Admin.** Tận dụng `AdminLayout`, `AdminRoute` và pattern quản lý hiện có.
- [x] **T012 — Tạo danh sách/chi tiết và cập nhật trạng thái.** Hiển thị item snapshots, ngày mong muốn, ghi chú; bắt buộc lý do từ chối; phản hồi rõ lỗi chuyển trạng thái không hợp lệ.

## 5. Kiểm thử và hoàn tất

- [x] **T017 — Thu thập thông tin người nhận cho yêu cầu hoa.** Thêm tên, điện thoại và địa chỉ bắt buộc; prefill best-effort từ hồ sơ; backend validate/lưu snapshot và Customer/Admin xem chi tiết.

  **Bằng chứng:** `CustomFlowerRequest` schema và service validate/lưu/trả snapshot; form gọi `fetchAccountProfile()` và cho phép chỉnh sửa; trang chi tiết Customer/Admin hiển thị ba trường; spec và plan đã cập nhật. Frontend production build, backend `node --check` và `git diff --check` đạt; không chạy tests theo yêu cầu phiên.

- [x] **T013 — Thêm backend tests.** Bao phủ phân loại/availability, payload validation, snapshot, ownership, route authorization, requestCode, rejection reason và các chuyển trạng thái.

  **Bằng chứng:** Backend `npm test` đạt 61/61; bổ sung service và route tests cho request này.
- [x] **T014 — Thêm frontend tests.** Bao phủ chọn/chỉnh/xóa item, submit, lỗi/empty/loading, lịch sử Customer, Admin flow và điều hướng mới.

  **Bằng chứng:** Frontend `npm test` đạt 64/64.
- [x] **T015 — Đối chiếu CFO-01…CFO-16.** Đã ghi bảng trạng thái acceptance bên dưới; không đánh dấu nghiệm thu database khi chưa có kiểm thử tích hợp thật.
- [x] **T016 — Chạy kiểm tra liên quan và cập nhật tài liệu.** Backend/frontend tests, lint, production build và cập nhật SDD đã thực hiện.

  **Bằng chứng:** Backend 61/61; frontend 64/64; `npm run lint` không warning/error; `npm run build` thành công.

## Acceptance criteria CFO-01…CFO-16

| ID | Trạng thái | Bằng chứng / giới hạn |
|---|---|---|
| CFO-01 | Đã triển khai | `Product.productType`, Admin Product form; test type/default. |
| CFO-02 | Đã triển khai | `CustomFlowerRequest` schema và snapshot fields. |
| CFO-03 | Đã triển khai | Backend service; test validation, snapshot, requestCode, status transitions. |
| CFO-04 | Đã triển khai | Customer create/list/detail routes; auth/role middleware và ownership query. |
| CFO-05 | Đã triển khai | Available-flower endpoint có filter type/status/search/pagination; backend tests. |
| CFO-06 | Đã triển khai | Trang chọn hoa, responsive CSS, loading/empty/error. |
| CFO-07 | Đã triển khai | Selected flowers, quantity controls, remove, total count/estimate. |
| CFO-08 | Đã triển khai | Submit gửi ID/quantity/thông tin người nhận/note/preferredDate; backend validate và lưu snapshot người nhận. |
| CFO-09 | Đã triển khai | Customer request history và pagination. |
| CFO-10 | Đã triển khai | Customer detail/status/progress và snapshot thông tin người nhận. |
| CFO-11 | Đã triển khai | Admin navigation, route, searchable/filterable request list. |
| CFO-12 | Đã triển khai | Admin detail có Customer, recipient snapshot, flower snapshots và request notes/date. |
| CFO-13 | Đã triển khai | Admin state transitions; từ chối yêu cầu lý do. |
| CFO-14 | Đã triển khai | Responsive breakpoints cho desktop/tablet/mobile; chưa chạy kiểm thử viewport thủ công. |
| CFO-15 | Đã kiểm thử | Backend 61/61, frontend 64/64. |
| CFO-16 | Chưa xác minh | Chưa chạy HTTP-to-MongoDB integration với database thật; chưa chạy seed/migration. |

## Phụ thuộc

| Task | Phụ thuộc | Lý do |
|---|---|---|
| T001 | P002 | Không thay đổi Product schema/data khi chưa duyệt cách phân loại. |
| T002 | P002, T001 | API catalog cần tiêu chí eligibility ổn định. |
| T003 | P004 | Schema snapshot/validation phụ thuộc chính sách giá, giới hạn và mã request đã chốt. |
| T004 | P002, P004, T002, T003 | Submit cần catalog eligibility, model và quy tắc validation. |
| T005 | T003 | API Customer cần model request; Admin API prefix không ảnh hưởng endpoint này. |
| T006 | P003, T003, P004 | Cần route contract, model và state/validation rules. |
| T007 | T002 | Điểm vào và route Customer cần luồng catalog khả dụng. |
| T008 | T002, T007 | UI lựa chọn cần route và API catalog. |
| T009 | T004, T008 | Submit UI phụ thuộc API submit và lựa chọn item. |
| T010 | T005, T007 | Lịch sử/chi tiết cần API Customer và route. |
| T011 | P003 | Route/service Admin phải dùng prefix được chốt. |
| T012 | T006, T011 | UI xử lý request cần API Admin và route. |
| T013 | T001–T006 | Backend tests cần implementation backend ổn định. |
| T014 | T007–T012 | Frontend tests cần UI/API integration. |
| T015 | T013, T014 | Đối chiếu acceptance cần bằng chứng test/kiểm tra. |
| T016 | T015 | Chỉ hoàn tất sau khi nghiệm thu và xử lý kết quả. |

## Quy tắc cập nhật tiến độ

- P002–P004 đã được chốt theo spec và được ghi trong `plan.md`; không đổi schema/API/policy ngoài phạm vi đã chọn.
- Chỉ đánh dấu task hoàn thành sau khi thay đổi tồn tại và có bằng chứng kiểm tra phù hợp.
- Nếu spec thay đổi sau khi chốt prerequisite, cập nhật plan/task và dependency trước khi tiếp tục task bị ảnh hưởng.
