export type UserRole =
  | "independent_agent"
  | "agency_admin"
  | "agency_agent"
  | "property_researcher"
  | "platform_admin"
  | "developer_partner";

export type TransactionType = "sale" | "rent" | "shortlet" | "lease" | "joint_venture";

export type CurrencyCode = "NGN" | "USD" | "GBP";

export type PropertyType =
  | "detached_house"
  | "semi_detached_house"
  | "terrace_house"
  | "duplex"
  | "bungalow"
  | "apartment"
  | "flat"
  | "penthouse"
  | "maisonette"
  | "land"
  | "commercial_office"
  | "commercial_retail"
  | "warehouse"
  | "shortlet_apartment"
  | "mixed_use";

export type VerificationStatus =
  | "discovered"
  | "advertised_online"
  | "unconfirmed"
  | "contacted"
  | "confirmed_available"
  | "inspection_pending"
  | "inspection_completed"
  | "under_negotiation"
  | "reserved"
  | "sold"
  | "unavailable"
  | "rejected"
  | "archived";

export type EvidenceOrigin =
  | "advertised"
  | "extracted"
  | "ai_inferred"
  | "agent_supplied"
  | "independently_verified";

export type MatchTier =
  | "exact_match"
  | "strong_match"
  | "close_alternative"
  | "conditional_lead"
  | "excluded";

export type DuplicateConfidence = "high" | "medium" | "low";

export type SubscriptionPlan = "free" | "professional" | "agency" | "enterprise";

export type SearchRecencyMonths = 6 | 12 | 18 | 24 | 0; // 0 = all permitted

export interface Organisation {
  id: string;
  name: string;
  slug: string;
  type: "personal" | "agency" | "platform";
  brandColor?: string | null;
  logoUrl?: string | null;
  subscriptionPlan: SubscriptionPlan;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  organisationId: string;
  phone?: string | null;
  agencyName?: string | null;
  createdAt: string;
}

export interface SearchCriteria {
  rawBrief: string;
  transactionType: TransactionType | null;
  minBudget: number | null;
  maxBudget: number | null;
  currency: CurrencyCode;
  propertyTypes: PropertyType[];
  excludedPropertyTypes: PropertyType[];
  bedroomsMin: number | null;
  bedroomsMax: number | null;
  bathroomsMin: number | null;
  toiletsMin: number | null;
  preferredLocations: string[];
  excludedLocations: string[];
  requiredFeatures: string[];
  preferredFeatures: string[];
  titleRequirements: string[];
  otherConstraints: string[];
  recencyMonths: SearchRecencyMonths;
}

export interface PropertyDateIntelligence {
  originalPublicationDate: string | null; // null = unknown
  advertisedUpdateDate: string | null;
  firstDiscoveredDate: string;
  lastCheckedDate: string;
  publicationDateConfidence: "known" | "estimated" | "unknown";
}

export interface PropertySourceProvenance {
  id: string;
  sourceKey: string;
  sourceName: string;
  externalListingId: string | null;
  originalUrl: string;
  accessMethod: "official_api" | "licensed_search_api" | "authorised_api" | "permitted_public_extraction" | "manual_entry";
  advertisedPrice: number | null;
  currency: CurrencyCode;
  rawPayload?: Record<string, unknown>;
  scrapedAt: string;
}

export interface PropertyContact {
  id: string;
  name: string | null;
  agencyName: string | null;
  phone: string | null;
  email: string | null;
  whatsapp: string | null;
  origin: EvidenceOrigin;
}

export interface PropertyRecord {
  id: string;
  organisationId: string;
  title: string;
  description: string;
  transactionType: TransactionType;
  askingPrice: number | null;
  currency: CurrencyCode;
  locationArea: string;
  locationSubArea: string | null;
  city: string;
  state: string;
  address: string | null;
  propertyType: PropertyType;
  bedrooms: number | null;
  bathrooms: number | null;
  toilets: number | null;
  amenities: string[];
  condition: string | null;
  advertisedTitle: string | null; // e.g. "Certificate of Occupancy (not independently verified)"
  titleVerified: boolean;
  verificationStatus: VerificationStatus;
  dates: PropertyDateIntelligence;
  sources: PropertySourceProvenance[];
  contacts: PropertyContact[];
  images: string[];
  priceHistory: Array<{ price: number; currency: CurrencyCode; observedAt: string; sourceKey: string }>;
  isDuplicateCandidate: boolean;
  canonicalPropertyId: string | null;
  isSponsored: boolean;
  origin: EvidenceOrigin;
  createdAt: string;
  updatedAt: string;
}

export interface MatchScoreBreakdown {
  location: number;       // max 25
  budget: number;         // max 25
  propertyType: number;   // max 15
  specifications: number; // max 15
  features: number;       // max 10
  title: number;          // max 5
  freshness: number;      // max 5
}

export interface PropertyMatchResult {
  propertyId: string;
  searchId: string;
  score: number; // 0 - 100
  tier: MatchTier;
  hardFilterFailed: boolean;
  hardFilterReasons: string[];
  breakdown: MatchScoreBreakdown;
  whyItMatches: string[];
  whatsMissing: string[];
  whatDiffers: string[];
  mustVerify: string[];
}

export interface VerificationRecord {
  id: string;
  propertyId: string;
  organisationId: string;
  recordedBy: string;
  previousStatus: VerificationStatus;
  newStatus: VerificationStatus;
  contactPerson: string | null;
  contactMethod: "phone" | "whatsapp" | "email" | "in_person" | "inspection" | "other" | null;
  contactDate: string | null;
  confirmedAskingPrice: number | null;
  availabilityConfirmed: boolean | null;
  inspectionDate: string | null;
  titleInfoSupplied: string | null;
  agentResponse: string | null;
  followUpDate: string | null;
  notes: string;
  createdAt: string;
}

export interface ClientRecord {
  id: string;
  organisationId: string;
  assignedAgentId: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  referenceCode: string;
  requirementsSummary: string;
  budgetMin: number | null;
  budgetMax: number | null;
  currency: CurrencyCode;
  preferredLocations: string[];
  notes: string;
  followUpDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ShortlistRecord {
  id: string;
  organisationId: string;
  clientId: string;
  title: string;
  referenceCode: string;
  searchRequirements: string;
  comparisonSummary: string | null;
  propertyIds: string[];
  itemNotes: Record<string, string>;
  includeContacts: boolean;
  includeSourceLinks: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SourceHealth {
  sourceKey: string;
  sourceName: string;
  accessMethod: "official_api" | "licensed_search_api" | "authorised_api" | "permitted_public_extraction" | "manual_entry";
  status: "healthy" | "degraded" | "awaiting_credentials" | "offline";
  lastSuccessfulRun: string | null;
  lastFailure: string | null;
  rateLimitPerMinute: number;
  extractionCoveragePct: number;
  notes: string;
  capabilities: {
    search: boolean;
    extract: boolean;
    images: boolean;
    publicationDate: boolean;
    contactDetails: boolean;
  };
}

export interface AuditLogEntry {
  id: string;
  organisationId: string;
  userId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface PlanEntitlements {
  plan: SubscriptionPlan;
  label: string;
  monthlyPriceNgn: number;
  annualPriceNgn: number;
  maxSeats: number;
  monthlySearches: number;
  monthlyAiParses: number;
  monthlyPdfExports: number;
  features: {
    aiBriefParsing: boolean;
    propertyComparison: boolean;
    brandedPdfReports: boolean;
    teamWorkspace: boolean;
    apiAccess: boolean;
    customSourceAdapters: boolean;
  };
}
