# Spec: 00 – Nền tảng

**Bao phủ:** FR-19 và các ràng buộc kỹ thuật chung trong `.sdd/requirements.md`  
**Trạng thái:** Đã có một phần; cần đối chiếu repository trước khi đánh dấu hoàn tất

## Mục tiêu

Cung cấp nền tảng Frontend/Backend có thể chạy, kết nối MongoDB, có các model chính, dữ liệu mẫu và quy ước API để từng lát cắt tiếp theo có thể được phát triển và demo độc lập.

## Phạm vi

- Frontend và Backend có thể cài đặt, khởi động riêng và có hướng dẫn lệnh.
- Backend kết nối MongoDB qua Mongoose; báo lỗi rõ khi thiếu cấu hình bắt buộc hoặc không kết nối được.
- Các model User, Category, Product, Cart, Order phù hợp với nghiệp vụ đã thống nhất.
- Có seed phát triển có thể chạy lại và endpoint health check.
- Ghi nhận quy ước response JSON, validation, lỗi và đặt tên API để Axios sử dụng nhất quán.

## Tiêu chí nghiệm thu

- **Với** cấu hình hợp lệ và MongoDB khả dụng, **khi** khởi động Backend, **thì** ứng dụng kết nối được và endpoint health check phản hồi.
- **Với** MongoDB không khả dụng, **khi** khởi động Backend, **thì** ứng dụng dừng với thông báo hữu ích nhưng không làm lộ secrets.
- **Với** lệnh seed chạy trên database phát triển, **khi** hoàn tất, **thì** có dữ liệu mẫu user/category/product để demo các lát cắt sau.
- **Với** một API của feature được bổ sung, **khi** Frontend gọi API, **thì** response và lỗi tuân theo quy ước API đã ghi nhận.
- **Với** màn hình nền tảng mở trên viewport điện thoại, **khi** giao diện hiển thị, **thì** không có tràn ngang.

## Ngoài phạm vi

Xác thực người dùng, catalog khách hàng, đặt hàng và vận hành Admin thuộc các lát cắt sau.

## Ghi chú triển khai hiện có

Repository đã có dự án React/Vite và Express, helper kết nối MongoDB, năm Mongoose model, seed và endpoint health của Backend. Frontend hiện vẫn là màn hình khởi tạo Vite. Cần xác minh hành vi khởi động/seed thực tế và nghiệm thu trước khi đánh dấu slice hoàn tất.

