# Đặc tả tính năng: Bloomify AI — Trò chuyện cơ bản

**Ngày tạo:** 2026-12-13  
**Phase:** 1 — Chatbot UI và AI chat cơ bản  
**Trạng thái:** Được duyệt để triển khai Phase 1 theo quyết định người dùng ngày 2026-12-13.  
**Yêu cầu gốc:** Bloomify AI implementation plan, Sections III, IV (chat/context/fallback), XII và Phase 1.

## 1. Tổng quan và bối cảnh

Khách truy cập website Bloomify cần một cách hỏi đáp tiếng Việt thuận tiện trong lúc tìm hoa. Widget hội thoại giúp họ mô tả nhu cầu tự nhiên, nhận câu trả lời có ngữ cảnh, và tiếp tục cuộc trò chuyện khi dịch vụ AI tạm thời không khả dụng. Phase này chỉ cung cấp chat tổng quát; tìm sản phẩm có cấu trúc, tìm mẫu bên ngoài, custom order, báo giá và tác vụ Admin thuộc các phase sau.

## 2. Phạm vi

- Widget chat nổi trên các trang mua sắm Bloomify theo layout hiện có.
- Mở/đóng widget, lời chào, gợi ý chủ đề, danh sách tin nhắn, ô nhập và gửi bằng nút hoặc Enter.
- Hội thoại tiếng Việt qua backend với trạng thái đang gửi, lỗi kết nối, thử lại và fallback khi AI provider lỗi.
- Lưu và tải lại hội thoại thuộc đúng chủ sở hữu theo chính sách identity được duyệt.
- Giới hạn độ dài tin nhắn, lịch sử gửi trong một lượt, thời gian phản hồi và tần suất gọi.
- Dùng API key phía backend; client không nhận key, system prompt hoặc thông tin nhạy cảm.

## 3. Ngoài phạm vi

- Tìm kiếm/tư vấn sản phẩm có tool calling hoặc product cards — Phase 2.
- Web/image search và tham chiếu hoa ngoài shop — Phase 3.
- Upload hình, custom requests, thông báo, Admin chat/request management, suppliers, quotations và chuyển thành order — Phase 4–6.
- Thanh toán, thay đổi catalog/giỏ/đơn qua AI, và hành động mua hàng tự động.

## 4. Tác nhân và quyền truy cập

| Tác nhân | Quyền trong Phase 1 |
|---|---|
| Visitor | Mở widget, gửi tin nhắn, xem lịch sử gắn với browser/session ẩn danh do server cấp. Không được đọc hội thoại khác. |
| Customer | Chat và chỉ đọc hội thoại của chính mình; cách hợp nhất guest history khi đăng nhập cần được quy định. |
| Admin | Không dùng widget như customer. Quyền đọc transcript qua Admin nằm ngoài phạm vi Phase 1 và cần spec riêng. |
| AI provider | Nhận tối thiểu nội dung hội thoại đã lọc; không có quyền trực tiếp truy cập DB, tài khoản, token hoặc API nghiệp vụ. |

**Identity decision [TARGET]:** Cho phép guest chat qua cookie session ngẫu nhiên `HttpOnly`, `SameSite=Lax`; không liên kết lịch sử với tài khoản đăng nhập ở Phase 1. Transcript và guest session tự hết hạn sau 30 ngày không hoạt động; lịch sử guest không dùng để xác thực nghiệp vụ.

## 5. Câu chuyện người dùng và tiêu chí chấp nhận

### US1 — Mở và bắt đầu chat (P1)

Là khách đang mua sắm, tôi muốn mở Bloomify AI từ trang mua hoa để hỏi bằng ngôn ngữ tự nhiên.

1. Khi widget hiện trên trang mua sắm, khách mở bằng chuột hoặc bàn phím và thấy lời chào/gợi ý bằng tiếng Việt.
2. Khi chuyển sang trang sản phẩm trong cùng layout, trạng thái widget không che hoặc thay thế nội dung mua sắm.
3. Widget không xuất hiện trên trang Admin, đăng nhập hoặc đăng ký.
4. Widget dùng được ở desktop và mobile; thao tác mở/đóng có tên truy cập rõ, focus bàn phím và không bị nội dung quan trọng che.

### US2 — Gửi tin nhắn và nhận câu trả lời (P1)

Là khách, tôi muốn gửi câu hỏi bằng tiếng Việt và nhận câu trả lời phù hợp với nội dung trao đổi.

1. Tin nhắn không rỗng và trong giới hạn được server xác nhận mới được gửi.
2. Khi gửi, nội dung người dùng xuất hiện một lần, nút gửi có trạng thái chờ và gửi trùng do double click bị ngăn.
3. Khi backend/provider hoạt động, câu trả lời được hiển thị theo thứ tự trong cùng hội thoại.
4. Khi provider lỗi hoặc hết thời gian chờ, giao diện hiển thị lời giải thích ngắn và cách thử lại; không hiển thị stack trace, key, prompt nội bộ hoặc bịa rằng hành động đã được thực hiện.
5. Câu trả lời không được tự khẳng định giá, tình trạng hàng, thông tin khách, hay đã tạo đơn/yêu cầu.

### US3 — Tiếp tục lịch sử hội thoại (P1)

Là khách, tôi muốn các tin nhắn trong một cuộc trò chuyện giữ đúng thứ tự và thuộc đúng phiên của mình.

1. Khi gửi tin nhắn tiếp theo, trợ lý tham chiếu đúng nội dung trước đó trong giới hạn context đã công bố.
2. Khi tải lại hoặc mở lại widget, lịch sử được tải theo chính sách identity/retention đã duyệt.
3. Một browser/session không thể đọc hội thoại chỉ bằng cách đoán hoặc đổi ID.
4. Chỉ lấy số tin nhắn gần nhất có giới hạn; transcript lớn không làm request phình vô hạn.

## 6. Trường hợp biên

- Nội dung trống, chỉ whitespace, vượt giới hạn, hoặc body không đúng kiểu: từ chối phía backend với lỗi validation.
- Mất mạng, timeout, provider giới hạn lưu lượng hoặc không cấu hình: trả lỗi an toàn/fallback; cho phép thử lại mà không nhân đôi tin nhắn đã lưu.
- Khách gửi nhiều request đồng thời: mỗi lượt được gắn đúng conversation và thứ tự; không ghi nhầm câu trả lời sang phiên khác.
- Conversation ID không hợp lệ hoặc không thuộc owner: trả 404/401 theo hợp đồng đã chọn mà không tiết lộ chủ sở hữu.
- Khách đăng xuất, đăng nhập tài khoản khác hoặc đổi browser: không hiển thị transcript của owner cũ.
- Prompt injection hoặc yêu cầu cung cấp dữ liệu riêng/giá/tồn kho: AI không được vượt ranh giới tool/API (Phase 1 chưa có tool thương mại).

## 7. Quy tắc nghiệp vụ

- **BR-AIC-001 [TARGET]**: Backend kiểm soát identity, ownership, validation, rate limit, persistence và gọi provider.
- **BR-AIC-002 [TARGET]**: LLM chỉ nhận nội dung cần thiết; không nhận password, cookie, JWT, secret, payment data, địa chỉ hoặc hồ sơ Customer nếu không cần thiết.
- **BR-AIC-003 [TARGET]**: Trợ lý không được khẳng định đã tra catalog, đặt hàng, liên hệ shop, tìm web hoặc hoàn tất nghiệp vụ khi các tool đó chưa có.
- **BR-AIC-004 [TARGET]**: Provider lỗi không làm gián đoạn API catalog/cart/checkout và không làm mất tin nhắn đã lưu.
- **BR-AIC-005 [TARGET]**: Chat chỉ dùng guest session cookie do backend cấp; không đọc dữ liệu hồ sơ/tài khoản Customer, không link transcript với tài khoản; session/transcript hết hạn sau 30 ngày không hoạt động.
- **BR-AIC-006 [TARGET]**: Dùng Gemini Developer API Free Tier model `gemini-3.5-flash-lite`; chỉ cấu hình API key backend. Không bật billing, không dùng Google Search/Maps grounding hoặc tính năng có phí, không đổi sang provider/model khác khi quota hết.
- **BR-AIC-007 [TARGET]**: Thông tin do model sinh ra luôn là nội dung tư vấn; mọi dữ kiện thương mại trong phase sau phải do backend lấy từ nguồn dữ liệu thật.
- **BR-AIC-008 [TARGET]**: Backend không gửi profile, tên, email, phone, địa chỉ, payment data hoặc nội dung nhận diện cá nhân lên LLM. Tin nhắn có dấu hiệu chứa PII bị từ chối/redact trước provider; nghiệp vụ custom order ở phase sau nhận và lưu PII trực tiếp qua backend, tách khỏi prompt.
- **BR-AIC-009 [TARGET]**: Không gọi provider nếu thiếu key, app budget hết hoặc request vượt giới hạn; HTTP 429/403 quota/Free Tier eligibility cho thông báo thân thiện và lựa chọn liên hệ shop.
- **BR-AIC-010 [TARGET]**: Có giới hạn đồng thời cho RPM, input/output tokens và requests/day ở backend; app cap bảo thủ thấp hơn quota động của Google. Khi hết cap/quota, dừng gọi tới reset/khôi phục thủ công; không retry tự động hoặc paid fallback.

## 8. Yêu cầu chức năng

- **FR-AIC-001 [TARGET]**: Visitor/customer có thể mở widget trên layout mua sắm, đóng widget và tiếp tục sử dụng trang hiện tại.
- **FR-AIC-002 [TARGET]**: Widget hiển thị lời chào tiếng Việt, transcript, input, gửi Enter/nút, loading/error/fallback và thử lại.
- **FR-AIC-003 [TARGET]**: Backend xác thực từng yêu cầu bằng guest session do server cấp, xác thực owner của conversation và không tin conversation ID do client tự khai.
- **FR-AIC-004 [TARGET]**: Backend giới hạn message, context, lượt gọi đồng thời, timeout và tần suất theo các giá trị được chốt trong plan.
- **FR-AIC-005 [TARGET]**: Backend gửi nội dung đã kiểm tra PII tới Gemini Free Tier adapter dùng model cố định `gemini-3.5-flash-lite`; provider credentials chỉ có ở backend.
- **FR-AIC-006 [TARGET]**: Backend lưu user/assistant message và conversation metadata với thứ tự, thời gian và owner; không lưu secrets hoặc provider credentials.
- **FR-AIC-007 [TARGET]**: Backend cung cấp API tạo/gửi message và liệt kê/lấy lịch sử có phân trang, ownership check và response contract thống nhất.
- **FR-AIC-008 [TARGET]**: Khi cấu hình/provider/quota không sẵn sàng, API trả lỗi an toàn; UI hiển thị fallback hoặc nút liên hệ shop; không tạo câu trả lời giả và không chuyển sang API trả phí.
- **FR-AIC-009 [TARGET]**: Backend áp dụng app-level global limits cho requests/minute, estimated input/output tokens và requests/day; limits được ghi rõ, không vượt cap cấu hình dù nhiều khách cùng dùng.
- **FR-AIC-010 [TARGET]**: Model chỉ được thực thi các function declarations allowlisted do backend định nghĩa; tool calls không thể ghi/chỉnh nghiệp vụ nếu tool backend không được bật. Giá, availability, custom request, quote, order và PII luôn do backend quyết định.

## 9. Yêu cầu phi chức năng và thành công

- **SC-AIC-001**: 100% route chat/historic data kiểm tra owner phía backend; request đổi owner/conversation ID không tiết lộ nội dung.
- **SC-AIC-002**: Không có provider key, JWT, cookie, password, tên/email/số điện thoại/địa chỉ/payment data trong bundle frontend, transcript gửi provider hay application logs.
- **SC-AIC-003**: Widget dùng được bằng bàn phím và có trạng thái focus, label, live announcement phù hợp; sử dụng được ở viewport mobile mà không tràn màn hình.
- **SC-AIC-004**: Khi provider timeout/offline, UI báo trạng thái có thể hiểu và có hành động thử lại; storefront vẫn dùng được.
- **SC-AIC-005**: Ngữ cảnh mỗi request có giới hạn hữu hạn; response chat có timeout server-side và quota theo plan.
- **SC-AIC-006**: Với cấu hình provider hợp lệ, phản hồi thường lệ hướng tới p95 dưới 10 giây (giới hạn này cần xác nhận theo provider/ngân sách trước release).

## 10. Thực thể

- **Conversation**: owner type/reference, status, timestamps, last activity, optional title/summary.
- **ChatMessage**: conversation ref, role, content, safe metadata/attachments (Phase 1 không upload), createdAt, sequence/order.
- **Provider response metadata**: provider/model identifier, token/usage metadata nếu provider trả; không chứa raw secret, hidden prompt, hay dữ liệu không cần thiết.

Entity fields, retention/indexes, API paths/contracts và giá trị app quotas được chốt trong plan.

## 11. Giả định

- Giao diện tái sử dụng React Router/layout/stylesheet hiện có; không viết lại storefront.
- Backend vẫn dùng Express/Mongoose; không thêm framework web hoặc database song song.
- Kết nối LLM qua provider adapter phía backend; Gemini là provider hiện tại nhưng không làm service/UI phụ thuộc Gemini SDK.
- Chỉ dùng direct Gemini Developer API key trên project không gắn billing; Google AI Studio/Free Tier project eligibility và quotas vẫn do Google quản lý, cần xác minh trên dashboard.
- Chat chưa có tool thương mại, image upload, external search hoặc custom order trong Phase 1.

## 12. Phụ thuộc

- Phase 0 audit/architecture/implementation plan.
- Gemini API key cho project Free Tier không gắn billing; không commit key vào repository.
- Guest session cookie, TTL 30 ngày và guard PII trước provider.
- API/Mongoose patterns và customer cookie authentication hiện hữu.

## 13. Quyết định đã chốt / giới hạn ngoài khả năng bảo đảm bằng code

1. Provider/model: Gemini Developer API Free Tier, `gemini-3.5-flash-lite`; backend API key only; không đổi model/provider tự động.
2. Billing: người vận hành phải dùng AI Studio project không liên kết billing/prepay. Backend không thể tự xác minh project/key đang unbilled; dashboard AI Studio cần được kiểm tra trước khi vận hành. Nếu account/project không đủ điều kiện Free Tier thì chatbot từ chối gọi và hướng khách liên hệ shop.
3. Quota của Google thay đổi theo model/project/account, không có con số Free Tier phổ quát được bảo đảm. Theo dõi RPM/TPM/RPD trong AI Studio; backend áp dụng app cap riêng bảo thủ.
4. Google Free Tier terms nêu dữ liệu gửi có thể được dùng để cải thiện dịch vụ. Bloomify sẽ không gửi PII; nếu không chấp nhận xử lý nội dung không định danh theo điều khoản Free Tier thì không cấu hình API key.
