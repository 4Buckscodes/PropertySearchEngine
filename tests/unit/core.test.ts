import { describe, it, expect } from "vitest";
import { parsePropertyBrief } from "../../packages/ai/src/index";
import { evaluatePropertyMatch, rankProperties } from "../../packages/matching/src/index";
import { detectDuplicatePair } from "../../packages/deduplication/src/index";
import { checkQuota } from "../../packages/billing/src/index";
import type { PropertyRecord } from "../../packages/shared-types/src/index";

const baseProperty = (overrides: Partial<PropertyRecord> = {}): PropertyRecord => ({
  id: "p1",
  organisationId: "org-1",
  title: "4-Bedroom Detached Duplex in Gbagada Phase 2",
  description: "Spacious detached house with parking, accessible roads, and good residential environment.",
  transactionType: "sale",
  askingPrice: 115_000_000,
  currency: "NGN",
  locationArea: "Gbagada",
  locationSubArea: "Phase 2",
  city: "Lagos",
  state: "Lagos",
  address: "Gbagada Phase 2, Lagos",
  propertyType: "detached_house",
  bedrooms: 4,
  bathrooms: 4,
  toilets: 5,
  amenities: ["parking", "accessible roads", "good residential environment"],
  condition: "Good",
  advertisedTitle: "Certificate of Occupancy (not independently verified)",
  titleVerified: false,
  verificationStatus: "confirmed_available",
  dates: {
    originalPublicationDate: new Date().toISOString(),
    advertisedUpdateDate: null,
    firstDiscoveredDate: new Date().toISOString(),
    lastCheckedDate: new Date().toISOString(),
    publicationDateConfidence: "known",
  },
  sources: [
    {
      id: "s1",
      sourceKey: "workspace_repository",
      sourceName: "Workspace",
      externalListingId: "GBG-001",
      originalUrl: "https://example.com/gbg-001",
      accessMethod: "manual_entry",
      advertisedPrice: 115_000_000,
      currency: "NGN",
      scrapedAt: new Date().toISOString(),
    },
  ],
  contacts: [],
  images: [],
  priceHistory: [],
  isDuplicateCandidate: false,
  canonicalPropertyId: null,
  isSponsored: false,
  origin: "advertised",
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
});

describe("AI Property Brief Parser", () => {
  it("extracts Lagos locations, budget range, property type, title, and exclusions accurately", () => {
    const brief =
      "I need a detached four-bedroom house in Gbagada or Magodo, Lagos. Budget is between ₦100 million and ₦120 million. I prefer a good residential environment, accessible roads, parking and a verified title. Exclude apartments and properties in Ajah.";
    const result = parsePropertyBrief(brief);

    expect(result.criteria.transactionType).toBe("sale");
    expect(result.criteria.minBudget).toBe(100_000_000);
    expect(result.criteria.maxBudget).toBe(120_000_000);
    expect(result.criteria.bedroomsMin).toBe(4);
    expect(result.criteria.propertyTypes).toContain("detached_house");
    expect(result.criteria.excludedPropertyTypes).toContain("apartment");
    expect(result.criteria.preferredLocations).toEqual(expect.arrayContaining(["Gbagada", "Magodo"]));
    expect(result.criteria.excludedLocations).toContain("Ajah");
    expect(result.criteria.titleRequirements).toContain("Verified Title");
  });

  it("does not invent budget when none is provided", () => {
    const result = parsePropertyBrief("Looking for a 3-bedroom terrace in Lekki.");
    expect(result.criteria.minBudget).toBeNull();
    expect(result.criteria.maxBudget).toBeNull();
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it("parses budget ranges without the word 'between'", () => {
    const result = parsePropertyBrief(
      "4-bed detached house in Gbagada budget 100m to 120m exclude Ajah"
    );
    expect(result.criteria.minBudget).toBe(100_000_000);
    expect(result.criteria.maxBudget).toBe(120_000_000);
    expect(result.criteria.excludedLocations).toContain("Ajah");
  });
});

describe("Hybrid Property Matching Engine", () => {
  it("hard-excludes properties in excluded locations regardless of score", () => {
    const { criteria } = parsePropertyBrief(
      "4-bedroom detached house in Gbagada, budget ₦100 million to ₦120 million. Exclude Ajah."
    );
    const ajahProp = baseProperty({ id: "p-ajah", locationArea: "Ajah", address: "Ajah, Lagos" });
    const match = evaluatePropertyMatch(ajahProp, criteria, "srch-1");
    expect(match.hardFilterFailed).toBe(true);
    expect(match.tier).toBe("excluded");
  });

  it("hard-excludes properties exceeding max budget", () => {
    const { criteria } = parsePropertyBrief(
      "4-bedroom detached house in Gbagada, budget up to ₦120 million."
    );
    const expensive = baseProperty({ id: "p-exp", askingPrice: 165_000_000 });
    const match = evaluatePropertyMatch(expensive, criteria, "srch-1");
    expect(match.hardFilterFailed).toBe(true);
    expect(match.tier).toBe("excluded");
  });

  it("ranks exact match above excluded listing and flags unknown dates", () => {
    const { criteria } = parsePropertyBrief(
      "4-bedroom detached house in Gbagada, budget between ₦100 million and ₦120 million. Exclude Ajah."
    );
    const good = baseProperty({ id: "p-good" });
    const unknownDate = baseProperty({
      id: "p-nodate",
      advertisedTitle: null,
      dates: {
        originalPublicationDate: null,
        advertisedUpdateDate: null,
        firstDiscoveredDate: new Date().toISOString(),
        lastCheckedDate: new Date().toISOString(),
        publicationDateConfidence: "unknown",
      },
    });
    const excluded = baseProperty({ id: "p-ex", locationArea: "Ajah" });

    const ranked = rankProperties([excluded, unknownDate, good], criteria, "srch-2");
    expect(ranked[0].propertyId).toBe("p-good");
    expect(ranked[ranked.length - 1].tier).toBe("excluded");
    expect(ranked[1].whatsMissing).toContain("Original publication date unknown");
  });
});

describe("Duplicate Detection", () => {
  it("flags high-confidence duplicate when external ID, area, type, price and bedrooms match", () => {
    const a = baseProperty({ id: "dup-a" });
    const b = baseProperty({ id: "dup-b" });
    const candidate = detectDuplicatePair(a, b);
    expect(candidate).not.toBeNull();
    expect(candidate?.confidence).toBe("high");
  });
});

describe("Billing Quota Enforcement", () => {
  it("blocks usage clearly when plan limit is reached", () => {
    const allowed = checkQuota("free", "searches", 9);
    expect(allowed.allowed).toBe(true);
    const blocked = checkQuota("free", "searches", 10);
    expect(blocked.allowed).toBe(false);
    expect(blocked.message).toContain("Free");
  });
});
