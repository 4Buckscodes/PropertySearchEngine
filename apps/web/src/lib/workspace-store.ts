import type {
  AuditLogEntry,
  ClientRecord,
  Organisation,
  PropertyRecord,
  SearchCriteria,
  ShortlistRecord,
  UserProfile,
  VerificationRecord,
} from "@pse/shared-types";

export interface SavedSearchRecord {
  id: string;
  organisationId: string;
  clientId: string | null;
  criteria: SearchCriteria;
  status: "draft" | "completed";
  resultCount: number;
  createdAt: string;
}

export interface WorkspaceState {
  organisation: Organisation;
  currentUser: UserProfile;
  properties: PropertyRecord[];
  clients: ClientRecord[];
  searches: SavedSearchRecord[];
  verificationRecords: VerificationRecord[];
  shortlists: ShortlistRecord[];
  savedPropertyIds: string[];
  auditLogs: AuditLogEntry[];
  usage: {
    searches: number;
    aiParses: number;
    pdfExports: number;
  };
}

const DEFAULT_ORG_ID = "org-abundance-abode";
const DEFAULT_USER_ID = "usr-lead-agent";

function createInitialState(): WorkspaceState {
  const now = new Date().toISOString();
  const daysAgo = (days: number) =>
    new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  const properties: PropertyRecord[] = [
    {
      id: "prop-gbagada-001",
      organisationId: DEFAULT_ORG_ID,
      title: "4-Bedroom Detached Duplex in Gbagada Phase 2",
      description:
        "Well-maintained 4-bedroom detached house with ample parking for 4 cars, accessible roads, good residential environment, fitted kitchen, and boys quarters in Gbagada Phase 2.",
      transactionType: "sale",
      askingPrice: 115_000_000,
      currency: "NGN",
      locationArea: "Gbagada",
      locationSubArea: "Phase 2",
      city: "Lagos",
      state: "Lagos",
      address: "Ifako/Gbagada Phase 2, Lagos (exact street withheld until verification)",
      propertyType: "detached_house",
      bedrooms: 4,
      bathrooms: 4,
      toilets: 5,
      amenities: ["parking", "accessible roads", "good residential environment", "gated estate", "bq", "security"],
      condition: "Good / Move-in ready",
      advertisedTitle: "Certificate of Occupancy (not independently verified)",
      titleVerified: false,
      verificationStatus: "confirmed_available",
      dates: {
        originalPublicationDate: daysAgo(24),
        advertisedUpdateDate: daysAgo(5),
        firstDiscoveredDate: daysAgo(12),
        lastCheckedDate: daysAgo(1),
        publicationDateConfidence: "known",
      },
      sources: [
        {
          id: "src-1",
          sourceKey: "workspace_repository",
          sourceName: "Abundance Abode Workspace Database",
          externalListingId: "GBG-2026-041",
          originalUrl: "https://abundanceaboderealty.example/listings/gbg-2026-041",
          accessMethod: "manual_entry",
          advertisedPrice: 115_000_000,
          currency: "NGN",
          scrapedAt: daysAgo(12),
        },
      ],
      contacts: [
        {
          id: "ct-1",
          name: "Adebayo Ogunleye",
          agencyName: "Mainland Prime Realty (Dev Fixture)",
          phone: "+234 800 000 0101",
          email: "adebayo@example.com",
          whatsapp: "+234 800 000 0101",
          origin: "agent_supplied",
        },
      ],
      images: [],
      priceHistory: [
        { price: 120_000_000, currency: "NGN", observedAt: daysAgo(30), sourceKey: "workspace_repository" },
        { price: 115_000_000, currency: "NGN", observedAt: daysAgo(5), sourceKey: "workspace_repository" },
      ],
      isDuplicateCandidate: false,
      canonicalPropertyId: null,
      isSponsored: false,
      origin: "agent_supplied",
      createdAt: daysAgo(12),
      updatedAt: daysAgo(1),
    },
    {
      id: "prop-magodo-002",
      organisationId: DEFAULT_ORG_ID,
      title: "4-Bedroom Detached House — Magodo GRA Phase 2",
      description:
        "Modern 4-bedroom detached residence in a serene gated estate in Magodo GRA Phase 2 with parking, accessible roads, CCTV, borehole and water treatment plant.",
      transactionType: "sale",
      askingPrice: 118_000_000,
      currency: "NGN",
      locationArea: "Magodo",
      locationSubArea: "GRA Phase 2",
      city: "Lagos",
      state: "Lagos",
      address: "Magodo GRA Phase 2, Shangisha, Lagos",
      propertyType: "detached_house",
      bedrooms: 4,
      bathrooms: 4,
      toilets: 5,
      amenities: ["parking", "accessible roads", "gated estate", "cctv", "borehole", "water treatment", "good residential environment"],
      condition: "Newly renovated",
      advertisedTitle: "Governor's Consent (agent claim — pending legal search)",
      titleVerified: false,
      verificationStatus: "advertised_online",
      dates: {
        originalPublicationDate: daysAgo(40),
        advertisedUpdateDate: daysAgo(10),
        firstDiscoveredDate: daysAgo(18),
        lastCheckedDate: daysAgo(2),
        publicationDateConfidence: "known",
      },
      sources: [
        {
          id: "src-2",
          sourceKey: "workspace_repository",
          sourceName: "Abundance Abode Workspace Database",
          externalListingId: "MGD-2026-118",
          originalUrl: "https://abundanceaboderealty.example/listings/mgd-2026-118",
          accessMethod: "manual_entry",
          advertisedPrice: 118_000_000,
          currency: "NGN",
          scrapedAt: daysAgo(18),
        },
      ],
      contacts: [
        {
          id: "ct-2",
          name: "Chidinma Eze",
          agencyName: "Shangisha Properties Ltd (Dev Fixture)",
          phone: "+234 800 000 0202",
          email: "chidinma@example.com",
          whatsapp: "+234 800 000 0202",
          origin: "advertised",
        },
      ],
      images: [],
      priceHistory: [
        { price: 118_000_000, currency: "NGN", observedAt: daysAgo(40), sourceKey: "workspace_repository" },
      ],
      isDuplicateCandidate: false,
      canonicalPropertyId: null,
      isSponsored: false,
      origin: "advertised",
      createdAt: daysAgo(18),
      updatedAt: daysAgo(2),
    },
    {
      id: "prop-gbagada-003",
      organisationId: DEFAULT_ORG_ID,
      title: "4-Bedroom Semi-Detached Duplex in Gbagada",
      description:
        "Spacious 4-bedroom semi-detached house near Gbagada Expressway with parking for 3 vehicles and security.",
      transactionType: "sale",
      askingPrice: 105_000_000,
      currency: "NGN",
      locationArea: "Gbagada",
      locationSubArea: "Medina Estate",
      city: "Lagos",
      state: "Lagos",
      address: "Medina Estate, Gbagada, Lagos",
      propertyType: "semi_detached_house",
      bedrooms: 4,
      bathrooms: 4,
      toilets: 5,
      amenities: ["parking", "security", "gated estate"],
      condition: "Fair / Requires minor updates",
      advertisedTitle: null, // Unknown title status
      titleVerified: false,
      verificationStatus: "unconfirmed",
      dates: {
        originalPublicationDate: null, // Unknown publication date
        advertisedUpdateDate: null,
        firstDiscoveredDate: daysAgo(15),
        lastCheckedDate: daysAgo(8),
        publicationDateConfidence: "unknown",
      },
      sources: [
        {
          id: "src-3",
          sourceKey: "workspace_repository",
          sourceName: "Abundance Abode Workspace Database",
          externalListingId: "GBG-2026-088",
          originalUrl: "https://abundanceaboderealty.example/listings/gbg-2026-088",
          accessMethod: "manual_entry",
          advertisedPrice: 105_000_000,
          currency: "NGN",
          scrapedAt: daysAgo(15),
        },
      ],
      contacts: [],
      images: [],
      priceHistory: [],
      isDuplicateCandidate: false,
      canonicalPropertyId: null,
      isSponsored: false,
      origin: "extracted",
      createdAt: daysAgo(15),
      updatedAt: daysAgo(8),
    },
    {
      id: "prop-ajah-004",
      organisationId: DEFAULT_ORG_ID,
      title: "4-Bedroom Detached Duplex in Ajah",
      description: "Contemporary 4-bedroom detached duplex in Ajah with parking and swimming pool.",
      transactionType: "sale",
      askingPrice: 110_000_000,
      currency: "NGN",
      locationArea: "Ajah",
      locationSubArea: "Thomas Estate",
      city: "Lagos",
      state: "Lagos",
      address: "Thomas Estate, Ajah, Lagos",
      propertyType: "detached_house",
      bedrooms: 4,
      bathrooms: 4,
      toilets: 5,
      amenities: ["parking", "swimming pool", "security"],
      condition: "New build",
      advertisedTitle: "Governor's Consent (not independently verified)",
      titleVerified: false,
      verificationStatus: "advertised_online",
      dates: {
        originalPublicationDate: daysAgo(10),
        advertisedUpdateDate: daysAgo(4),
        firstDiscoveredDate: daysAgo(7),
        lastCheckedDate: daysAgo(2),
        publicationDateConfidence: "known",
      },
      sources: [
        {
          id: "src-4",
          sourceKey: "workspace_repository",
          sourceName: "Abundance Abode Workspace Database",
          externalListingId: "AJH-2026-019",
          originalUrl: "https://abundanceaboderealty.example/listings/ajh-2026-019",
          accessMethod: "manual_entry",
          advertisedPrice: 110_000_000,
          currency: "NGN",
          scrapedAt: daysAgo(7),
        },
      ],
      contacts: [],
      images: [],
      priceHistory: [],
      isDuplicateCandidate: false,
      canonicalPropertyId: null,
      isSponsored: false,
      origin: "advertised",
      createdAt: daysAgo(7),
      updatedAt: daysAgo(2),
    },
    {
      id: "prop-lekki-005",
      organisationId: DEFAULT_ORG_ID,
      title: "3-Bedroom Terrace Duplex in Lekki Phase 1",
      description: "Serviced 3-bedroom terrace duplex in Lekki Phase 1 with 24/7 power, parking, and security.",
      transactionType: "sale",
      askingPrice: 165_000_000,
      currency: "NGN",
      locationArea: "Lekki",
      locationSubArea: "Phase 1",
      city: "Lagos",
      state: "Lagos",
      address: "Off Admiralty Way, Lekki Phase 1, Lagos",
      propertyType: "terrace_house",
      bedrooms: 3,
      bathrooms: 3,
      toilets: 4,
      amenities: ["parking", "serviced", "24/7 power", "security", "gated estate"],
      condition: "New build",
      advertisedTitle: "Governor's Consent (not independently verified)",
      titleVerified: false,
      verificationStatus: "inspection_pending",
      dates: {
        originalPublicationDate: daysAgo(14),
        advertisedUpdateDate: daysAgo(3),
        firstDiscoveredDate: daysAgo(10),
        lastCheckedDate: daysAgo(1),
        publicationDateConfidence: "known",
      },
      sources: [
        {
          id: "src-5",
          sourceKey: "workspace_repository",
          sourceName: "Abundance Abode Workspace Database",
          externalListingId: "LEK-2026-205",
          originalUrl: "https://abundanceaboderealty.example/listings/lek-2026-205",
          accessMethod: "manual_entry",
          advertisedPrice: 165_000_000,
          currency: "NGN",
          scrapedAt: daysAgo(10),
        },
      ],
      contacts: [],
      images: [],
      priceHistory: [],
      isDuplicateCandidate: false,
      canonicalPropertyId: null,
      isSponsored: false,
      origin: "advertised",
      createdAt: daysAgo(10),
      updatedAt: daysAgo(1),
    },
    {
      id: "prop-ikeja-006",
      organisationId: DEFAULT_ORG_ID,
      title: "Commercial Office Space in Ikeja GRA",
      description: "Grade-B open-plan commercial office space in Ikeja GRA with generator, parking, and security.",
      transactionType: "rent",
      askingPrice: 18_000_000,
      currency: "NGN",
      locationArea: "Ikeja",
      locationSubArea: "GRA",
      city: "Lagos",
      state: "Lagos",
      address: "Ikeja GRA, Lagos",
      propertyType: "commercial_office",
      bedrooms: null,
      bathrooms: 2,
      toilets: 4,
      amenities: ["parking", "generator", "security", "accessible roads"],
      condition: "Good",
      advertisedTitle: "Leasehold",
      titleVerified: false,
      verificationStatus: "discovered",
      dates: {
        originalPublicationDate: daysAgo(50),
        advertisedUpdateDate: null,
        firstDiscoveredDate: daysAgo(20),
        lastCheckedDate: daysAgo(6),
        publicationDateConfidence: "known",
      },
      sources: [
        {
          id: "src-6",
          sourceKey: "workspace_repository",
          sourceName: "Abundance Abode Workspace Database",
          externalListingId: "IKJ-2026-077",
          originalUrl: "https://abundanceaboderealty.example/listings/ikj-2026-077",
          accessMethod: "manual_entry",
          advertisedPrice: 18_000_000,
          currency: "NGN",
          scrapedAt: daysAgo(20),
        },
      ],
      contacts: [],
      images: [],
      priceHistory: [],
      isDuplicateCandidate: false,
      canonicalPropertyId: null,
      isSponsored: false,
      origin: "extracted",
      createdAt: daysAgo(20),
      updatedAt: daysAgo(6),
    },
  ];

  const clients: ClientRecord[] = [
    {
      id: "cli-001",
      organisationId: DEFAULT_ORG_ID,
      assignedAgentId: DEFAULT_USER_ID,
      fullName: "Dr. Folake Adeyemi",
      email: "folake.adeyemi@example.com",
      phone: "+234 800 000 1001",
      referenceCode: "AAR-CL-2026-001",
      requirementsSummary:
        "4-bedroom detached house in Gbagada or Magodo, Lagos. Budget ₦100M–₦120M. Verified title preferred. Exclude apartments and Ajah.",
      budgetMin: 100_000_000,
      budgetMax: 120_000_000,
      currency: "NGN",
      preferredLocations: ["Gbagada", "Magodo"],
      notes: "Prefers weekend physical inspections. Solicitor ready for title search.",
      followUpDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      createdAt: daysAgo(14),
      updatedAt: daysAgo(1),
    },
    {
      id: "cli-002",
      organisationId: DEFAULT_ORG_ID,
      assignedAgentId: DEFAULT_USER_ID,
      fullName: "Tunde Bakare Holdings",
      email: "acquisitions@example.com",
      phone: "+234 800 000 1002",
      referenceCode: "AAR-CL-2026-002",
      requirementsSummary: "3-bedroom terrace duplex in Lekki Phase 1 for investment rental yield.",
      budgetMin: 140_000_000,
      budgetMax: 180_000_000,
      currency: "NGN",
      preferredLocations: ["Lekki"],
      notes: "Requesting comparative rental yields before inspection.",
      followUpDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
      createdAt: daysAgo(9),
      updatedAt: daysAgo(2),
    },
  ];

  const verificationRecords: VerificationRecord[] = [
    {
      id: "ver-001",
      propertyId: "prop-gbagada-001",
      organisationId: DEFAULT_ORG_ID,
      recordedBy: DEFAULT_USER_ID,
      previousStatus: "advertised_online",
      newStatus: "confirmed_available",
      contactPerson: "Adebayo Ogunleye",
      contactMethod: "phone",
      contactDate: daysAgo(1),
      confirmedAskingPrice: 115_000_000,
      availabilityConfirmed: true,
      inspectionDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      titleInfoSupplied: "Agent states Certificate of Occupancy is available for sighting upon inspection.",
      agentResponse: "Property is vacant and available for inspection with 24 hours notice.",
      followUpDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      notes: "Price confirmed revised from ₦120M to ₦115M. Title NOT yet legally verified.",
      createdAt: daysAgo(1),
    },
  ];

  const shortlists: ShortlistRecord[] = [
    {
      id: "sl-001",
      organisationId: DEFAULT_ORG_ID,
      clientId: "cli-001",
      title: "Gbagada & Magodo 4-Bed Detached Shortlist",
      referenceCode: "AAR-SL-2026-001",
      searchRequirements: "4-bedroom detached house in Gbagada or Magodo, ₦100M–₦120M, verified title preferred.",
      comparisonSummary:
        "One listing (Gbagada Phase 2) has agent-confirmed availability and a recent ₦5M price reduction. Magodo GRA Phase 2 remains advertised online pending confirmation.",
      propertyIds: ["prop-gbagada-001", "prop-magodo-002"],
      itemNotes: {
        "prop-gbagada-001": "Strongest immediate lead; inspection pending weekend availability.",
        "prop-magodo-002": "Verify Governor's Consent and current asking price before viewing.",
      },
      includeContacts: true,
      includeSourceLinks: true,
      createdAt: daysAgo(2),
      updatedAt: daysAgo(1),
    },
  ];

  return {
    organisation: {
      id: DEFAULT_ORG_ID,
      name: "Abundance Abode Realty",
      slug: "abundance-abode-realty",
      type: "agency",
      brandColor: "#184b36",
      subscriptionPlan: "agency",
      createdAt: daysAgo(60),
      updatedAt: now,
    },
    currentUser: {
      id: DEFAULT_USER_ID,
      email: "agent@abundanceaboderealty.com",
      fullName: "Principal Agent (Workspace)",
      role: "agency_admin",
      organisationId: DEFAULT_ORG_ID,
      agencyName: "Abundance Abode Realty",
      createdAt: daysAgo(60),
    },
    properties,
    clients,
    searches: [],
    verificationRecords,
    shortlists,
    savedPropertyIds: ["prop-gbagada-001", "prop-magodo-002"],
    auditLogs: [
      {
        id: "aud-001",
        organisationId: DEFAULT_ORG_ID,
        userId: DEFAULT_USER_ID,
        action: "verification.recorded",
        entityType: "property",
        entityId: "prop-gbagada-001",
        metadata: { newStatus: "confirmed_available" },
        createdAt: daysAgo(1),
      },
    ],
    usage: {
      searches: 4,
      aiParses: 7,
      pdfExports: 1,
    },
  };
}

const globalForStore = globalThis as unknown as { __pseStore?: WorkspaceState };

export function getWorkspaceState(): WorkspaceState {
  if (!globalForStore.__pseStore) {
    globalForStore.__pseStore = createInitialState();
  }
  return globalForStore.__pseStore;
}
