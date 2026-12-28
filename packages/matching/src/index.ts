import type {
  MatchScoreBreakdown,
  MatchTier,
  PropertyMatchResult,
  PropertyRecord,
  SearchCriteria,
} from "@pse/shared-types";

function normalize(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function monthsSince(isoDate: string | null): number | null {
  if (!isoDate) return null;
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return null;
  const diffMs = Date.now() - parsed;
  return diffMs / (1000 * 60 * 60 * 24 * 30.4375);
}

/**
 * Deterministic hybrid matching engine.
 * Hard filters run BEFORE scoring and cannot be overridden by any AI score.
 * Weights: Location 25, Budget 25, Property Type 15, Specifications 15,
 *          Features 10, Advertised Title 5, Freshness 5.
 */
export function evaluatePropertyMatch(
  property: PropertyRecord,
  criteria: SearchCriteria,
  searchId: string
): PropertyMatchResult {
  const hardFilterReasons: string[] = [];
  const whyItMatches: string[] = [];
  const whatsMissing: string[] = [];
  const whatDiffers: string[] = [];
  const mustVerify: string[] = [];

  const propertyLocText = normalize(
    [property.locationArea, property.locationSubArea ?? "", property.city, property.state, property.address ?? ""].join(" ")
  );

  // --- HARD FILTERS ---
  // 1. Excluded locations
  for (const excluded of criteria.excludedLocations) {
    const exNorm = normalize(excluded);
    if (exNorm && propertyLocText.includes(exNorm)) {
      hardFilterReasons.push(`Located in excluded area: ${excluded}`);
    }
  }

  // 2. Excluded property types
  if (criteria.excludedPropertyTypes.includes(property.propertyType)) {
    hardFilterReasons.push(`Excluded property type: ${property.propertyType.replace(/_/g, " ")}`);
  }

  // 3. Transaction type
  if (criteria.transactionType && property.transactionType !== criteria.transactionType) {
    hardFilterReasons.push(
      `Transaction type mismatch (expected ${criteria.transactionType}, advertised ${property.transactionType})`
    );
  }

  // 4. Hard maximum budget (only if currency matches and price is known)
  if (
    criteria.maxBudget !== null &&
    property.askingPrice !== null &&
    property.currency === criteria.currency &&
    property.askingPrice > criteria.maxBudget
  ) {
    hardFilterReasons.push(
      `Asking price (${property.currency} ${property.askingPrice.toLocaleString()}) exceeds max budget (${criteria.currency} ${criteria.maxBudget.toLocaleString()})`
    );
  }

  // 5. Hard minimum bedroom count (when explicitly required)
  if (
    criteria.bedroomsMin !== null &&
    property.bedrooms !== null &&
    property.bedrooms < criteria.bedroomsMin
  ) {
    hardFilterReasons.push(
      `Bedrooms (${property.bedrooms}) below required minimum (${criteria.bedroomsMin})`
    );
  }

  // --- SCORING ---
  const breakdown: MatchScoreBreakdown = {
    location: 0,
    budget: 0,
    propertyType: 0,
    specifications: 0,
    features: 0,
    title: 0,
    freshness: 0,
  };

  // 1. Location (25)
  if (criteria.preferredLocations.length === 0) {
    breakdown.location = 20;
    whyItMatches.push("No location restriction specified");
  } else {
    const matchedLoc = criteria.preferredLocations.find((loc) =>
      propertyLocText.includes(normalize(loc))
    );
    if (matchedLoc) {
      breakdown.location = 25;
      whyItMatches.push(`Matches preferred location: ${matchedLoc}`);
    } else {
      breakdown.location = 5;
      whatDiffers.push(`Outside preferred locations (${criteria.preferredLocations.join(", ")})`);
    }
  }

  // 2. Budget (25)
  if (property.askingPrice === null) {
    breakdown.budget = 8;
    whatsMissing.push("Asking price not disclosed");
    mustVerify.push("Confirm current asking price directly with listing agent");
  } else if (criteria.minBudget === null && criteria.maxBudget === null) {
    breakdown.budget = 20;
  } else if (property.currency !== criteria.currency) {
    breakdown.budget = 5;
    whatDiffers.push(`Currency mismatch (${property.currency} vs requested ${criteria.currency})`);
  } else {
    const withinMin = criteria.minBudget === null || property.askingPrice >= criteria.minBudget;
    const withinMax = criteria.maxBudget === null || property.askingPrice <= criteria.maxBudget;
    if (withinMin && withinMax) {
      breakdown.budget = 25;
      whyItMatches.push(`Asking price within target budget (${property.currency} ${property.askingPrice.toLocaleString()})`);
    } else if (!withinMin && criteria.minBudget !== null && property.askingPrice >= criteria.minBudget * 0.85) {
      breakdown.budget = 18;
      whyItMatches.push("Asking price slightly below target range (potential value option)");
    } else if (criteria.maxBudget !== null && property.askingPrice <= criteria.maxBudget * 1.1) {
      breakdown.budget = 12;
      whatDiffers.push("Asking price slightly above target budget");
    } else {
      breakdown.budget = 0;
      whatDiffers.push("Asking price outside target budget");
    }
  }

  // 3. Property type (15)
  if (criteria.propertyTypes.length === 0) {
    breakdown.propertyType = 12;
  } else if (criteria.propertyTypes.includes(property.propertyType)) {
    breakdown.propertyType = 15;
    whyItMatches.push(`Exact property type: ${property.propertyType.replace(/_/g, " ")}`);
  } else {
    breakdown.propertyType = 3;
    whatDiffers.push(`Different property type (${property.propertyType.replace(/_/g, " ")})`);
  }

  // 4. Specifications (15)
  let specScore = 0;
  let specChecks = 0;
  if (criteria.bedroomsMin !== null) {
    specChecks++;
    if (property.bedrooms === null) {
      whatsMissing.push("Bedroom count not disclosed");
    } else if (property.bedrooms >= criteria.bedroomsMin) {
      specScore++;
      whyItMatches.push(`${property.bedrooms} bedrooms meets requirement`);
    }
  }
  if (criteria.bathroomsMin !== null) {
    specChecks++;
    if (property.bathrooms === null) {
      whatsMissing.push("Bathroom count not disclosed");
    } else if (property.bathrooms >= criteria.bathroomsMin) {
      specScore++;
    } else {
      whatDiffers.push(`${property.bathrooms} bathrooms (requested ${criteria.bathroomsMin}+)`);
    }
  }
  if (criteria.toiletsMin !== null) {
    specChecks++;
    if (property.toilets === null) {
      whatsMissing.push("Toilet count not disclosed");
    } else if (property.toilets >= criteria.toiletsMin) {
      specScore++;
    }
  }
  breakdown.specifications = specChecks === 0 ? 12 : Math.round((specScore / specChecks) * 15);

  // 5. Features (10)
  const allRequestedFeatures = [...criteria.requiredFeatures, ...criteria.preferredFeatures];
  const amenitiesNorm = property.amenities.map(normalize).join(" ") + " " + normalize(property.description);
  if (allRequestedFeatures.length === 0) {
    breakdown.features = 8;
  } else {
    const matchedFeatures = allRequestedFeatures.filter((f) => amenitiesNorm.includes(normalize(f)));
    breakdown.features = Math.round((matchedFeatures.length / allRequestedFeatures.length) * 10);
    if (matchedFeatures.length > 0) {
      whyItMatches.push(`Includes requested features: ${matchedFeatures.join(", ")}`);
    }
    const missingFeatures = allRequestedFeatures.filter((f) => !amenitiesNorm.includes(normalize(f)));
    if (missingFeatures.length > 0) {
      whatsMissing.push(`Features not confirmed: ${missingFeatures.join(", ")}`);
      mustVerify.push(`Confirm presence of: ${missingFeatures.join(", ")}`);
    }
  }

  // 6. Advertised title (5)
  if (criteria.titleRequirements.length === 0) {
    breakdown.title = property.advertisedTitle ? 5 : 3;
    if (!property.advertisedTitle) {
      whatsMissing.push("Title documentation status unknown");
      mustVerify.push("Request and independently verify property title documents");
    } else if (!property.titleVerified) {
      mustVerify.push(`Independently verify advertised title: ${property.advertisedTitle}`);
    }
  } else {
    const titleText = normalize(property.advertisedTitle ?? "");
    if (!property.advertisedTitle) {
      breakdown.title = 1;
      whatsMissing.push("Title status unknown");
      mustVerify.push("Verify required title document before commitment");
    } else if (criteria.titleRequirements.some((req) => titleText.includes(normalize(req)))) {
      breakdown.title = property.titleVerified ? 5 : 4;
      whyItMatches.push(`Advertised title matches requirement: ${property.advertisedTitle}`);
      if (!property.titleVerified) {
        mustVerify.push("Title is claimed in advertisement — independently verify legally");
      }
    } else {
      breakdown.title = 2;
      whatDiffers.push(`Advertised title (${property.advertisedTitle}) differs from requested`);
      mustVerify.push("Confirm title status with seller's solicitor");
    }
  }

  // 7. Freshness (5)
  const ageMonths = monthsSince(property.dates.originalPublicationDate);
  if (ageMonths === null) {
    breakdown.freshness = 2;
    whatsMissing.push("Original publication date unknown");
    mustVerify.push("Confirm listing is still active and available");
  } else if (ageMonths <= 3) {
    breakdown.freshness = 5;
  } else if (ageMonths <= 6) {
    breakdown.freshness = 4;
  } else if (ageMonths <= 12) {
    breakdown.freshness = 3;
  } else {
    breakdown.freshness = 1;
    whatDiffers.push(`Older advertisement (~${Math.round(ageMonths)} months old)`);
    mustVerify.push("Verify current availability and updated asking price");
  }

  // Always remind about availability if not confirmed
  if (!["confirmed_available", "inspection_pending", "inspection_completed", "under_negotiation"].includes(property.verificationStatus)) {
    mustVerify.push("Availability not yet confirmed — contact listing agent before advising client");
  }

  const totalScore =
    breakdown.location +
    breakdown.budget +
    breakdown.propertyType +
    breakdown.specifications +
    breakdown.features +
    breakdown.title +
    breakdown.freshness;

  const hardFilterFailed = hardFilterReasons.length > 0;

  let tier: MatchTier;
  if (hardFilterFailed) {
    tier = "excluded";
  } else if (totalScore >= 85 && whatsMissing.length <= 1) {
    tier = "exact_match";
  } else if (totalScore >= 72) {
    tier = "strong_match";
  } else if (totalScore >= 55) {
    tier = "close_alternative";
  } else {
    tier = "conditional_lead";
  }

  return {
    propertyId: property.id,
    searchId,
    score: totalScore,
    tier,
    hardFilterFailed,
    hardFilterReasons,
    breakdown,
    whyItMatches,
    whatsMissing,
    whatDiffers,
    mustVerify: Array.from(new Set(mustVerify)),
  };
}

export function rankProperties(
  properties: PropertyRecord[],
  criteria: SearchCriteria,
  searchId: string
): PropertyMatchResult[] {
  const tierOrder: Record<MatchTier, number> = {
    exact_match: 0,
    strong_match: 1,
    close_alternative: 2,
    conditional_lead: 3,
    excluded: 4,
  };

  return properties
    .map((p) => evaluatePropertyMatch(p, criteria, searchId))
    .sort((a, b) => {
      if (tierOrder[a.tier] !== tierOrder[b.tier]) {
        return tierOrder[a.tier] - tierOrder[b.tier];
      }
      return b.score - a.score;
    });
}
