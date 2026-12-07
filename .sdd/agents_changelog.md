# Bloomify – Nhật ký cập nhật tài liệu

| Ngày | Thay đổi |
|---|---|
| 2026-12-04 | Dọn tài liệu tính năng và bối cảnh cũ; giữ tài liệu tập trung vào Bloomify. |
| 2026-12-04 | Tạo các spec Bloomify ban đầu cho duyệt sản phẩm, mua hàng/đơn hàng và quản trị. |
| 2026-12-04 | Viết lại bối cảnh chung và ràng buộc dựa trên React, Node.js/Express, MongoDB và Mongoose hiện có. |
| 2026-12-04 | Bổ sung PRD, hiến chương dự án và bảy spec theo lát cắt dọc trong `.sdd/features/`. |
| 2026-12-04 | Chuẩn hóa `.agents/AGENTS.md` với thứ tự đọc tài liệu, quy trình SDD, cấu trúc/lệnh hiện có, an toàn và tiêu chí hoàn thành. |
| 2026-12-04 | Việt hóa tài liệu Markdown trong `.sdd/`; giữ nguyên mã FR, tên feature, role và định danh kỹ thuật. |

| 2026-12-04 | Gỡ `00-foundation` khỏi danh sách feature; giữ phần thiết lập/model/seed là nền tảng dùng chung. |
| 2026-12-06 | Cập nhật FR-08: trang chi tiết hiển thị trạng thái hoa `Available`/`Unavailable` thay cho thông tin tồn kho. |

| 2026-12-06 | Quy định Admin bật/tắt trạng thái khả dụng; catalog khách chỉ hiển thị hoa Available, giỏ hàng và checkout xác thực trạng thái thay vì tồn kho cố định. |
| 2026-12-06 | Bổ sung quy ước code cho Frontend/Backend/API và cập nhật hướng dẫn agent về kiểm tra cấu trúc, tái sử dụng, phạm vi refactor và xử lý xung đột. |
| 2026-12-06 | Chuẩn hóa FR-10, FR-15, FR-17, FR-18 và các spec giỏ hàng, danh mục, checkout, Admin theo nghiệp vụ đã chốt; giữ các lựa chọn còn mở để nhóm xác nhận. |

| 2026-12-06 | Reorganized specifications into 12 `feat-*` features across four domains; refreshed the index and SDD references. |
| 2026-12-07 | Triển khai nền tảng category Admin: status ACTIVE/INACTIVE, migration backfill, API list/detail/create/update/status, public active categories và RBAC Bearer JWT; cập nhật seed và API response helpers. |
| 2026-12-07 | Triển khai Admin product/customer/order/dashboard API: product availability và catalog filtering, Customer ACTIVE/INACTIVE với chặn API, order transitions/cancellation metadata, dashboard counts; thêm safe projections và các migration scripts. |
| 2026-12-07 | Thêm Axios API client dùng Bearer token từ sessionStorage và service module cho category, product, customer, order, dashboard; cập nhật contracts và tasks hoàn thành. |
| 2026-12-07 | Thêm auth service/session context và route guard cho khu Admin; Customer status policy được chốt ACTIVE/INACTIVE và ghi vào spec, middleware/API. |
| 2026-12-07 | Cập nhật FR-16 trong requirements: Customer INACTIVE bị chặn login và API ngay, vẫn giữ lịch sử và tài khoản. |
| 2026-12-07 | Chốt FR-15 catalog policy A và JWT Bearer/sessionStorage với thời hạn 8 giờ; đồng bộ spec, requirements, auth contract và migration/runtime configuration. |
