# Architecture & Known Limitations

## Core Principles
1. **Evidence over assumptions**: Unknown publication dates, unknown title status, and unconfirmed availability are never guessed or hidden.
2. **Hard filters before scoring**: Excluded locations, excluded property types, transaction mismatches, and over-budget asking prices are strictly classified as `excluded` regardless of any AI score.
3. **Provider-independent adapters**: Every external property source implements `PropertySourceAdapter` and discloses its permitted access method and health status.

## Known Limitations (Current Milestone)
- `DATABASE_URL` is not configured in this sandbox; `apps/web` runs against a typed in-memory development store mirroring the Drizzle/Neon PostgreSQL schema in `packages/database`.
- External search & portal adapters (`SERPER_API_KEY`, `NPC_API_KEY`, `PROPERTYPRO_API_KEY`) are implemented as compliant integration boundaries and report `awaiting_credentials`.
- Live Paystack billing is intentionally disabled until credentials are supplied.
- Better Auth session middleware is prepared in the schema and login flow; live email verification & password recovery require `RESEND_API_KEY` and `DATABASE_URL`.
