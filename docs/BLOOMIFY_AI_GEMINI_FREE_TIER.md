# Bloomify AI — Gemini Free Tier setup

**Verified:** 2026-12-13. Google can change model availability, prices, eligibility, and quotas; re-check the linked AI Studio dashboards before deployment.

## Selected model and cost boundary

- Provider: Google Gemini Developer API via Google AI Studio API key (not Vertex AI, Google Search Grounding, Maps Grounding, paid tools, or another provider).
- Fixed model ID in backend: `gemini-3.5-flash-lite`.
- Google documentation currently lists this model's Standard input/output as **Free of charge on Free Tier** and supports Function Calling. Bloomify does not expose model selection in frontend or environment configuration.
- The API key is read only from `backend/.env` as `GEMINI_API_KEY`. It must never be copied to `frontend/.env`, a browser bundle, logs, or Git.
- Do not link Cloud Billing or add prepay credits to the AI Studio project. If the project is ineligible for Free Tier, or its quota is exhausted, Bloomify stops calls and shows the shop-contact action. No paid model/provider fallback or automatic retry is configured.
- Set `VITE_SHOP_CONTACT_URL` in `frontend/.env` to the shop's verified public contact page, Zalo link, or email link for a clickable fallback. The repository has no verified shop contact destination yet; without this value the widget asks the customer to try later.
- App-level caps: at most 2 global generations/minute, 20 global generations/day (UTC), estimated 12,000 prompt plus output-reserve tokens/minute, 384 output tokens/response, 1 generation/minute/session, 1,500 characters/message, 8,000 characters/context. Token estimation uses UTF-8 byte length as a conservative upper bound for Vietnamese text. Operators may lower env-configurable request/token caps; code hard ceilings prevent raising them.
- These local caps reduce usage but cannot guarantee Google project eligibility or replace Google's dynamic quota controls. The user/key owner must verify the project's billing tier is Free and unlinked before live use.

## Setup

1. Open [Google AI Studio API keys](https://aistudio.google.com/apikey) and use/create a project on the Free Tier. Do not click **Set up billing**, attach a billing account, or add prepay credits.
2. In AI Studio **Projects** and **Billing**, verify the selected project's tier is **Free** and no billing account/prepay plan is linked. Complete any verification AI Studio requires. If AI Studio says Free Tier is unavailable, do not enable billing; leave the chatbot unavailable until free access is restored.
3. Create a Gemini API key for that Free Tier project.
4. Copy `backend/.env.example` to `backend/.env`, then set `GEMINI_API_KEY=your-key`. Keep the file local; do not paste the key into frontend configuration or source code.
5. Start the backend. With no key, the server still starts and chat returns a friendly unavailable/contact-shop message. No provider request is made.
6. To change caps, set lower values in `backend/.env`; do not raise code hard ceilings without a reviewed cost/privacy decision.

## Check current quota and usage

- In [Google AI Studio Rate Limits](https://aistudio.google.com/rate-limit), choose the same project and model (`gemini-3.5-flash-lite`). Review RPM, input TPM, and RPD.
- In [Google AI Studio Usage](https://aistudio.google.com/usage), review recent requests and token usage for that project/key.
- Google applies limits per project, varies them by model/account/tier, may change them over time, and does not guarantee stated capacity. There is no universal Free Tier quota number to hardcode. Bloomify also reports app-level budget exhaustion locally; Google 429 responses are translated into a friendly quota message.
- Re-check the model's current pricing page and the project billing status before launch or after changing keys. If the model is no longer Free Tier, do not switch to a paid model automatically.

## Data handling

- The Free Tier may use submitted prompts/responses to improve Google products according to its terms. Bloomify therefore filters/rejects likely email, phone, address, payment, and explicitly labelled personal-name data before provider calls and never adds account/profile data to prompts. If this data-use policy is not acceptable, do not configure the key.
- Customer name, email, phone, address, and payment data for future custom orders must be handled by Bloomify backend forms/services and must not be placed in LLM prompts or function-call arguments.

## Verified sources

- [Gemini Developer API pricing](https://ai.google.dev/gemini-api/docs/pricing) — Free Tier pricing and `gemini-3.5-flash-lite` pricing row.
- [Gemini 3.5 Flash-Lite model guide](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite) — supported model features, including Function Calling.
- [Gemini API rate limits](https://ai.google.dev/gemini-api/docs/rate-limits) — project/model-specific RPM/TPM/RPD and live AI Studio dashboard.
- [Gemini API billing](https://ai.google.dev/gemini-api/docs/billing) — Free and paid tiers and billing setup.
- [Gemini API keys](https://ai.google.dev/gemini-api/docs/api-key) — key/project association and environment variable use.
