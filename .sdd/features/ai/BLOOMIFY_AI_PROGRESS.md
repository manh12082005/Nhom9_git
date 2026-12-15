# Bloomify AI — Tiến độ

**Ngày cập nhật:** 2026-12-13  
**Phase hiện tại:** Phase 1 — Chatbot UI và AI chat cơ bản  
**Trạng thái:** Chatbot cơ bản đã được triển khai; test/lint đã nghiệm thu. Business tools, custom order và phần mở rộng thuộc phase sau.

## Đã hoàn thành

- Khảo sát cây source, package manifests, frontend routes/components/services, backend routes/controllers/services/middleware, Mongoose schemas, migrations/seed scripts và tài liệu SDD hiện có.
- Ghi nhận các điểm tích hợp, khác biệt API/auth, model status trùng lặp, rủi ro transaction và các thành phần AI chưa tồn tại.
- Tạo báo cáo audit, kiến trúc đề xuất, kế hoạch Phase 0–7 và danh sách quyết định chặn.
- Đã triển khai Conversation/ChatMessage/usage models, guest session cookie, owner-scoped API, PII filtering, quota limits, Gemini Free Tier adapter, UI widget và tài liệu cấu hình.
- `.env.example` chỉ có placeholder key; không đọc/ghi/hiển thị giá trị `.env`, không gọi Gemini thật, không kết nối database hoặc chạy migration/seed.

## Deliverables

- `BLOOMIFY_AI_AUDIT.md`
- `BLOOMIFY_AI_ARCHITECTURE.md`
- `BLOOMIFY_AI_IMPLEMENTATION_PLAN.md`
- `BLOOMIFY_AI_PROGRESS.md`
- `.sdd/features/ai/feat-ai-chat/spec.md`
- `.sdd/features/ai/feat-ai-chat/plan.md`
- `.sdd/features/ai/feat-ai-chat/tasks.md`

## Phát hiện chính

- Storefront, cart, checkout, order pages/APIs và Admin area đã có; README/shared context/handoff còn một số mô tả cũ không khớp source.
- Chat API và conversation models hiện tồn tại; chưa có catalog/custom order tools, external search, supplier hoặc quotation workflows.
- Customer session dùng HttpOnly cookie; Admin API dùng Bearer JWT/sessionStorage.
- Product có hai trường trạng thái (`status`, `availability`); Category có nhiều dạng viết hoa/thường. Cần giữ hợp đồng tương thích và xác nhận migration trước khi AI dùng catalog tools.
- Checkout dùng Mongo transaction; quote acceptance cần chuyển thành Order có idempotency/transaction, nhưng schema custom item và nghiệp vụ thanh toán cần quyết định.

## Kiểm tra

- Backend tests: 54/54 passed, gồm PII/context, owner isolation, idempotency, app rate limits, atomic quota upsert và provider function-call/error mapping.
- Frontend tests: 47/47 passed; oxlint: 0 errors/warnings; production build passed.
- Chưa chạy production build, MongoDB/API integration hoặc gọi Gemini thật.

## Còn lại

- Cấu hình `GEMINI_API_KEY` trong backend `.env` bằng key từ project không liên kết Cloud Billing; kiểm tra quota model trong AI Studio. Không bật billing.
- Cấu hình `VITE_SHOP_CONTACT_URL` bằng kênh liên hệ chính thức của shop; repo chưa có contact destination đã xác minh.
- Chưa triển khai công cụ catalog/custom order. Giá, khả dụng, custom order và dữ liệu nghiệp vụ phải do backend xác thực/xử lý, không giao cho LLM.
- Chưa chạy production build và integration với MongoDB replica set hoặc Gemini thật.
