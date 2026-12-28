import { describe, it, expect } from "vitest";
import {
  CreateClientSchema,
  CreateVerificationRecordSchema,
  SearchCriteriaSchema,
} from "../../packages/shared-validation/src/index";
import { buildComparisonSummary } from "../../packages/ai/src/index";
import type { PropertyRecord } from "../../packages/shared-types/src/index";

describe("Shared Zod Validation Schemas", () => {
  it("accepts a valid client creation payload", () => {
    const res = CreateClientSchema.safeParse({
      fullName: "Dr. Folake Adeyemi",
      email: "folake@example.com",
      requirementsSummary: "4-bed detached house in Gbagada",
      budgetMax: 120_000_000,
      preferredLocations: ["Gbagada"],
    });
    expect(res.success).toBe(true);
  });

  it("rejects verification records without notes", () => {
    const res = CreateVerificationRecordSchema.safeParse({
      newStatus: "confirmed_available",
      notes: "",
    });
    expect(res.success).toBe(false);
  });

  it("defaults currency to NGN and recencyMonths to 6 in SearchCriteriaSchema", () => {
    const res = SearchCriteriaSchema.safeParse({
      rawBrief: "3-bedroom terrace in Lekki Phase 1",
      transactionType: "sale",
      minBudget: null,
      maxBudget: 150_000_000,
      bedroomsMin: 3,
      bedroomsMax: null,
      bathroomsMin: null,
      toiletsMin: null,
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.currency).toBe("NGN");
      expect(res.data.recencyMonths).toBe(6);
    }
  });
});

describe("Comparison Summary Builder", () => {
  it("returns explicit missingInfo when no properties are passed", () => {
    const summary = buildComparisonSummary([]);
    expect(summary.missingInfo.length).toBeGreaterThan(0);
  });

  it("flags unknown publication dates and unverified titles", () => {
    const prop: PropertyRecord = {
      id: "cmp-1",
      organisationId: "org-1",
      title: "Test Listing",
      description: "Test",
      transactionType: "sale",
      askingPrice: null,
      currency: "NGN",
      locationArea: "Magodo",
      locationSubArea: null,
      city: "Lagos",
      state: "Lagos",
      address: null,
      propertyType: "detached_house",
      bedrooms: 4,
      bathrooms: 4,
      toilets: 5,
      amenities: [],
      condition: null,
      advertisedTitle: null,
      titleVerified: false,
      verificationStatus: "unconfirmed",
      dates: {
        originalPublicationDate: null,
        advertisedUpdateDate: null,
        firstDiscoveredDate: new Date().toISOString(),
        lastCheckedDate: new Date().toISOString(),
        publicationDateConfidence: "unknown",
      },
      sources: [],
      contacts: [],
      images: [],
      priceHistory: [],
      isDuplicateCandidate: false,
      canonicalPropertyId: null,
      isSponsored: false,
      origin: "advertised",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const summary = buildComparisonSummary([prop]);
    expect(summary.missingInfo.some((m) => m.includes("publication"))).toBe(true);
    expect(summary.missingInfo.some((m) => m.includes("asking price"))).toBe(true);
    expect(summary.recommendedVerificationSteps.some((s) => s.includes("legal verification"))).toBe(true);
  });
});
