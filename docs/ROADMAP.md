# Roadmap

## Phase 1 — Live Data & Auth (Next)
- Connect Neon PostgreSQL via Drizzle ORM and complete full SQL migrations + RLS policies.
- Integrate Better Auth with registration, password recovery, email verification, and RBAC middleware.

## Phase 2 — Live Discovery & AI
- Wire `licensed_web_search` (Serper/Tavily) and authorised partner feeds.
- Connect `apps/worker` to Inngest/Trigger.dev for asynchronous search execution.
- Add optional LLM structured-output brief parsing with strict Zod validation.

## Phase 3 — Commercial & Expansion
- Stream binary PDFs via `pdfkit` / React-PDF.
- Activate Paystack billing once commercial credentials are supplied.
- Expand Lagos coverage to Abuja, Ibadan, and additional Nigerian cities.
