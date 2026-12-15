# Bloomify AI — Kế hoạch triển khai

**Trạng thái:** Kế hoạch Phase 0, chưa được duyệt để bắt đầu code.  
**Nguyên tắc:** Làm tuần tự từng phase; mỗi phase có tiêu chí nghiệm thu riêng. Không đánh dấu hoàn tất khi chưa kiểm tra theo tiêu chí. Kế hoạch này không thay thế `spec.md`, `plan.md`, `tasks.md` bắt buộc cho từng feature theo quy trình SDD của repo.

## Phase 0 — Audit và chuẩn bị (hoàn tất)

- Khảo sát frontend, backend, schemas, auth, API, package manifests, tests và tài liệu hiện có.
- Ghi nhận khoảng trống AI và rủi ro tích hợp; đề xuất kiến trúc, lộ trình và câu hỏi cần quyết định.
- Deliverables: `BLOOMIFY_AI_AUDIT.md`, `BLOOMIFY_AI_ARCHITECTURE.md`, tài liệu này, `BLOOMIFY_AI_PROGRESS.md`.
- Chỉ đọc source/tài liệu; không chạy database, migration, seed, test hoặc gọi AI provider.

## Phase 1 — Chatbot UI và AI chat cơ bản

**Mục tiêu:** Khách có thể mở widget và trò chuyện tiếng Việt; hội thoại có ngữ cảnh trong giới hạn được cấu hình.

**Phạm vi dự kiến:** Widget responsive/accessibility; trạng thái rỗng/loading/error/offline; API tạo hội thoại/gửi tin; lưu lịch sử; LLM adapter phía backend; prompt Bloomify; giới hạn context/token/time; rate limit; lỗi provider có fallback. Chưa có tool tìm sản phẩm, tìm web hoặc tạo custom order.

**Điều kiện nghiệm thu:** Widget không làm vỡ storefront; hội thoại chỉ đọc/ghi được bởi chủ sở hữu; API key không xuất hiện frontend/log; input và output được giới hạn; provider lỗi không làm mất transcript hay ảnh hưởng API mua hàng.

**Chặn trước khi code:** Chọn LLM provider/model, ngân sách và giới hạn usage; quyết định chat cho visitor hay bắt đăng nhập, retention/xóa lịch sử, cách liên kết guest với Customer. Sau khi chốt, tạo feature spec/plan/tasks.

## Phase 2 — Tư vấn sản phẩm trong shop

**Mục tiêu:** AI truy vấn và đề xuất đúng sản phẩm thực trong catalog.

**Phạm vi dự kiến:** Tool `searchProducts`/`getProductDetails` gọi service catalog hiện có; lọc ngân sách, danh mục, tên/loại hoa, trạng thái khả dụng; trả card dữ liệu thật; dùng `ProductCard`/`ProductImage` và đường dẫn chi tiết; thêm giỏ qua CartProvider hiện có.

**Điều kiện nghiệm thu:** Không bịa tên, giá, availability hoặc tồn kho; item không khả dụng không được đề xuất như hàng mua được; add-to-cart tuân theo API và quyền hiện tại; kết quả catalog nhất quán với trang shop.

**Chặn trước khi code:** Chốt canonical product availability cho các API cũ/mới và xác định migration đã chạy trên môi trường nào. Không xóa field `stock`/`status` ở phase này.

## Phase 3 — Tìm mẫu hoa bên ngoài

**Mục tiêu:** Khi shop chưa có mẫu phù hợp, khách có thể xem tham khảo bên ngoài có nguồn rõ ràng.

**Phạm vi dự kiến:** Tích hợp Web/Image Search adapter phía backend; truy vấn giới hạn; kiểm tra URL HTTPS/nguồn; card tham khảo riêng biệt; cho chọn/lưu nguồn tham khảo vào hội thoại/yêu cầu. Không tạo Product, giá bán hay khẳng định có hàng từ kết quả ngoài.

**Điều kiện nghiệm thu:** Kết quả có nguồn/đường dẫn; phân biệt trực quan với sản phẩm Bloomify; giới hạn request và xử lý provider lỗi; URL không tạo SSRF hoặc tải nội dung từ địa chỉ nội bộ.

**Chặn trước khi code:** Chọn nhà cung cấp, hạn mức/chi phí, yêu cầu attribution và chính sách sử dụng/lưu ảnh.

## Phase 4 — Custom order

**Mục tiêu:** Khách gửi yêu cầu đặt hoa riêng sau khi kiểm tra và xác nhận nội dung.

**Phạm vi dự kiến:** Hội thoại thu thập occasion/recipient/flower/color/style/budget/date/address/note; upload ảnh có giới hạn; trang tóm tắt xác nhận; model/API `custom_requests`, mã duy nhất, owner, trạng thái `Pending`; khách xem yêu cầu của mình; thông báo Admin theo kênh được duyệt.

**Điều kiện nghiệm thu:** Không tạo request trước xác nhận; backend validate mọi trường và ownership; ảnh được kiểm soát type/size/storage; khách không đọc yêu cầu khác; trạng thái ban đầu và mã request được tạo phía server.

**Chặn trước khi code:** Chốt guest hay Customer-only cho request, dữ liệu cá nhân/retention, upload storage, delivery-date/address rules, và kênh thông báo.

## Phase 5 — Admin management

**Mục tiêu:** Admin xử lý hội thoại, custom requests, nguồn cung và dashboard.

**Phạm vi dự kiến:** Bổ sung trong AdminLayout; dashboard counts; danh sách/chi tiết hội thoại và request; lọc/trạng thái; ghi chú nội bộ; nguồn cung và chi phí; audit lịch sử thay đổi. Dùng API Bearer/Admin hiện có.

**Điều kiện nghiệm thu:** Mọi route kiểm tra Admin ở backend; màn hình có loading/error/empty, keyboard/focus và responsive; thông tin nội bộ/cost không rò rỉ qua Customer DTO; metrics được tính từ database.

**Chặn trước khi code:** Chốt quyền truy cập transcript, trường supplier, ai được xem giá vốn, cần lưu audit log nào và metric dashboard.

## Phase 6 — Báo giá và tích hợp đơn hàng

**Mục tiêu:** Admin lập báo giá; khách xác nhận/từ chối; báo giá được chấp nhận tạo đúng một Order.

**Phạm vi dự kiến:** `quotations` có giá/điều khoản khách thấy, breakdown nội bộ, version, expiry/status; API Customer accept/reject; transaction/conditional update/idempotency tạo Order snapshot và liên kết request/quote; dùng state machine đơn hiện có.

**Điều kiện nghiệm thu:** LLM không đặt giá/xác nhận; giá vốn/note nội bộ không trả cho Customer; báo giá hết hạn không thể nhận; thao tác lặp không tạo nhiều Order; Order giữ snapshot; trạng thái và quyền chuyển tiếp được kiểm tra ở backend.

**Chặn trước khi code:** Chốt tiền tệ, thuế/phí, cách tính tổng/expiry, điều kiện chuyển custom item thành `Order`, và thanh toán. Yêu cầu gốc nói không tự thanh toán, trong khi yêu cầu checkout hiện có không xác nhận phương thức thanh toán.

## Phase 7 — Kiểm thử, tối ưu và phát hành

**Mục tiêu:** Xác minh xuyên suốt, an toàn, hiệu năng và khả năng vận hành trước khi phát hành.

**Phạm vi dự kiến:** Unit/API/integration/E2E theo các phase; tool calling và prompt-injection cases; ownership/RBAC; rate limit; provider timeout/fallback; transaction/idempotency; upload/URL security; accessibility/mobile; telemetry/chi phí; migration/backup/runbook.

**Điều kiện nghiệm thu:** Các tiêu chí Phase 1–6 đạt; không ảnh hưởng catalog/cart/checkout/auth cũ; migrations có kế hoạch rollback và môi trường rõ; không còn secret mẫu trong build/client; phát hành chỉ sau khi cấu hình provider/database được duyệt.

## Phụ thuộc và cổng quyết định

```text
Phase 0 -> Phase 1 -> Phase 2 -> Phase 3
                         |
                         v
                       Phase 4 -> Phase 5 -> Phase 6 -> Phase 7
```

Trước Phase 1 cần quyết định LLM, chi phí, guest/session, retention và quyền truy cập transcript. Trước Phase 3 cần provider tìm kiếm; trước Phase 4 cần upload/notification và chính sách dữ liệu; trước Phase 6 cần nghiệp vụ quote/payment và schema order custom.

## Quy tắc thực hiện

1. Với mỗi phase, tạo/duyệt spec → plan → tasks trước khi sửa code.
2. Chỉ triển khai một lát cắt dọc tại một thời điểm; cập nhật tiến độ và changelog.
3. Không dùng dữ liệu mẫu làm dữ liệu thật; không chạy seed/migration khi chưa xác nhận database.
4. Ghi rõ test/verification đã chạy và chưa chạy; không báo pass khi chưa chạy.
5. Không chuyển phase nếu tiêu chí nghiệm thu của phase hiện tại chưa đạt hoặc còn quyết định chặn.
