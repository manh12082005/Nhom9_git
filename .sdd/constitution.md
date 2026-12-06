# Bloomify – Hiến chương dự án

## 1. Mục đích

Tài liệu này quy định nguyên tắc kỹ thuật và phối hợp áp dụng cho toàn dự án Bloomify. Khi có xung đột, `.sdd/requirements.md` quyết định hành vi sản phẩm; `spec.md` cụ thể hóa hành vi; `plan.md` và `tasks.md` lần lượt quyết định thiết kế và thứ tự thực hiện.

## 2. Công nghệ nền tảng

- Frontend: React, Vite, React Router DOM, Axios và Bootstrap.
- Backend: Node.js và Express, hiện dùng CommonJS.
- Database: MongoDB truy cập qua Mongoose.
- Xác thực dự kiến: JWT; băm mật khẩu bằng bcryptjs.
- Dùng phiên bản và dependency đang có trong `frontend/package.json` và `backend/package.json`; không thêm thư viện nếu công nghệ hiện tại đã đáp ứng được.

## 3. Kiến trúc và ranh giới

- Frontend và Backend là hai ứng dụng riêng. React gọi Backend qua HTTP API; Backend chịu trách nhiệm xác thực, phân quyền, kiểm tra dữ liệu và nghiệp vụ.
- Backend là nguồn quyết định cuối cùng cho giá, trạng thái khả dụng, quyền sở hữu giỏ/đơn và trạng thái đơn; không tin các giá trị nhạy cảm do client gửi. Bloomify không quản lý tồn kho theo số lượng.
- Mỗi feature được phát triển theo lát cắt dọc: API/model cần thiết, giao diện React, kết nối Axios và tiêu chí nghiệm thu cùng thuộc phạm vi feature đó.
- Mỗi feature phải định nghĩa hợp đồng API và thay đổi dữ liệu trong `plan.md` trước khi triển khai; không tự thay đổi hợp đồng dùng chung mà chưa cập nhật spec liên quan.
- Không giả định cấu trúc `controllers/services/routes` đã tồn tại; kiểm tra cây mã nguồn trước khi chọn vị trí đặt code.

## 4. Dữ liệu và quy tắc nghiệp vụ

- Các thực thể chính: User, Category, Product, Cart và Order; quan hệ dùng MongoDB ObjectId reference theo model hiện có.
- Vai trò: `CUSTOMER` và `ADMIN`. Đăng ký công khai chỉ tạo Customer; tài khoản Admin được cấp/quản lý theo chính sách nhóm.
- Không lưu mật khẩu dạng rõ. Không trả password, password hash, JWT secret hoặc token nhạy cảm về client.
- Customer chỉ truy cập giỏ và đơn của mình. Backend phải kiểm tra role cho mọi thao tác Admin.
- Order lưu snapshot tên, giá và số lượng sản phẩm tại thời điểm đặt; cập nhật catalog không được sửa nội dung đơn cũ.
- Kiểm tra dữ liệu ở Backend: giá không âm, số lượng giỏ/đơn là số nguyên dương và theo giới hạn đã xác nhận, ObjectId và tham chiếu phải hợp lệ.
- Quy tắc thanh toán, các trường hợp hủy đơn còn mở và xóa dữ liệu phải được ghi rõ trong feature spec trước khi code.

## 5. Quy ước phát triển

- Giữ đúng kiểu module hiện có: Frontend dùng ES modules, Backend dùng CommonJS.
- Tên React component dùng PascalCase; biến/hàm JavaScript dùng camelCase; API path dùng kebab-case.
- API dùng JSON và HTTP status phù hợp. Thống nhất format response trong từng plan và dùng nhất quán trong slice đó.
- Lỗi trả về cho người dùng phải có hướng xử lý; không để lộ stack trace, secrets hoặc chi tiết database.
- Không đánh dấu task hoàn tất nếu chưa đạt tiêu chí nghiệm thu tương ứng.
- Mỗi `tasks.md` chia việc theo lát cắt dọc và thể hiện phụ thuộc; mỗi lát cắt cần có thể tích hợp, chạy và nghiệm thu độc lập.
- Dùng Git branch theo feature và review thay đổi trước khi tích hợp vào nhánh chính; tên branch/commit do nhóm thống nhất.

## 6. Giao diện và khả năng tiếp cận

- Dùng `.sdd/requirements.md` làm yêu cầu sản phẩm chung, `.sdd/features/` làm nguồn spec theo lát cắt dọc và `DESIGN.md` làm chuẩn thị giác Bloomify.
- Giao diện sử dụng được trên máy tính, máy tính bảng và điện thoại; không phụ thuộc riêng vào hover.
- Form có nhãn và thông báo lỗi rõ; trạng thái không chỉ phân biệt bằng màu; thao tác chính hỗ trợ bàn phím và có focus dễ thấy.
- Không trình bày dữ liệu ví dụ như khách hàng, đánh giá hoặc tuyên bố kinh doanh có thật.

## 7. Quy trình phát triển theo đặc tả

1. Xác nhận yêu cầu chung trong `.sdd/requirements.md`.
2. Mỗi lát cắt trong `.sdd/features/` có `spec.md`, sau đó là `plan.md`, rồi `tasks.md`.
3. Spec ghi user story, phạm vi, yêu cầu, tiêu chí nghiệm thu và trường hợp lỗi; nêu rõ các FR được bao phủ.
4. Plan mô tả API, model, trang/component, quyền truy cập và phần tích hợp cần đổi.
5. Tasks chia việc theo thứ tự phụ thuộc, gồm Backend, Frontend, tích hợp và nghiệm thu.
6. Khi thay đổi hành vi sản phẩm, cập nhật requirements/spec trước hoặc cùng lúc với code.

