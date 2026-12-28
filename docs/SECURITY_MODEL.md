# Security Model

## Implemented Controls
- **Input Validation**: All mutating API routes validate payloads with Zod (`@pse/shared-validation` and route-level schemas).
- **Output Escaping**: The shortlist export endpoint HTML-escapes all user- and listing-supplied text before rendering.
- **No Hardcoded Secrets**: `.env.example` contains only placeholder keys; `.gitignore` excludes `.env*` files.
- **Audit Logging**: Verification updates and manual property entries create structured `auditLogs` entries with actor, entity, action, metadata, and timestamp.
- **Dependency Hygiene**: Upgraded Next.js to `15.5.31` to resolve CVE-2025-66478.

## Required Before Production Launch
1. **Authentication (Better Auth)**: Configure `BETTER_AUTH_SECRET` and replace the development login screen with real session cookies and password hashing.
2. **Authorisation & RBAC**: Protect every `/api/v1/*` route and dashboard page with server-side session and role checks (`independent_agent`, `agency_admin`, `agency_agent`, `property_researcher`, `platform_admin`).
3. **Neon PostgreSQL RLS**: Complete `CREATE POLICY` rules on all tenant-scoped tables and set `app.current_organisation_id` per request transaction.
4. **Rate Limiting**: Add edge/Redis rate limiting on `/api/v1/searches/parse` and `/api/v1/searches`.
