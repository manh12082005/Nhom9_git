# Kế hoạch hoàn thiện khu vực Admin Bloomify

**Phạm vi:** Rà soát và hoàn thiện luồng vận hành Admin dựa trên các chức năng Customer hiện có.  
**Trạng thái:** Đã triển khai các hạng mục chặn vận hành và dashboard; còn các hạng mục nghiệm thu UI cần xác minh tiếp.  
**Nguồn yêu cầu:** `.sdd/requirements.md`, các spec trong `.sdd/features/admin/`, `.sdd/features/customer/` và mã nguồn as-built.

## 1. Mục tiêu

Đảm bảo nhân viên có thể xử lý xuyên suốt các việc phát sinh từ trải nghiệm Customer: sản phẩm và danh mục, đơn checkout, yêu cầu đặt hoa theo yêu cầu, và tài khoản khách. Khu vực Admin cần tải được dữ liệu, hiển thị tiếng Việt đúng, bảo vệ API theo vai trò, và cung cấp trạng thái rõ khi đang tải, không có dữ liệu hoặc gặp lỗi.

Admin không cần sao chép các thao tác cá nhân của Customer như sửa hồ sơ, đổi mật khẩu hay quản lý giỏ hàng. Admin cần đủ thông tin và thao tác vận hành để xử lý đơn/yêu cầu liên quan, trong giới hạn chính sách đã thống nhất.

## 2. Đánh giá hiện trạng

| Luồng Customer | Công cụ Admin hiện có | Kết quả rà soát |
|---|---|---|
| Duyệt danh mục và sản phẩm | Quản lý danh mục, sản phẩm và trạng thái khả dụng | Đã có UI/API CRUD và trạng thái; cần kiểm tra tích hợp, validation, các trạng thái loading/error/empty và responsive theo task chưa nghiệm thu. |
| Tạo đơn checkout, xem lịch sử/chi tiết, hủy đơn PENDING | Danh sách/lọc đơn, xem chi tiết, chuyển trạng thái và hủy theo điều kiện | Đã có luồng chính. **FR-17 ACCEPTED / EXISTING BEHAVIOR:** Admin không hủy đơn `SHIPPING`; mở rộng quyền này DEFERRED và quy trình vận chuyển được giữ nguyên. |
| Tạo yêu cầu đặt hoa, xem danh sách/chi tiết/trạng thái | Danh sách, tìm kiếm/lọc, chi tiết, xác nhận/từ chối/chuẩn bị/hoàn thành | Lỗi `status=` rỗng đã sửa ở service/controller; status sai khác rỗng vẫn bị từ chối. Dashboard đã có shortcut và số `PENDING`; lỗi metric này không làm hỏng các metric vận hành khác. |
| Xem/cập nhật hồ sơ cá nhân, đổi mật khẩu | Tra cứu thông tin cơ bản và khóa/mở tài khoản Customer | Phạm vi Admin khác Customer có chủ đích; Admin không sửa mật khẩu/hồ sơ cá nhân. **ACCEPTED / EXISTING BEHAVIOR:** allowlist hiện tại `_id`, `fullName`, `email`, `phone`, `createdAt`, `status`; không trả credentials/tokens. |
| Chat AI trên storefront | Không có công cụ quản trị AI | Ngoài phạm vi hoàn thiện Admin hiện tại; chỉ thêm sau khi có yêu cầu nghiệp vụ riêng. |

Các trang Admin đã đăng ký gồm dashboard, danh mục, sản phẩm, khách hàng, đơn hàng và yêu cầu đặt hoa. API Admin tương ứng đã tồn tại. Vì vậy kế hoạch ưu tiên sửa lỗi vận hành, hoàn thành nghiệm thu của các lát cắt hiện có và cập nhật hợp đồng, không viết lại toàn bộ khu vực Admin.

## 3. Phạm vi

### Trong phạm vi

- Sửa truy vấn bộ lọc trạng thái mặc định của danh sách yêu cầu đặt hoa.
- Rà soát và sửa hiển thị tiếng Việt trong giao diện Admin và các thông báo lỗi liên quan; lưu mã nguồn bằng UTF-8 nhất quán.
- Bổ sung lối tắt và chỉ báo số yêu cầu cần xử lý trên dashboard để đơn Customer đặt hoa không bị bỏ sót.
- Đối chiếu từng trang Admin với spec/API: quyền truy cập, tìm kiếm/lọc, phân trang, chi tiết, chuyển trạng thái, lỗi, dữ liệu rỗng và retry.
- Rà soát tương thích giữa trạng thái đơn do Admin cập nhật và trạng thái Customer nhìn thấy/hành động được.
- Hoàn tất các task nghiệm thu còn mở, cập nhật spec/tasks/handoff/shared context theo đúng trạng thái thực tế.

### Ngoài phạm vi cho đến khi được chốt riêng

- Thanh toán, hoàn tiền, COD, tính phí giao hàng/khuyến mại và báo cáo doanh thu theo kỳ.
- Admin chỉnh sửa hồ sơ, địa chỉ hoặc mật khẩu Customer.
- Chat trực tiếp với Customer, thông báo email/SMS, phân quyền Admin nhiều cấp, audit log tổng quát.
- Thay đổi mô hình tồn kho hoặc chạy seed/migration trên database.
- Hủy đơn `SHIPPING` trước khi có quyết định chính thức về FR-17.

## 4. Kế hoạch triển khai theo giai đoạn

### Giai đoạn 0 — Hợp đồng nghiệp vụ đã chốt — HOÀN TẤT

1. **ACCEPTED:** Customer chỉ xem dữ liệu thuộc quyền sở hữu của mình; Admin APIs kiểm tra role `ADMIN` tại backend; frontend không phải lớp authorization.
2. **FR-17 ACCEPTED / EXISTING BEHAVIOR; expansion DEFERRED:** Admin không hủy `SHIPPING`; giữ nguyên status và quy trình vận chuyển.
3. **FR-18 ACCEPTED:** doanh thu lũy kế gồm Order `COMPLETED` `totalAmount` snapshot và CustomFlowerRequest `COMPLETED` item totals `unitPrice × quantity` snapshot (tạm tính); không cộng trạng thái chưa hoàn tất, không đọc catalog để tính lại.
4. **ACCEPTED / EXISTING BEHAVIOR:** Admin Customer dùng allowlist `_id`, `fullName`, `email`, `phone`, `createdAt`, `status`; không trả password, passwordHash, accessToken, refreshToken, resetToken hoặc dữ liệu xác thực khác.
5. **ACCEPTED / EXISTING BEHAVIOR:** Order snapshot name/price/quantity giữ như lúc checkout; catalog không được ghi đè order cũ.

**Đầu ra:** các quyết định trên được ghi nhận trong `.sdd/requirements.md` và spec liên quan; có thể triển khai các giai đoạn sau theo phạm vi đã chốt.

### Giai đoạn 1 — Gỡ lỗi chặn vận hành — HOÀN TẤT

1. Sửa `frontend/src/pages/admin/CustomRequestManagementPage.jsx` và `frontend/src/services/customFlowerRequestService.js` để chỉ gửi `status` khi có trạng thái cụ thể.
2. Sửa `backend/controllers/customFlowerRequestController.js` để coi query `status` vắng mặt hoặc rỗng là “tất cả”; vẫn trả 400 cho giá trị không thuộc enum.
3. Quét chuỗi giao diện trong `frontend/src/pages/admin/`, `frontend/src/components/admin/` và thông báo lỗi mà các API Admin trả về. Sửa chuỗi bị mojibake, giữ nguyên ý nghĩa và quy tắc trạng thái.
4. Kiểm tra encoding của các tệp được sửa là UTF-8; không chuyển mã hàng loạt các file ngoài phạm vi Admin.

**Đầu ra:** danh sách yêu cầu tải được ở trạng thái mặc định; bộ lọc cụ thể vẫn kiểm tra enum; giao diện Admin hiển thị tiếng Việt đúng.

### Giai đoạn 2 — Hoàn chỉnh hàng đợi xử lý yêu cầu Customer — HOÀN TẤT

1. Bổ sung shortcut từ `frontend/src/pages/admin/AdminDashboardPage.jsx` đến `/admin/custom-flower-requests`.
2. Nếu API dashboard có thể mở rộng an toàn, trả thêm số lượng yêu cầu `PENDING`; nếu không, dùng một endpoint tổng hợp có giới hạn phù hợp hoặc chỉ thêm shortcut trong lát cắt đầu. Không tải toàn bộ danh sách để đếm ở frontend.
3. Hiển thị số cần xử lý và trạng thái tải/lỗi của số liệu mà không làm dashboard mất các chỉ số hiện tại khi endpoint mới lỗi.
4. Giữ trang chi tiết hiện có: Customer, thành phần hoa, giá snapshot tạm tính, ngày mong muốn, ghi chú/ảnh tham khảo, lý do từ chối và các transition hợp lệ.
5. Không thêm chức năng sửa nội dung yêu cầu, nhắn tin hay báo giá nếu chưa cập nhật spec Customer/Admin.

**Đầu ra:** từ dashboard, Admin nhận biết và mở được yêu cầu đang chờ; trạng thái sau thao tác tiếp tục phản ánh ở trang theo dõi của Customer.

### Giai đoạn 3 — Rà soát đối chiếu các màn hình Admin còn lại

Thực hiện lần lượt theo phụ thuộc:

1. **Danh mục:** tạo/sửa/ẩn, giữ liên kết sản phẩm, không xóa vật lý, xác nhận thao tác ẩn và bảo đảm policy danh mục inactive khớp catalog.
2. **Sản phẩm:** tạo/sửa, lọc và chuyển Available/Unavailable, kiểm tra category hợp lệ, không diễn giải status như tồn kho, và không làm thay đổi snapshot đơn cũ.
3. **Khách hàng:** tìm kiếm/phân trang/chi tiết, khóa/mở, thông báo hệ quả; xác minh inactive bị từ chối ở login và request xác thực tiếp theo; response không lộ dữ liệu xác thực.
4. **Đơn hàng:** tìm kiếm/lọc/phân trang, xem snapshot người nhận/items/giá, chuyển trạng thái một chiều, hủy theo quyền và yêu cầu lý do, hiển thị metadata hủy. Tích hợp đúng quyết định FR-17 sau khi được chốt.
5. **Dashboard:** kiểm tra số liệu theo trạng thái, shortcut tới mọi công cụ Admin, doanh thu gồm hai mục hoàn tất, zero state và lỗi từng metric.
6. **Yêu cầu đặt hoa:** tìm theo mã/tên/email, lọc đủ trạng thái, phân trang, chi tiết và chuyển `PENDING → CONFIRMED/REJECTED → PREPARING → SHIPPING → COMPLETED`; `COMPLETED` xác nhận đã giao và đồng bộ với logic đơn hàng.

**Đầu ra:** cập nhật checkbox trong từng `tasks.md` chỉ sau khi xác minh trực tiếp theo tiêu chí nghiệm thu trong spec; loại bỏ hoặc cập nhật thông tin lỗi thời trong `IMPLEMENTATION_HANDOFF.md`.

### Giai đoạn 4 — Kiểm tra bảo mật, độ tin cậy và trải nghiệm

- Xác minh tất cả API Admin đều chặn Visitor/Customer ở backend; kiểm tra không dựa riêng vào ẩn route/nút ở frontend.
- Kiểm tra xử lý ID sai/không tồn tại, status sai, transition không hợp lệ, request stale, API lỗi, tải lại và phân trang.
- Kiểm tra thao tác quan trọng có xác nhận phù hợp; dialog/drawer dùng được bàn phím, focus rõ, nhãn/form dễ hiểu.
- Rà soát desktop/tablet/mobile, bảng không tràn toàn trang, ảnh tham khảo và dữ liệu dài.
- Kiểm tra dashboard không báo lỗi toàn trang nếu một chỉ số phụ thất bại.
- Chỉ chạy migrations với đúng môi trường đã xác nhận và backup; không chạy seed trên dữ liệu thật.

### Giai đoạn 5 — Nghiệm thu tích hợp và cập nhật tài liệu

1. Chạy kiểm tra backend/frontend đã có trong repo theo từng lát cắt; bổ sung kiểm thử hồi quy cho lỗi bộ lọc rỗng và luồng Admin → Customer status.
2. Chạy build/lint hiện có, sau đó nghiệm thu thủ công với role Admin và Customer trên một môi trường database được chỉ định.
3. Dùng kịch bản đầu-cuối: Customer tạo yêu cầu hoa → Admin tìm thấy trên dashboard/danh sách → Admin xác nhận hoặc từ chối → Customer thấy status/lý do tương ứng.
4. Dùng kịch bản đơn hàng: Customer checkout → Admin xem đúng snapshot → Admin cập nhật/hủy theo policy → Customer thấy trạng thái đúng.
5. Cập nhật `.sdd/features/admin/*/tasks.md`, `.sdd/agents_changelog.md`, `.sdd/shared_context.md` và handoff. Nêu rõ FR-17 đang deferred; công thức lũy kế FR-18 đã được chốt.

## 5. Tiêu chí nghiệm thu tổng thể

- Trang yêu cầu hoa tải được khi chọn “Tất cả trạng thái”; `status=` không tạo lỗi 400; status lạ vẫn bị từ chối.
- Bộ lọc, tìm kiếm và phân trang cho yêu cầu hoa/đơn hàng trả đúng tập dữ liệu và reset về trang đầu khi đổi filter.
- Admin nhìn thấy shortcut tới xử lý yêu cầu hoa và số `PENDING` nếu API metric được thêm; lỗi metric phụ không làm mất dashboard còn lại.
- Tiếng Việt trong khu vực Admin không còn chuỗi mojibake trên các trang đã rà soát.
- Các transition Admin khớp spec; Customer thấy status mới nhất; lý do từ chối/hủy hiển thị đúng khi có.
- API Admin từ chối Customer/Visitor; API Customer không cho xem yêu cầu/đơn của người khác; DTO không trả dữ liệu bí mật.
- Danh mục/sản phẩm/customer/order/request có trạng thái loading, empty, error/retry phù hợp; thao tác chính dùng được ở kích thước màn hình mục tiêu và bàn phím.
- FR-17 và FR-18 có quyết định được ghi rõ; doanh thu chỉ cộng đơn `COMPLETED`, không tự suy diễn phí/hoàn tiền.
- Các spec/task/changelog phản ánh bằng chứng thực tế; không đánh dấu nghiệm thu chỉ dựa trên việc route hoặc component tồn tại.

## 6. Rủi ro và phụ thuộc

| Rủi ro/phụ thuộc | Cách xử lý |
|---|---|
| FR-17 mở rộng hủy đơn SHIPPING được deferred | Giữ hành vi hiện tại; không thêm nút/API hoặc đổi quy trình vận chuyển. |
| Quy tắc doanh thu | Cộng snapshot Order `COMPLETED` và giá trị tạm tính CustomFlowerRequest `COMPLETED`; không tính phí/hoàn tiền chưa có dữ liệu. |
| Dữ liệu status cũ chưa được backfill ở môi trường mục tiêu | Kiểm tra migration đã có và trạng thái database; chỉ chạy với môi trường được chỉ định. |
| Test transaction cần MongoDB replica set | Nêu rõ môi trường tích hợp; không coi unit test thay cho kiểm tra persistence thực tế. |
| Tài liệu bàn giao có thể cũ so với code | Đối chiếu source hiện tại trước khi sửa tài liệu; `AdminRoute` hiện đã nhận `children`, nên không lặp lại ghi chú lỗi cũ nếu không tái hiện được. |

## 7. Tệp chính dự kiến

- Frontend: `frontend/src/pages/admin/`, `frontend/src/components/admin/`, `frontend/src/services/customFlowerRequestService.js`, `frontend/src/services/dashboardService.js`.
- Backend: `backend/controllers/customFlowerRequestController.js`, `backend/services/customFlowerRequestService.js`, `backend/controllers/adminDashboardController.js`, routes Admin tương ứng.
- Đặc tả: `.sdd/requirements.md`, `.sdd/features/admin/feat-admin-order-management/`, `.sdd/features/admin/feat-admin-dashboard/`, `.sdd/features/customer/feat-customer-CustomFlowerOrder/`.
- Bàn giao: `.sdd/features/admin/IMPLEMENTATION_HANDOFF.md`, `.sdd/shared_context.md`, `.sdd/agents_changelog.md`.

## 8. Trình tự ưu tiên đề xuất

1. **P0:** bộ lọc “Tất cả trạng thái” yêu cầu hoa; sửa chuỗi tiếng Việt hỏng trên các màn hình Admin được chạm tới.
2. **P1:** dashboard dẫn tới hàng đợi yêu cầu hoa; hoàn tất đối chiếu/trạng thái loading-error-empty trên tất cả màn hình Admin.
3. **P1:** kiểm tra luồng đơn hàng và yêu cầu hoa đầu-cuối, RBAC và dữ liệu trả về.
4. **P2:** hoàn tất responsive/keyboard/accessibility và đồng bộ các task/spec/handoff còn thiếu.
5. **Deferred:** FR-17 mở rộng hủy SHIPPING; doanh thu theo kỳ, phí/hoàn tiền vẫn ngoài phạm vi.

## 9. Cách sử dụng tài liệu

Đây là kế hoạch tổng hợp cho nhiều feature Admin hiện đã có spec riêng, không thay thế các `spec.md`, `plan.md` hoặc `tasks.md` theo từng lát cắt. Khi bắt đầu triển khai một giai đoạn, cập nhật spec/task của feature sở hữu trước hoặc cùng lúc với thay đổi hành vi; chia task theo lát cắt dọc và nghiệm thu từng lát cắt.

## 10. Kết quả thực hiện ngày 2026-12-15

- Đã sửa bộ lọc mặc định yêu cầu hoa: query `status` rỗng được hiểu là không lọc ở frontend và backend; giá trị không thuộc enum vẫn trả lỗi 400.
- Dashboard trả thêm số yêu cầu `PENDING`, shortcut mở hàng đợi; metric phụ lỗi trả `null` và giữ các thống kê Product/Order/Customer.
- Đã thêm regression tests cho hai hành vi trên; build và lint frontend đạt.
- Đã rà soát mã nguồn Admin liên quan về UTF-8/chuỗi mojibake; không phát hiện chuỗi lỗi cần sửa. Các route Admin chính và custom request đều gắn authentication + role Admin ở backend. Quyết định privacy, order snapshot và FR-17 được giữ nguyên; FR-18 cập nhật theo quyết định mới: chỉ cộng đơn đã giao.
- Product T018/T020 đã xác minh với source hiện có: Admin đồng bộ `availability` và `status`; Cart add-item và transactional checkout đều từ chối hoa không Available.
- Các task rà soát tương tác bàn phím, focus, responsive và nghiệm thu thủ công từng màn hình vẫn để mở nếu chưa có bằng chứng đầy đủ.
- Toàn bộ test suite chưa đạt do lỗi đang nằm ngoài phần Admin vừa triển khai; xem `IMPLEMENTATION_HANDOFF.md` để biết kết quả cụ thể. Không chạy database migration/seed và chưa nghiệm thu với database thật.
