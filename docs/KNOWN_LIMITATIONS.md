# Known Limitations

1. **In-Memory Store**: API routes currently read/write `globalThis.__pseStore` until `DATABASE_URL` is configured and queries are wired to Neon PostgreSQL via Drizzle.
2. **Authentication**: `/login` is a development entry page; live Better Auth session enforcement and email verification await `BETTER_AUTH_SECRET` and `RESEND_API_KEY`.
3. **External Discovery Sources**: `licensed_web_search`, `nigeria_property_centre`, and `propertypro_ng` adapters honestly report `awaiting_credentials` until authorised API keys are configured.
4. **LLM Brief Parsing**: `packages/ai` uses a deterministic rule parser until `OPENAI_API_KEY` is wired to structured LLM outputs.
5. **Shortlist Export Format**: `/api/v1/shortlists/:id/export` currently returns a downloadable print-ready HTML file rather than a binary PDF (`pdfkit` / React-PDF).
6. **Payments**: Paystack live checkout is intentionally disabled until `PAYSTACK_SECRET_KEY` is supplied.
