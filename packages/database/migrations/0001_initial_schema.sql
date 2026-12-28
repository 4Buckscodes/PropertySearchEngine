-- ==========================================================================
-- Property Search Engine (PSE) — Abundance Abode Realty
-- Initial Neon PostgreSQL Migration (0001_initial_schema.sql)
-- Requires: PostgreSQL 15+ (pgcrypto / pgvector optional for semantic search)
-- ==========================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
-- Uncomment when enabling semantic vector matching on Neon:
-- CREATE EXTENSION IF NOT EXISTS "vector";

CREATE TABLE IF NOT EXISTS organisations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL DEFAULT 'personal',
  brand_color TEXT,
  logo_url TEXT,
  subscription_plan TEXT NOT NULL DEFAULT 'free',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  phone TEXT,
  email_verified BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS organisation_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'independent_agent',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organisation_id, user_id)
);

CREATE TABLE IF NOT EXISTS clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  assigned_agent_id UUID NOT NULL REFERENCES users(id),
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  reference_code TEXT NOT NULL,
  requirements_summary TEXT NOT NULL,
  budget_min NUMERIC(18,2),
  budget_max NUMERIC(18,2),
  currency TEXT NOT NULL DEFAULT 'NGN',
  preferred_locations JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes TEXT NOT NULL DEFAULT '',
  follow_up_date TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS clients_org_idx ON clients(organisation_id);

CREATE TABLE IF NOT EXISTS properties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  canonical_property_id UUID,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  transaction_type TEXT NOT NULL,
  asking_price NUMERIC(18,2),
  currency TEXT NOT NULL DEFAULT 'NGN',
  location_area TEXT NOT NULL,
  location_sub_area TEXT,
  city TEXT NOT NULL DEFAULT 'Lagos',
  state TEXT NOT NULL DEFAULT 'Lagos',
  address TEXT,
  property_type TEXT NOT NULL,
  bedrooms INTEGER,
  bathrooms INTEGER,
  toilets INTEGER,
  amenities JSONB NOT NULL DEFAULT '[]'::jsonb,
  condition TEXT,
  advertised_title TEXT,
  title_verified BOOLEAN NOT NULL DEFAULT false,
  verification_status TEXT NOT NULL DEFAULT 'discovered',
  original_publication_date TIMESTAMPTZ,
  advertised_update_date TIMESTAMPTZ,
  first_discovered_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_checked_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_sponsored BOOLEAN NOT NULL DEFAULT false,
  origin TEXT NOT NULL DEFAULT 'extracted',
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS properties_org_idx ON properties(organisation_id);
CREATE INDEX IF NOT EXISTS properties_location_idx ON properties(location_area, city);
CREATE INDEX IF NOT EXISTS properties_status_idx ON properties(verification_status);

-- Row-Level Security (RLS) policy template for multi-tenant isolation:
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
-- Application sets `SET LOCAL app.current_organisation_id = '<uuid>';` per request transaction.
