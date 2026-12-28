# Database Schema Guide

Target database: **Neon PostgreSQL** with **Drizzle ORM** (`packages/database/src/schema/index.ts`).

## Core Table Groups (26 tables)
1. **Multi-Tenancy & Auth**: `organisations`, `users`, `organisation_memberships`, `organisation_invitations`
2. **CRM & Searches**: `clients`, `search_requests`, `search_locations`
3. **Discovery & Sources**: `sources`, `source_runs`, `raw_listings`
4. **Properties & Provenance**: `properties`, `property_sources`, `property_images`, `property_contacts`, `property_matches`
5. **Trust & Verification**: `verification_records`, `property_status_history`, `property_notes`, `saved_properties`
6. **Client Presentation**: `shortlists`, `shortlist_items`, `generated_documents`
7. **Commercial & Operations**: `subscriptions`, `usage_records`, `audit_logs`, `background_jobs`

## Design Requirements
- UUID primary keys across all tables.
- Foreign key constraints with explicit cascade / set-null semantics.
- Separate date columns for `original_publication_date`, `advertised_update_date`, `first_discovered_date`, and `last_checked_date`.
- `JSONB` reserved for flexible source payloads, amenities, structured criteria, and audit metadata.
