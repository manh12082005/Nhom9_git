# Quy ước code Bloomify

Tài liệu này đặt chuẩn cho mã mới và phần mã được sửa trong feature đã có plan. Đây không phải yêu cầu refactor toàn bộ mã hiện tại. Nếu code hiện có khác quy ước, giữ nguyên hành vi và cấu trúc đang chạy, báo rõ sai khác trong kết quả công việc và chỉ sửa khi nằm trong phạm vi task hoặc plan được duyệt.

## 1. Quy tắc chung

- Trước khi tạo file hoặc thư mục, kiểm tra cây repo, cách đặt tên và mẫu code gần nhất trong đúng ứng dụng. Tái sử dụng component, hook, tiện ích, service và pattern hiện có; không tạo bản song song.
- Chỉ tạo lớp hoặc thư mục mới khi chúng đã có trong kiến trúc hiện tại hoặc được plan của feature phê duyệt. Cấu trúc dự kiến trong tài liệu không có nghĩa là thư mục đó đã tồn tại.
- Không đổi tên file, di chuyển file, đổi tên export công khai hoặc tái cấu trúc thư mục nếu chưa được phê duyệt. Khi quy ước xung đột với code hiện tại, nêu xung đột để nhóm quyết định; không âm thầm sửa diện rộng.
- Giữ thay đổi trong phạm vi feature. Tách logic dùng chung khi thật sự có nhiều nơi sử dụng; tránh trừu tượng hóa sớm và component/hàm quá lớn.

## 2. Tên file và thư mục

| Thành phần | Quy ước | Ví dụ |
|---|---|---|
| React component | PascalCase, đuôi `.jsx` | `ProductCard.jsx` |
| Page component | PascalCase, hậu tố `Page`, đuôi `.jsx` | `ProductDetailPage.jsx` |
| Custom hook | camelCase, tiền tố `use`, đuôi `.js` hoặc `.jsx` khi chứa JSX | `useProducts.js` |
| Frontend service | camelCase, hậu tố `Service` | `productService.js` |
| Context | PascalCase, hậu tố `Context` | `CartContext.jsx` |
| Provider component | PascalCase, hậu tố `Provider` | `CartProvider.jsx` |
| Utility | camelCase, tên mô tả hành động/giá trị | `formatCurrency.js` |
| Backend Mongoose model | PascalCase, danh từ số ít | `Product.js`, `User.js` |
| Middleware | camelCase, hậu tố `Middleware` | `authMiddleware.js` |
| Route module | camelCase, hậu tố `Routes` | `productRoutes.js` |
| Controller module | camelCase, hậu tố `Controller` | `productController.js` |
| Backend service | camelCase, hậu tố `Service` | `productService.js` |
| Test | Tên gốc + `.test` trước phần mở rộng | `productService.test.js` |
| Directory | chữ thường kebab-case; tên hiện có như `models` và `config` được giữ | `product-management/` |

- Giữ phần mở rộng phù hợp với ứng dụng: Frontend dùng `.js`/`.jsx`; Backend dùng `.js` CommonJS.
- Tên file CSS đi cùng component dùng cùng tên cơ sở, ví dụ `ProductCard.css`. Giữ cách CSS hiện có nếu feature chưa thống nhất cách tổ chức style.
- Không tạo file test hoặc thư mục test khi chưa có yêu cầu/thiết lập test được duyệt.

## 3. Tên biến, hàm và export

- Biến và hàm dùng `camelCase`; class và React component dùng `PascalCase`; hằng số cấu hình cố định dùng `UPPER_SNAKE_CASE`.
- Boolean phải diễn đạt rõ ý nghĩa, ưu tiên tiền tố `is`, `has`, `should` hoặc `can`, ví dụ `isAvailable`, `hasCategory`.
- Hàm xử lý sự kiện trong component dùng tiền tố `handle`, ví dụ `handleSubmit`; tên callback prop dùng tiền tố `on`, ví dụ `onSubmit`.
- Dùng tên domain rõ nghĩa; tránh viết tắt không phổ biến và tên chung như `data`, `item`, `value` khi ngữ cảnh không đủ để hiểu.
- Frontend dùng ES modules. Component ở entry point của màn hình có thể default-export theo pattern hiện có; hook, service, utility, context và hàm dùng chung ưu tiên named export. Một file chỉ nên có một component chính.
- Backend giữ CommonJS: import bằng `require` và export bằng `module.exports` hoặc `exports` theo pattern đang dùng. Không trộn `import`/`export` vào Backend.
- Giữ import nhóm dễ đọc: thư viện bên ngoài, module nội bộ, rồi style/asset; tránh import không dùng và vòng phụ thuộc.

## 4. React

- Viết function component; không thêm class component hoặc state management library mới nếu chưa được duyệt.
- Đặt component theo một trách nhiệm giao diện rõ ràng. Page điều phối dữ liệu và bố cục màn hình; component dùng lại nhận dữ liệu qua props; không nhồi gọi API, quy tắc nghiệp vụ và toàn bộ UI vào một component lớn.
- Đưa logic thực sự dùng lại hoặc đồng bộ vòng đời React vào custom hook. Đưa HTTP/API calls vào service khi kiến trúc feature có service; không nhân bản cùng một request hoặc quy tắc xử lý ở nhiều component.
- Dùng state cục bộ cho state chỉ thuộc một component; dùng context hiện có cho state được chia sẻ trong phạm vi phù hợp. Không thêm cơ chế state toàn cục mới chỉ để tránh truyền một vài props.
- Dùng `key` ổn định từ định danh dữ liệu khi render danh sách; không dùng chỉ số mảng làm key nếu danh sách có thể thay đổi thứ tự hoặc phần tử.
- Phân biệt rõ loading, empty, error và success theo yêu cầu feature. Điều khiển form có label, lỗi có hướng xử lý; thao tác chính dùng được bằng bàn phím.
- Không đặt quy tắc nghiệp vụ quan trọng chỉ trong UI; Backend phải xác thực lại dữ liệu và quyền.

## 5. Backend và dữ liệu

- Backend dùng CommonJS và `async`/`await` cho thao tác bất đồng bộ; bắt và chuyển lỗi theo cơ chế Express đang dùng, không bỏ promise rejection.
- Model Mongoose khai báo schema, kiểu, required/default/enum/validation cần thiết theo plan. Không tự đổi hoặc xóa field, collection, index hay hành vi dữ liệu hiện có.
- Tách validation request, HTTP điều phối, nghiệp vụ và truy cập dữ liệu theo các layer đã tồn tại hoặc được plan duyệt. Không tạo `routes/`, `controllers/`, `services/` hay layer khác chỉ vì quy ước đặt tên có nhắc đến chúng.
- Kiểm tra dữ liệu đầu vào ở Backend; không tin role, giá, tổng tiền, quyền sở hữu hoặc dữ liệu nhạy cảm do client gửi.
- Trả lỗi có status và thông điệp dùng được cho client; log thông tin cần chẩn đoán ở server nhưng không trả stack trace, chi tiết database, secret, password/hash hoặc token.
- Không trả trực tiếp document chứa trường nhạy cảm. Chỉ truy vấn và trả các trường cần cho use case.
- Dùng response JSON nhất quán trong cùng một API slice. Hợp đồng request/response phải được ghi trong plan/spec đã duyệt; không tự phát minh envelope, endpoint hoặc quy tắc lỗi làm thay đổi hợp đồng.

## 6. API HTTP

- Path dùng chữ thường kebab-case và danh từ tài nguyên số nhiều cho collection, ví dụ `/api/products` hoặc `/api/product-categories`; định danh phần tử là một segment riêng. Tên endpoint cụ thể phải theo plan đã duyệt.
- Dùng method theo ý nghĩa: `GET` để đọc, `POST` để tạo/thao tác, `PATCH` để cập nhật một phần, `PUT` để thay thế toàn bộ khi hợp đồng yêu cầu, `DELETE` để xóa khi nghiệp vụ cho phép.
- Dùng HTTP status phù hợp với kết quả (ví dụ 200/201 cho thành công, 400 cho input sai, 401 chưa xác thực, 403 không đủ quyền, 404 không tìm thấy, 500 cho lỗi máy chủ). Giữ format body lỗi nhất quán theo API slice.
- Request/response dùng JSON khi phù hợp và thống nhất tên field giữa Frontend, Backend, spec và plan. Không suy diễn endpoint hoặc response từ tên file.
- Backend quyết định cuối cùng về xác thực, phân quyền, validation và quy tắc nghiệp vụ; Frontend chỉ trình bày kết quả và lỗi theo hợp đồng.

## 7. Kiến trúc hiện được xác nhận

- Frontend hiện có `src/` với entry `App.jsx`, `main.jsx`, stylesheet và assets; chưa có feature components, pages, hooks, contexts hay services.
- Backend hiện có `config/`, `models/`, `seed.js` và `server.js`; chưa có thư mục `routes/`, `controllers/`, `services/` hoặc test.
- Các tên layer ở trên là quy ước nếu một plan feature được duyệt để tạo layer tương ứng. Chúng không phải mô tả cấu trúc đã có.
- Khi bắt đầu task, kiểm tra lại repository vì cấu trúc có thể đã thay đổi; code/package manifest mới nhất là nguồn đúng cho hiện trạng.
