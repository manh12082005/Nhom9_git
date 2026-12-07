# Bàn giao phần còn lại: 5 tính năng Admin

Ngày ghi nhận: 2026-12-07  
Trạng thái: backend và bản dựng UI đã được tạo; chưa hoàn tất rà soát, kiểm tra tích hợp và cập nhật checkbox task.

## Thứ tự tiếp tục

1. Sửa lỗi router và khung Admin để các trang có thể mở được.
2. Rà soát giao diện, service và API contract của từng trang.
3. Chạy kiểm tra phù hợp với cấu hình dự án; xử lý lỗi phát hiện được.
4. Cập nhật `tasks.md`, changelog và shared context theo kết quả thực tế.
5. Chuẩn bị cấu hình triển khai; chỉ chạy migration/seed khi đã chọn đúng môi trường cơ sở dữ liệu.

## Việc cần làm trước tiên

- [ ] Sửa tích hợp `AdminRoute`: hiện `App.jsx` truyền `<AdminLayout />` qua `children`, nhưng `AdminRoute.jsx` chỉ render `<Outlet />`. Chọn một cách nhất quán: hỗ trợ `children` hoặc chuyển layout thành route con của route bảo vệ.
- [ ] Kiểm tra lỗi mã hóa tiếng Việt trong `AdminLayout.jsx` và `AdminPrimitives.jsx` (một số nhãn hiện có dạng `Tá»•ng quan`). Viết lại bằng UTF-8 nếu file thực sự đã bị hỏng.
- [ ] Xóa import font Google trong `frontend/src/index.css` nếu còn; dùng Georgia cho tiêu đề/wordmark và Arial/system sans theo `DESIGN.md`, tránh phụ thuộc font bên ngoài.
- [ ] Kiểm tra `AdminLoginPage`: khi login thành công với user không phải Admin, hiện `AuthContext` đã lưu session trước khi trang báo lỗi. Xóa session hoặc chuyển kiểm tra role vào auth flow để user không Admin không còn phiên đăng nhập trong SPA Admin.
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

- **Product T018 / cart-checkout availability**: backend hiện có model Cart/Order nhưng chưa có cart/checkout controller/API Customer để kiểm tra `availability` tại thời điểm thêm giỏ hoặc checkout. Chưa thể tích hợp hoặc nghiệm thu task này trong phạm vi code hiện có. Khi tiếp tục, cần làm rõ và triển khai feature customer cart/checkout trước, sau đó kiểm tra sản phẩm `UNAVAILABLE` không thể mua.
- **Migration cơ sở dữ liệu**: đã tạo script migration/backfill cho Category, Product và Customer, nhưng chưa chạy trên database nào. Cần dùng môi trường đã xác định và backup/quy trình dự án trước khi chạy.
- **Seed**: không chạy `seed.js` trong lúc bàn giao vì script seed hiện có thao tác xóa/thay dữ liệu collection.
- **JWT secret**: cấu hình môi trường cần có `JWT_SECRET` bảo mật; access token hết hạn sau 8 giờ, được giữ trong `sessionStorage`, không có refresh token.

## Các quyết định đã chốt

- Customer có trạng thái `ACTIVE`/`INACTIVE`; tài khoản `INACTIVE` bị chặn đăng nhập và API ngay theo trạng thái hiện tại trong database.
- JWT Bearer lưu trong `sessionStorage`, hạn 8 giờ; hết hạn thì đăng nhập lại.
- Danh mục `INACTIVE` không xuất hiện trong bộ lọc danh mục; sản phẩm `AVAILABLE` thuộc danh mục đó vẫn còn trong catalog chung/tìm kiếm.
- Không hiển thị hoặc suy diễn số lượng tồn kho trong UI sản phẩm Admin.
- Chưa đưa doanh thu lên dashboard do chưa chốt cách tính và khoảng thời gian.
- Admin chưa được hủy đơn `SHIPPING`; đơn `CONFIRMED` cần lý do hủy.

## Kiểm tra đã thực hiện / chưa thực hiện

- Đã chạy `node --check` cho các file JavaScript backend đã tạo/chỉnh sửa và parse `backend/package.json`; bước kiểm tra cú pháp đó đã qua.
- Chưa chạy test suite, chưa chạy frontend build/lint, chưa kết nối database, chưa chạy migration hoặc seed.
- Tiếp tục tuân thủ hướng dẫn repo: không tự chạy test nếu chưa được yêu cầu; nếu người dùng yêu cầu kiểm tra, ghi rõ lệnh và kết quả thực tế.

## Các vị trí chính

- Mã backend: `backend/controllers/`, `backend/routes/api/v1/`, `backend/middleware/`, `backend/scripts/`.
- Mã Admin frontend: `frontend/src/pages/admin/`, `frontend/src/components/admin/`, `frontend/src/services/`, `frontend/src/context/AuthContext.jsx`.
- Tài liệu quyết định chung: `.sdd/shared_context.md`, `.sdd/requirements.md`, `PRODUCT.md`.
- Hướng dẫn repository và giao diện: `.agents/AGENTS.md`, `DESIGN.md`.
