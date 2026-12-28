# API Documentation (`/api/v1/*`)

All endpoints return JSON (`{ data: ... }`) on success and `{ error: string, details?: object }` on failure.

## Searches
- `POST /api/v1/searches/parse` — Parses a natural-language brief into structured `SearchCriteria`. Tracks `aiParses` quota.
- `GET /api/v1/searches` — Lists executed searches in the workspace.
- `POST /api/v1/searches` — Executes a hybrid match search against the workspace repository and returns ranked results + source adapter health disclosures. Tracks `searches` quota.

## Properties
- `GET /api/v1/properties?status=&area=` — Lists workspace properties with optional filtering.
- `POST /api/v1/properties` — Creates an agent-supplied property lead (`origin: "agent_supplied"`, `verificationStatus: "unconfirmed"`).
- `GET /api/v1/properties/:id` — Returns property detail, auditable verification history, duplicate candidates, and comparable asking-price range.
- `POST /api/v1/properties/:id/verify` — Records an auditable verification event, optionally updating confirmed asking price and appending to `auditLogs`.
- `POST /api/v1/properties/:id/save` — Toggles saved-lead state for the property.

## Clients
- `GET /api/v1/clients` — Lists client records.
- `POST /api/v1/clients` — Creates a client record with auto-generated `AAR-CL-YYYY-NNN` reference code.

## Comparison & Shortlists
- `POST /api/v1/compare` — Accepts `{ propertyIds: string[] }` and returns structured advantages, trade-offs, missing info, and recommended verification steps.
- `GET /api/v1/shortlists` — Lists branded shortlists along with referenced clients and properties.
- `POST /api/v1/shortlists` — Creates a branded shortlist with an auto-generated `AAR-SL-YYYY-NNN` reference code.
- `GET /api/v1/shortlists/:id/export` — Downloads a branded Abundance Abode Realty shortlist report (HTML attachment with clickable source links and disclaimers). Tracks `pdfExports` quota.

## Operations
- `GET /api/v1/dashboard` — Returns live operational metrics, recent properties, and upcoming client follow-ups.
- `GET /api/v1/sources` — Returns live health status and capabilities for all registered `PropertySourceAdapter` implementations.
- `GET /api/v1/usage` — Returns organisation plan, centralised entitlements, current quota usage, and recent `auditLogs`.
