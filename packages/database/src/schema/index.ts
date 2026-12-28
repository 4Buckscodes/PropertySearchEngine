import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  integer,
  numeric,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const organisations = pgTable("organisations", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  type: text("type").notNull().default("personal"), // personal | agency | platform
  brandColor: text("brand_color"),
  logoUrl: text("logo_url"),
  subscriptionPlan: text("subscription_plan").notNull().default("free"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  fullName: text("full_name").notNull(),
  phone: text("phone"),
  emailVerified: boolean("email_verified").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const organisationMemberships = pgTable(
  "organisation_memberships",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("independent_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("org_user_unique_idx").on(table.organisationId, table.userId)]
);

export const organisationInvitations = pgTable("organisation_invitations", {
  id: uuid("id").defaultRandom().primaryKey(),
  organisationId: uuid("organisation_id")
    .notNull()
    .references(() => organisations.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  role: text("role").notNull().default("agency_agent"),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const clients = pgTable(
  "clients",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    assignedAgentId: uuid("assigned_agent_id")
      .notNull()
      .references(() => users.id),
    fullName: text("full_name").notNull(),
    email: text("email"),
    phone: text("phone"),
    referenceCode: text("reference_code").notNull(),
    requirementsSummary: text("requirements_summary").notNull(),
    budgetMin: numeric("budget_min", { precision: 18, scale: 2 }),
    budgetMax: numeric("budget_max", { precision: 18, scale: 2 }),
    currency: text("currency").notNull().default("NGN"),
    preferredLocations: jsonb("preferred_locations").$type<string[]>().default([]).notNull(),
    notes: text("notes").default("").notNull(),
    followUpDate: timestamp("follow_up_date", { withTimezone: true }),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("clients_org_idx").on(table.organisationId)]
);

export const searchRequests = pgTable(
  "search_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    clientId: uuid("client_id").references(() => clients.id, { onDelete: "set null" }),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id),
    rawBrief: text("raw_brief").notNull(),
    structuredCriteria: jsonb("structured_criteria").notNull(),
    status: text("status").notNull().default("draft"), // draft | queued | running | completed | failed | cancelled
    recencyMonths: integer("recency_months").notNull().default(6),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("search_requests_org_idx").on(table.organisationId)]
);

export const searchLocations = pgTable("search_locations", {
  id: uuid("id").defaultRandom().primaryKey(),
  searchRequestId: uuid("search_request_id")
    .notNull()
    .references(() => searchRequests.id, { onDelete: "cascade" }),
  locationName: text("location_name").notNull(),
  isExcluded: boolean("is_excluded").notNull().default(false),
});

export const sources = pgTable("sources", {
  id: uuid("id").defaultRandom().primaryKey(),
  sourceKey: text("source_key").notNull().unique(),
  sourceName: text("source_name").notNull(),
  accessMethod: text("access_method").notNull(),
  capabilities: jsonb("capabilities").notNull(),
  rateLimitPerMinute: integer("rate_limit_per_minute").notNull().default(10),
  healthStatus: text("health_status").notNull().default("awaiting_credentials"),
  lastSuccessfulRun: timestamp("last_successful_run", { withTimezone: true }),
  lastFailure: timestamp("last_failure", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const sourceRuns = pgTable("source_runs", {
  id: uuid("id").defaultRandom().primaryKey(),
  sourceId: uuid("source_id")
    .notNull()
    .references(() => sources.id, { onDelete: "cascade" }),
  searchRequestId: uuid("search_request_id").references(() => searchRequests.id, { onDelete: "set null" }),
  status: text("status").notNull().default("queued"),
  listingsFound: integer("listings_found").notNull().default(0),
  errorMessage: text("error_message"),
  startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const rawListings = pgTable("raw_listings", {
  id: uuid("id").defaultRandom().primaryKey(),
  sourceRunId: uuid("source_run_id")
    .notNull()
    .references(() => sourceRuns.id, { onDelete: "cascade" }),
  externalListingId: text("external_listing_id"),
  originalUrl: text("original_url").notNull(),
  payload: jsonb("payload").notNull(),
  discoveredAt: timestamp("discovered_at", { withTimezone: true }).defaultNow().notNull(),
});

export const properties = pgTable(
  "properties",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    canonicalPropertyId: uuid("canonical_property_id"),
    title: text("title").notNull(),
    description: text("description").notNull(),
    transactionType: text("transaction_type").notNull(),
    askingPrice: numeric("asking_price", { precision: 18, scale: 2 }),
    currency: text("currency").notNull().default("NGN"),
    locationArea: text("location_area").notNull(),
    locationSubArea: text("location_sub_area"),
    city: text("city").notNull().default("Lagos"),
    state: text("state").notNull().default("Lagos"),
    address: text("address"),
    propertyType: text("property_type").notNull(),
    bedrooms: integer("bedrooms"),
    bathrooms: integer("bathrooms"),
    toilets: integer("toilets"),
    amenities: jsonb("amenities").$type<string[]>().default([]).notNull(),
    condition: text("condition"),
    advertisedTitle: text("advertised_title"),
    titleVerified: boolean("title_verified").notNull().default(false),
    verificationStatus: text("verification_status").notNull().default("discovered"),
    originalPublicationDate: timestamp("original_publication_date", { withTimezone: true }),
    advertisedUpdateDate: timestamp("advertised_update_date", { withTimezone: true }),
    firstDiscoveredDate: timestamp("first_discovered_date", { withTimezone: true }).defaultNow().notNull(),
    lastCheckedDate: timestamp("last_checked_date", { withTimezone: true }).defaultNow().notNull(),
    isSponsored: boolean("is_sponsored").notNull().default(false),
    origin: text("origin").notNull().default("extracted"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("properties_org_idx").on(table.organisationId),
    index("properties_location_idx").on(table.locationArea, table.city),
    index("properties_status_idx").on(table.verificationStatus),
  ]
);

export const propertySources = pgTable("property_sources", {
  id: uuid("id").defaultRandom().primaryKey(),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  sourceKey: text("source_key").notNull(),
  sourceName: text("source_name").notNull(),
  externalListingId: text("external_listing_id"),
  originalUrl: text("original_url").notNull(),
  accessMethod: text("access_method").notNull(),
  advertisedPrice: numeric("advertised_price", { precision: 18, scale: 2 }),
  currency: text("currency").notNull().default("NGN"),
  rawPayload: jsonb("raw_payload"),
  scrapedAt: timestamp("scraped_at", { withTimezone: true }).defaultNow().notNull(),
});

export const propertyImages = pgTable("property_images", {
  id: uuid("id").defaultRandom().primaryKey(),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  sourceKey: text("source_key").notNull(),
  isPrimary: boolean("is_primary").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const propertyContacts = pgTable("property_contacts", {
  id: uuid("id").defaultRandom().primaryKey(),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  name: text("name"),
  agencyName: text("agency_name"),
  phone: text("phone"),
  email: text("email"),
  whatsapp: text("whatsapp"),
  origin: text("origin").notNull().default("advertised"),
});

export const propertyMatches = pgTable("property_matches", {
  id: uuid("id").defaultRandom().primaryKey(),
  searchRequestId: uuid("search_request_id")
    .notNull()
    .references(() => searchRequests.id, { onDelete: "cascade" }),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  score: integer("score").notNull(),
  tier: text("tier").notNull(),
  hardFilterFailed: boolean("hard_filter_failed").notNull().default(false),
  breakdown: jsonb("breakdown").notNull(),
  explanation: jsonb("explanation").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const verificationRecords = pgTable("verification_records", {
  id: uuid("id").defaultRandom().primaryKey(),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  organisationId: uuid("organisation_id")
    .notNull()
    .references(() => organisations.id, { onDelete: "cascade" }),
  recordedBy: uuid("recorded_by")
    .notNull()
    .references(() => users.id),
  previousStatus: text("previous_status").notNull(),
  newStatus: text("new_status").notNull(),
  contactPerson: text("contact_person"),
  contactMethod: text("contact_method"),
  contactDate: timestamp("contact_date", { withTimezone: true }),
  confirmedAskingPrice: numeric("confirmed_asking_price", { precision: 18, scale: 2 }),
  availabilityConfirmed: boolean("availability_confirmed"),
  inspectionDate: timestamp("inspection_date", { withTimezone: true }),
  titleInfoSupplied: text("title_info_supplied"),
  agentResponse: text("agent_response"),
  followUpDate: timestamp("follow_up_date", { withTimezone: true }),
  notes: text("notes").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const propertyStatusHistory = pgTable("property_status_history", {
  id: uuid("id").defaultRandom().primaryKey(),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  changedBy: uuid("changed_by").references(() => users.id),
  fromStatus: text("from_status").notNull(),
  toStatus: text("to_status").notNull(),
  reason: text("reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const propertyNotes = pgTable("property_notes", {
  id: uuid("id").defaultRandom().primaryKey(),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  authorId: uuid("author_id")
    .notNull()
    .references(() => users.id),
  content: text("content").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const savedProperties = pgTable("saved_properties", {
  id: uuid("id").defaultRandom().primaryKey(),
  organisationId: uuid("organisation_id")
    .notNull()
    .references(() => organisations.id, { onDelete: "cascade" }),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  clientId: uuid("client_id").references(() => clients.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const shortlists = pgTable("shortlists", {
  id: uuid("id").defaultRandom().primaryKey(),
  organisationId: uuid("organisation_id")
    .notNull()
    .references(() => organisations.id, { onDelete: "cascade" }),
  clientId: uuid("client_id")
    .notNull()
    .references(() => clients.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  referenceCode: text("reference_code").notNull(),
  searchRequirements: text("search_requirements").default("").notNull(),
  comparisonSummary: text("comparison_summary"),
  includeContacts: boolean("include_contacts").notNull().default(true),
  includeSourceLinks: boolean("include_source_links").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const shortlistItems = pgTable("shortlist_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  shortlistId: uuid("shortlist_id")
    .notNull()
    .references(() => shortlists.id, { onDelete: "cascade" }),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  sortOrder: integer("sort_order").notNull().default(0),
  agentNote: text("agent_note"),
});

export const generatedDocuments = pgTable("generated_documents", {
  id: uuid("id").defaultRandom().primaryKey(),
  organisationId: uuid("organisation_id")
    .notNull()
    .references(() => organisations.id, { onDelete: "cascade" }),
  shortlistId: uuid("shortlist_id").references(() => shortlists.id, { onDelete: "set null" }),
  docType: text("doc_type").notNull().default("shortlist_pdf"),
  storageKey: text("storage_key").notNull(),
  createdBy: uuid("created_by").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const subscriptions = pgTable("subscriptions", {
  id: uuid("id").defaultRandom().primaryKey(),
  organisationId: uuid("organisation_id")
    .notNull()
    .unique()
    .references(() => organisations.id, { onDelete: "cascade" }),
  plan: text("plan").notNull().default("free"),
  status: text("status").notNull().default("active"),
  billingInterval: text("billing_interval").notNull().default("monthly"),
  provider: text("provider").notNull().default("development"),
  providerCustomerId: text("provider_customer_id"),
  currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const usageRecords = pgTable("usage_records", {
  id: uuid("id").defaultRandom().primaryKey(),
  organisationId: uuid("organisation_id")
    .notNull()
    .references(() => organisations.id, { onDelete: "cascade" }),
  metric: text("metric").notNull(), // searches | ai_parses | pdf_exports
  quantity: integer("quantity").notNull().default(1),
  periodKey: text("period_key").notNull(), // e.g. 2026-12
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  organisationId: uuid("organisation_id")
    .notNull()
    .references(() => organisations.id, { onDelete: "cascade" }),
  userId: uuid("user_id").references(() => users.id),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  metadata: jsonb("metadata").default({}).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const backgroundJobs = pgTable("background_jobs", {
  id: uuid("id").defaultRandom().primaryKey(),
  organisationId: uuid("organisation_id").references(() => organisations.id, { onDelete: "cascade" }),
  jobType: text("job_type").notNull(),
  status: text("status").notNull().default("queued"), // queued | running | completed | failed | dead_letter
  attempts: integer("attempts").notNull().default(0),
  maxAttempts: integer("max_attempts").notNull().default(3),
  payload: jsonb("payload").default({}).notNull(),
  lastError: text("last_error"),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }).defaultNow().notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});
