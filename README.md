# Property Search Engine (PSE) — Abundance Abode Realty

AI-powered Property Intelligence, Discovery and Sourcing SaaS for Nigerian real estate professionals (initial market: Lagos).

## Architecture Overview

Monorepo using **npm workspaces**:

- `apps/web` — Next.js 15 App Router web application (TypeScript, Tailwind CSS, dark/light theme, versioned `/api/v1/*` routes)
- `apps/worker` — Background search orchestration pipeline ready for Inngest / Trigger.dev
- `packages/shared-types` — Domain TypeScript types (strict trust/provenance separation, explicit verification statuses, match tiers)
- `packages/shared-validation` — Zod validation schemas for APIs and workflows
- `packages/database` — Drizzle ORM schema for **Neon PostgreSQL** (26 core tables + `0001_initial_schema.sql` with RLS template)
- `packages/ai` — Natural-language property brief parser (deterministic rule engine + optional LLM boundary), query generator, comparison summary
- `packages/matching` — Hybrid deterministic hard-filter + weighted scoring engine (Location 25, Budget 25, Property Type 15, Specifications 15, Features 10, Advertised Title 5, Freshness 5)
- `packages/deduplication` — Multi-signal duplicate candidate detection (never auto-merges uncertain records)
- `packages/source-adapters` — Provider-independent `PropertySourceAdapter` interface & health check registry
- `packages/billing` — Centralised plan entitlements (`free`, `professional`, `agency`, `enterprise`) & Paystack provider boundary

## Local Development

```bash
npm install
npm run test     # Run Vitest unit test suite
npm run dev      # Start Next.js web app on http://localhost:3000
```

## External Credentials Status

See `.env.example` for all environment variables. When external credentials are unset:
- **Database**: Uses an in-memory development repository so all workflows can be tested immediately without fabricated cloud claims.
- **Discovery Sources**: External adapters (`licensed_web_search`, `nigeria_property_centre`, `propertypro_ng`) honestly report `awaiting_credentials` rather than scraping unauthorised pages.
- **Billing**: Paystack live checkout is disabled until `PAYSTACK_SECRET_KEY` is configured.
