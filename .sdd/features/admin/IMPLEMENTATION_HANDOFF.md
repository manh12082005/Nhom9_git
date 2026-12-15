# Bàn giao phần còn lại: 5 tính năng Admin

Ngày cập nhật: 2026-12-15
Trạng thái: đã sửa bộ lọc yêu cầu hoa mặc định, thêm hàng đợi yêu cầu hoa trên Dashboard, cập nhật hợp đồng nghiệp vụ và chạy build/lint/test; còn nghiệm thu UI/DB thật và một số task responsive/accessibility.

## Kết quả phiên triển khai 2026-12-15

- `status=` rỗng ở API danh sách yêu cầu hoa được hiểu là không lọc; status lạ vẫn bị từ chối. Có backend controller và frontend service regression tests.
- Dashboard có số yêu cầu hoa `PENDING`, shortcut tới hàng đợi và doanh thu gộp hai mục: Order `COMPLETED` cùng CustomFlowerRequest `COMPLETED` (giá trị hoa là tạm tính snapshot). Nếu một nguồn lỗi, total hiện `—` và các phần đã tải được vẫn hiện.
- `AdminRoute` hiện nhận `children` hoặc `Outlet`; `AdminAuthProvider` chỉ giữ phiên khi response có role `ADMIN`; các API Admin dùng middleware authentication + role Admin ở backend.
- Rà soát UTF-8 không thấy chuỗi mojibake trong UI Admin/controller liên quan; không cần chuyển mã nguồn hàng loạt.
- FR-17: Admin không hủy `SHIPPING`; FR-18: doanh thu cộng lũy kế Order và CustomFlowerRequest đã hoàn tất theo snapshot; Customer safe field allowlist và order snapshots được giữ nguyên.
- Product T018/T020 đã được đối chiếu: Admin đổi `availability` đồng bộ `status`; `cartService.addItem` và `orderService.createOrder` từ chối sản phẩm không Available. Không chạy migration hoặc seed.

### Kiểm tra tự động

- Frontend `npm.cmd run build`: đạt.
- Frontend `npm.cmd run lint`: đạt.
- Frontend full suite: 71/73 đạt; hai lỗi không thuộc Admin: `HomePage.test.jsx` kỳ vọng limit 8 nhưng code gọi limit 12 và thêm `productType`; `CustomFlowerPages.test.jsx` không kỳ vọng trường `referenceImages: []`. Dashboard regression riêng: 2/2 đạt.
- Backend full suite: 73/78 đạt; 5 lỗi ở `aiChat.test.js` (rate-limit kỳ vọng `60`, nhận `10`), `customFlowerRequestService.test.js` (snapshot assertion), và 3 assertion trong `productService.test.js` (projection/query contract). Dashboard regression riêng: 4/4 đạt.
- Chưa thực hiện nghiệm thu thủ công trên DB thật; không chạy migration/seed.

## Thứ tự tiếp tục

1. Sửa lỗi router và khung Admin để các trang có thể mở được.
2. Rà soát giao diện, service và API contract của từng trang.
3. Chạy kiểm tra phù hợp với cấu hình dự án; xử lý lỗi phát hiện được.
4. Cập nhật `tasks.md`, changelog và shared context theo kết quả thực tế.
5. Chuẩn bị cấu hình triển khai; chỉ chạy migration/seed khi đã chọn đúng môi trường cơ sở dữ liệu.

## Việc cần làm trước tiên

- [x] Sửa tích hợp `AdminRoute`: component hỗ trợ `children` và fallback `Outlet`.
- [x] Kiểm tra chuỗi tiếng Việt/UTF-8 trong UI Admin; không thấy mojibake ở source hiện tại, không cần rewrite.
- [x] Kiểm tra import font Google trong `frontend/src/index.css`: không còn `@import`/liên kết Google Fonts; các style Admin dùng Georgia và font sans hệ thống.
- [x] Kiểm tra phiên login Admin: `AdminAuthProvider` chỉ giữ session khi user role là `ADMIN`; response còn lại gọi `clearSession()`.
- [ ] Rà soát URL API và response envelope với các service/frontend; đặc biệt hình dạng `error`, `data`, `meta` và pagination.
- [ ] Rà soát UI trên desktop/mobile, keyboard/focus, loading/error/empty, xác nhận khóa tài khoản/hủy đơn, và thao tác khi API lỗi.

## Tình trạng UI hiện tại

Các trang đã được tạo trong `frontend/src/pages/admin/`:

- `AdminLoginPage.jsx`
- `AdminDashboardPage.jsx`
- `CategoryManagementPage.jsx`
- `ProductManagementPage.jsx`
- `CustomerManagementPage.jsx`
- `OrderManagementPage.jsx`

Các thành phần khung, API services, auth context và CSS cũng đã được tạo. Đây mới là bản cài đặt ban đầu; cần rà soát và sửa theo danh sách trên trước khi đánh dấu task UI hoàn tất. Đã chọn hướng giao diện “Bàn điều hành hai vùng”: thanh điều hướng tối bên trái, nội dung sáng, danh sách đơn rộng bên trái và tóm tắt sản phẩm/khách hàng bên phải; trên màn nhỏ nội dung xếp dọc.

## Task còn cần cập nhật theo từng feature

Checkbox trong năm file `tasks.md` chưa được đồng bộ với mã UI vừa tạo. Sau khi rà soát và sửa xong, cập nhật đúng task tương ứng:

- **Category**: T011–T012, T018.
- **Customer**: T010–T011, T016, T018.
- **Dashboard**: T005, T010–T011, T015–T016, T019.
- **Order**: T012–T013, T017–T018, T020.
- **Product**: T011–T012, T016, T019–T020.

Không đánh dấu task trước khi xác nhận hành vi trong code đáp ứng mô tả. T005 của Dashboard cần đối chiếu shortcut thực tế với các route Admin đã đăng ký.

## Phụ thuộc đang chặn

- **Product availability naming**: catalog/Admin dùng `availability`, Cart/checkout hiện kiểm tra trường tương thích `status`; controller Admin đồng bộ cả hai. Hành vi đã đối chiếu source, cần giữ test hồi quy để tránh hai trường lệch nhau.
- **Migration cơ sở dữ liệu**: đã tạo script migration/backfill cho Category, Product và Customer, nhưng chưa chạy trên database nào. Cần dùng môi trường đã xác định và backup/quy trình dự án trước khi chạy.
- **Seed**: không chạy `seed.js` trong lúc bàn giao vì script seed hiện có thao tác xóa/thay dữ liệu collection.
- **JWT secret**: cấu hình môi trường cần có `JWT_SECRET` bảo mật; access token hết hạn sau 8 giờ, được giữ trong `sessionStorage`, không có refresh token.

## Các quyết định đã chốt

- Customer có trạng thái `ACTIVE`/`INACTIVE`; tài khoản `INACTIVE` bị chặn đăng nhập và API ngay theo trạng thái hiện tại trong database.
- JWT Bearer lưu trong `sessionStorage`, hạn 8 giờ; hết hạn thì đăng nhập lại.
- Danh mục `INACTIVE` không xuất hiện trong bộ lọc danh mục; sản phẩm `AVAILABLE` thuộc danh mục đó vẫn còn trong catalog chung/tìm kiếm.
- Không hiển thị hoặc suy diễn số lượng tồn kho trong UI sản phẩm Admin.
- Doanh thu Dashboard đã được chốt: tổng lũy kế Order `COMPLETED` cộng CustomFlowerRequest `COMPLETED`; item request tính theo `unitPrice × quantity` snapshot và là tạm tính. Không phân kỳ, không tính phí/hoàn tiền.
- Admin chưa được hủy đơn `SHIPPING`; đơn `CONFIRMED` cần lý do hủy.

## Kiểm tra đã thực hiện / chưa thực hiện

- Kết quả test/build/lint của phiên 2026-12-15 được ghi ở đầu tài liệu; test suite chưa hoàn toàn đạt do lỗi ngoài lát cắt Admin.
- Chưa kết nối database, chưa chạy migration hoặc seed; chưa thực hiện nghiệm thu thủ công với role Admin/Customer.

## Các vị trí chính

- Mã backend: `backend/controllers/`, `backend/routes/api/v1/`, `backend/middleware/`, `backend/scripts/`.
- Mã Admin frontend: `frontend/src/pages/admin/`, `frontend/src/components/admin/`, `frontend/src/services/`, `frontend/src/context/AuthContext.jsx`.
- Tài liệu quyết định chung: `.sdd/shared_context.md`, `.sdd/requirements.md`, `PRODUCT.md`.
- Hướng dẫn repository và giao diện: `.agents/AGENTS.md`, `DESIGN.md`.
