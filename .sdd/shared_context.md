# Bloomify – Bối cảnh dự án

Bloomify là website bán hoa trực tuyến. Repository gồm Frontend React và Backend Node.js/Express kết nối MongoDB qua Mongoose.

## Thông tin hiện có trong repository

- Frontend: React 19, Vite, React Router DOM, Axios và Bootstrap.
- Backend: Node.js, Express 5, CommonJS, Mongoose, dotenv, cors, bcryptjs và jsonwebtoken.
- Database: MongoDB. Các Mongoose model hiện có: `User`, `Category`, `Product`, `Cart`, `Order`.
- Role trong `User`: `CUSTOMER`, `ADMIN`. Password được băm bằng bcryptjs trong model.
- Trường của Product: name, description, price, image, stock, category.
- Cart gắn với một user và chứa các item gồm product/quantity.
- Order lưu user, snapshot từng item (name, price, quantity), total amount, shipping address và status (`PENDING`, `CONFIRMED`, `SHIPPING`, `COMPLETED`, `CANCELLED`).
- Backend hiện có `config`, `models`, `seed.js`, `server.js`; không giả định đã có controllers/routes/services nếu chưa xuất hiện trong cây thư mục.
- `frontend/src/App.jsx` hiện vẫn là màn hình khởi tạo của Vite. Không mô tả toàn bộ giao diện bán hàng như chức năng đã hoàn thành.

## Các lát cắt nghiệp vụ

Dự án được tổ chức thành tám lát cắt tại `.sdd/features/`: foundation, authentication, public catalog, admin category, admin product, cart, order và admin order/user. Mỗi lát cắt bao gồm các phần Backend/API, database, Frontend, tích hợp và nghiệm thu cần thiết. Xem `.sdd/features/README.md` để biết thứ tự phụ thuộc.

Các lát cắt liên kết với nhau: sản phẩm và tồn kho do Admin quản lý được hiển thị trong catalog; sản phẩm khách chọn được đưa vào giỏ và lưu thành snapshot khi checkout; Admin xử lý đơn; khách xem trạng thái mới nhất.

## Nguyên tắc làm việc

- Coi mã nguồn và package manifest là nguồn đúng về hành vi đã triển khai.
- Phân biệt rõ chức năng hiện có với yêu cầu dự kiến trong spec.
- Không tự thêm nhà cung cấp thanh toán, phí giao hàng, khuyến mãi, kênh thông báo hoặc chính sách xác thực chưa được nhóm xác nhận.
- Giữ hợp đồng API và dữ liệu nhất quán giữa các lát cắt.

