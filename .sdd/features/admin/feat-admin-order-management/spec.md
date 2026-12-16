# Đặc tả tính năng: Quản lý và xử lý đơn hàng

**Feature ID:** `feat-admin-order-management`  
**FR gốc:** FR-17  
**Trạng thái:** Luồng xử lý chính đã có trong source; Customer có thể hủy `PENDING` và xác nhận nhận hàng ở `SHIPPING`; Admin không hủy `SHIPPING` (ACCEPTED / EXISTING BEHAVIOR). Mở quyền Admin hủy `SHIPPING` vẫn DEFERRED.

## 1. Tổng quan tính năng và bối cảnh nghiệp vụ
Admin theo dõi đơn và chuyển trạng thái theo quy trình một chiều; Customer hủy PENDING và xác nhận nhận hàng ở SHIPPING trong giới hạn quyền được phép.

## 2. Phạm vi
- Admin xem danh sách/chi tiết đơn và chuyển trạng thái hợp lệ.
- Lưu người hủy, thời điểm và lý do hủy.
- Customer hủy PENDING và xác nhận đã nhận đơn SHIPPING; các quy tắc chuyển trạng thái còn lại thuộc FR-17.

## 3. Ngoài phạm vi
- Thanh toán, hoàn tiền, giao vận bên thứ ba.
- Đảo ngược trạng thái hoặc sửa lịch sử trạng thái.

## 4. Tác nhân và tóm tắt phân quyền
| Tác nhân | Quyền |
|---|---|
| Admin | Xem mọi đơn và cập nhật trạng thái theo quy tắc. |
| Customer | Xem đơn của mình; hủy PENDING; xác nhận nhận hàng khi SHIPPING để chuyển COMPLETED; không hủy các trạng thái khác. |

## 5. Câu chuyện người dùng và kiểm thử độc lập
- **SC-ORDER-ADMIN-001 (TARGET):** Admin xem danh sách và chi tiết đơn.
- **SC-ORDER-ADMIN-002 (TARGET):** Admin chuyển trạng thái tuần tự và hệ thống từ chối bước lùi.
- **SC-ORDER-ADMIN-003 (TARGET):** hủy CONFIRMED bởi Admin yêu cầu lý do và ghi nhận tác nhân/thời điểm.
- **SC-ORDER-ADMIN-004 (TARGET):** Customer hủy được PENDING của mình.
- **SC-ORDER-ADMIN-007 (TARGET):** Customer xác nhận nhận hàng cho đơn SHIPPING của mình; đơn sang COMPLETED.

## 6. Trường hợp biên
- COMPLETED và CANCELLED là trạng thái cuối.
- Admin hủy `SHIPPING` bị từ chối theo hành vi hiện tại; mở rộng quyền này được DEFERRED.
- Thao tác nhầm được giải quyết bằng tạo đơn mới, không đảo trạng thái.
- Giá/trạng thái hoa thay đổi sau khi đặt không sửa snapshot đơn đã tạo.

## 7. Quy tắc nghiệp vụ
- **BR-ORDER-001 (TARGET):** luồng tiến `PENDING → CONFIRMED → SHIPPING → COMPLETED`.
- **BR-ORDER-002 (TARGET):** nhánh hủy từ PENDING/CONFIRMED; không chuyển ngược.
- **BR-ORDER-003 (TARGET):** Customer được hủy PENDING; không hủy CONFIRMED (liên hệ cửa hàng), SHIPPING hoặc COMPLETED. Customer chỉ xác nhận nhận hàng khi đơn thuộc mình đang ở SHIPPING; thao tác chuyển sang COMPLETED và không thể đảo ngược.
- **BR-ORDER-004 (TARGET):** Admin được hủy PENDING và CONFIRMED; hủy CONFIRMED bắt buộc lý do.
- **BR-ORDER-005 (ACCEPTED / EXISTING BEHAVIOR):** Admin không được hủy `SHIPPING`; API từ chối transition này. Mở rộng quyền Admin hủy `SHIPPING` là DEFERRED và không nằm trong scope hiện tại.
- **BR-ORDER-006 (TARGET):** COMPLETED/CANCELLED cuối; ghi người hủy, thời điểm, lý do; không đảo trạng thái.

## 8. Yêu cầu chức năng
- **FR-ORDER-ADMIN-001 (TARGET):** Admin xem danh sách/chi tiết và cập nhật trạng thái hợp lệ.
- **FR-ORDER-ADMIN-002 (TARGET):** Customer hủy đơn PENDING của mình.
- **FR-ORDER-ADMIN-003 (TARGET):** bắt buộc lý do khi Admin hủy CONFIRMED và lưu audit hủy.
- **FR-ORDER-ADMIN-004 (DEFERRED):** không triển khai xử lý hủy `SHIPPING` của Admin. Giữ nguyên quy trình vận chuyển hiện tại cho tới khi có quyết định mới.
- **FR-ORDER-ADMIN-005 (TARGET):** Customer có thể xác nhận đã nhận đơn của mình khi trạng thái là `SHIPPING`; Backend chuyển có điều kiện sang `COMPLETED`, từ chối đơn không thuộc Customer hoặc đã đổi trạng thái.

## 9. Yêu cầu phi chức năng
- **NFR-ORDER-ADMIN-001 (TARGET):** kiểm tra quyền sở hữu Customer và quyền Admin phía server.
- **NFR-ORDER-ADMIN-002 (TARGET):** chuyển trạng thái và metadata hủy được lưu nhất quán.

## 10. Thực thể chính
- **Order (AS-BUILT):** model lưu snapshot item `name`/`price`/`quantity`, tổng tiền và địa chỉ; trạng thái enum và metadata hủy `cancelledBy`/`cancelledAt`/`cancellationReason`.
- **Cancellation record (TARGET):** tác nhân, thời điểm, lý do.

## 11. Tiêu chí thành công
- **SC-ORDER-ADMIN-005 (TARGET):** chuyển tiến hợp lệ được chấp nhận, chuyển lùi và chuyển từ trạng thái cuối bị từ chối.
- **SC-ORDER-ADMIN-006 (TARGET):** quy tắc hủy theo vai trò và metadata được thực thi.

## 12. Giả định
- **A-ORDER-ADMIN-001 (TARGET):** trạng thái đơn đã đặt không bị ảnh hưởng bởi thay đổi khả dụng hoa về sau.

## 13. Phụ thuộc
- `feat-auth-access-control` để kiểm tra vai trò/quyền sở hữu.
- `feat-customer-order` cung cấp vòng đời đơn và dữ liệu snapshot.
- `feat-admin-dashboard` tổng hợp số đơn theo trạng thái.

## 14. Câu hỏi mở
- **Q-ORDER-ADMIN-001 [RESOLVED — DEFERRED, 2026-12-15]:** Không mở quyền Admin hủy `SHIPPING`; giữ hành vi hiện tại, không đổi status hoặc quy trình vận chuyển. Có thể xem xét lại sau bằng quyết định riêng.
