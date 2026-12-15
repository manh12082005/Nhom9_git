---
description: "Bloomify AI chat widget and basic conversation API"
---

# Tasks: Bloomify AI — Chat cơ bản (`feat-ai-chat`)

**Đầu vào:** [spec.md](./spec.md), [plan.md](./plan.md)  
**Trạng thái:** Được duyệt để triển khai; provider/identity/privacy defaults đã chốt.

## Phase 0 — Quyết định và duyệt thiết kế (complete)

- [x] T001 Chốt Gemini API Free Tier `gemini-3.5-flash-lite`, no billing/no fallback, API key backend-only, quota policy.
- [x] T002 Chốt guest cookie session không link tài khoản, TTL 30 ngày, không forward PII, quota response/contact-shop fallback.
- [x] T003 Chốt API contract, idempotency, caps, TTL/index và deployment assumptions trong `plan.md`.
- [x] T004 Chốt UI route scope; widget không hiện ở Admin/auth/account/checkout.

## Phase 1 — Backend persistence and conversation API (US2, US3)

- [x] T005 Thêm model/schema/index cho Conversation, ChatMessage, AiUsageCounter; TTL 30 ngày trong `backend/models/`.
- [x] T006 Tạo provider-neutral LLM adapter + native Gemini Free Tier provider; hardcode allowlisted model, backend env key, token/context caps, quota/provider error mapping.
- [x] T007 Triển khai guest session middleware, create/list/get/send API, PII checks, owner checks, bounded history, idempotency, quota/contact fallback.
- [x] T008 Thêm durable global RPM/TPM/RPD app caps, per-session burst guard, timeout và safe logs; không log raw content/PII/provider bodies.
- [x] T009 Thêm `GEMINI_API_KEY` placeholder vào `backend/.env.example`, hướng dẫn model/tier/quota/no-billing trong `docs/BLOOMIFY_AI_GEMINI_FREE_TIER.md`.
- [x] T010 Viết backend unit tests cho validation, PII filtering/context, ownership isolation, retry/idempotency, request limits, provider timeout/429/403 và safe errors.

## Phase 2 — Customer widget and integration (US1, US2, US3)

- [x] T011 Tạo accessible responsive `ChatWidget` và styles: open/close, greeting/chips, transcript, form, loading/error/quota/contact-shop, keyboard/focus/live region.
- [x] T012 Tạo customer chat API service dùng guest cookie credentials; không dùng Admin Bearer client/token.
- [x] T013 Mount widget đúng trong `CatalogLayout`, ẩn khỏi Admin/auth/account/checkout.
- [x] T014 Viết frontend tests cho widget states, keyboard, double-submit, API errors/quota/contact, retry, route visibility.
- [ ] T015 Kiểm tra API/UI owner flow, transcript TTL/pagination, responsive/a11y và provider fallback; cập nhật acceptance results.

## Phase 3 — Quality gate and documentation

- [x] T016 Chạy backend tests, frontend tests/lint/build; xử lý lỗi và ghi output thực tế.
- [x] T017 Rà soát security/privacy: no-billing transport, secret no bundle/logs, PII filtering, cookie/origin/owner, global quotas, TTL; chưa thực thi commerce tool.
- [x] T018 Cập nhật `.sdd/shared_context.md`, `.sdd/agents_changelog.md`, `docs/BLOOMIFY_AI_PROGRESS.md` theo kết quả đã kiểm chứng.

## Dependencies

- T001–T004 complete.
- T005–T010 precede UI integration T011–T015.
- T016–T018 run only after implementation is complete.
- Phase 2 is not complete until acceptance scenarios in `spec.md` pass; do not mark blocked tasks complete by creating placeholder behavior.
