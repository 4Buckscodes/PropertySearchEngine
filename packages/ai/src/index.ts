import type {
  CurrencyCode,
  PropertyRecord,
  PropertyType,
  SearchCriteria,
  TransactionType,
} from "@pse/shared-types";

export interface ParseBriefResult {
  criteria: SearchCriteria;
  provider: string;
  model: string;
  confidence: number;
  warnings: string[];
  timestamp: string;
}

const KNOWN_LAGOS_AREAS = [
  "Gbagada",
  "Magodo",
  "Ajah",
  "Lekki",
  "Ikoyi",
  "Victoria Island",
  "VI",
  "Ikeja",
  "Surulere",
  "Yaba",
  "Maryland",
  "Ogudu",
  "Anthony",
  "Ilupeju",
  "Ogba",
  "Agege",
  "Festac",
  "Isolo",
  "Oshodi",
  "Sangotedo",
  "Chevron",
  "Osapa",
  "Ikate",
  "Banana Island",
  "Omole",
  "Alausa",
  "Ojodu",
  "Abuja",
  "Maitama",
  "Wuse",
  "Gwarinpa",
  "Ibadan",
  "Bodija",
];

const WORD_TO_NUM: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};

const PROPERTY_TYPE_PATTERNS: Array<{ pattern: RegExp; type: PropertyType; label: string }> = [
  { pattern: /\bsemi[- ]detached\b/i, type: "semi_detached_house", label: "semi-detached" },
  { pattern: /\bdetached\b/i, type: "detached_house", label: "detached" },
  { pattern: /\bterrace[d]?\b/i, type: "terrace_house", label: "terrace" },
  { pattern: /\bduplex\b/i, type: "duplex", label: "duplex" },
  { pattern: /\bbungalow\b/i, type: "bungalow", label: "bungalow" },
  { pattern: /\bshort[- ]?let\b/i, type: "shortlet_apartment", label: "shortlet" },
  { pattern: /\bapartment[s]?\b/i, type: "apartment", label: "apartment" },
  { pattern: /\bflat[s]?\b/i, type: "flat", label: "flat" },
  { pattern: /\bpenthouse\b/i, type: "penthouse", label: "penthouse" },
  { pattern: /\bmaisonette\b/i, type: "maisonette", label: "maisonette" },
  { pattern: /\bland\b|\bplot[s]?\b/i, type: "land", label: "land" },
  { pattern: /\boffice\b/i, type: "commercial_office", label: "office" },
  { pattern: /\bwarehouse\b/i, type: "warehouse", label: "warehouse" },
  { pattern: /\bshop\b|\bretail\b/i, type: "commercial_retail", label: "retail" },
];

const FEATURE_KEYWORDS = [
  "parking",
  "accessible roads",
  "good residential environment",
  "gated estate",
  "security",
  "swimming pool",
  "pool",
  "bq",
  "boys quarters",
  "serviced",
  "generator",
  "solar",
  "inverter",
  "cctv",
  "gym",
  "balcony",
  "pop ceiling",
  "modern kitchen",
  "en-suite",
  "ensuite",
  "24/7 power",
  "borehole",
  "water treatment",
];

const TITLE_KEYWORDS = [
  { pattern: /\bverified title\b/i, label: "Verified Title" },
  { pattern: /\bc\s*of\s*o\b|\bcertificate of occupancy\b/i, label: "Certificate of Occupancy" },
  { pattern: /\bgovernor'?s consent\b/i, label: "Governor's Consent" },
  { pattern: /\bdeed of assignment\b/i, label: "Deed of Assignment" },
  { pattern: /\bgazette\b/i, label: "Gazette" },
  { pattern: /\bregistered survey\b/i, label: "Registered Survey" },
];

function parseAmount(numStr: string, multiplier?: string): number {
  const clean = Number(numStr.replace(/,/g, ""));
  if (Number.isNaN(clean)) return 0;
  const mult = (multiplier ?? "").toLowerCase();
  if (mult === "b" || mult === "billion") return clean * 1_000_000_000;
  if (mult === "m" || mult === "million") return clean * 1_000_000;
  if (mult === "k" || mult === "thousand") return clean * 1_000;
  return clean;
}

/**
 * Deterministic natural-language property brief parser.
 * Never invents criteria the client did not state.
 */
export function parsePropertyBrief(rawBrief: string): ParseBriefResult {
  const text = rawBrief.trim();
  const warnings: string[] = [];

  // Split exclusion clause if present (e.g., "Exclude apartments and properties in Ajah.")
  const excludeMatch = text.match(/\b(?:exclude|excluding|no|avoid|except|without)\b([^.;]*)/i);
  const excludeClause = excludeMatch ? excludeMatch[1] : "";
  const mainClause = excludeMatch ? text.replace(excludeMatch[0], " ") : text;

  // Currency
  let currency: CurrencyCode = "NGN";
  if (/\bUSD\b|\$|dollar/i.test(text)) currency = "USD";
  else if (/\bGBP\b|£|pound/i.test(text)) currency = "GBP";

  // Transaction type
  let transactionType: TransactionType | null = null;
  if (/\bshort[- ]?let\b/i.test(text)) transactionType = "shortlet";
  else if (/\brent|rental|to let|per annum|p\.a\./i.test(text)) transactionType = "rent";
  else if (/\blease\b/i.test(text)) transactionType = "lease";
  else if (/\bjoint venture|\bjv\b/i.test(text)) transactionType = "joint_venture";
  else if (/\bbuy|purchase|for sale|house|land|million|billion\b/i.test(text)) transactionType = "sale";

  // Budget extraction
  let minBudget: number | null = null;
  let maxBudget: number | null = null;
  const amountRegex = /(?:₦|N|NGN|\$|USD|£|GBP)?\s*(\d+(?:[.,]\d+)?)\s*(billion|million|thousand|m|b|k)?\b/gi;
  const betweenMatch = text.match(
    /(?:between\s+)?(?:₦|N|NGN|\$|USD|£|GBP)?\s*(\d+(?:[.,]\d+)?)\s*(billion|million|thousand|m|b|k)?\s*(?:and|to|-|–)\s*(?:₦|N|NGN|\$|USD|£|GBP)?\s*(\d+(?:[.,]\d+)?)\s*(billion|million|thousand|m|b|k)\b/i
  );
  if (betweenMatch) {
    const multA = betweenMatch[2] || betweenMatch[4];
    const multB = betweenMatch[4] || betweenMatch[2];
    minBudget = parseAmount(betweenMatch[1], multA);
    maxBudget = parseAmount(betweenMatch[3], multB);
  } else {
    const maxMatch = text.match(
      /(?:under|below|max(?:imum)?|up to|not more than|budget(?:\s+is)?)\s+(?:₦|N|NGN|\$|USD|£|GBP)?\s*(\d+(?:[.,]\d+)?)\s*(billion|million|thousand|m|b|k)\b/i
    );
    if (maxMatch) {
      maxBudget = parseAmount(maxMatch[1], maxMatch[2]);
    } else {
      const amounts: number[] = [];
      let m: RegExpExecArray | null;
      while ((m = amountRegex.exec(text)) !== null) {
        if (m[2]) {
          amounts.push(parseAmount(m[1], m[2]));
        }
      }
      if (amounts.length === 1) maxBudget = amounts[0];
      else if (amounts.length >= 2) {
        minBudget = Math.min(amounts[0], amounts[1]);
        maxBudget = Math.max(amounts[0], amounts[1]);
      }
    }
  }

  if (minBudget === null && maxBudget === null) {
    warnings.push("No budget detected — please confirm the client's budget before searching.");
  }

  // Bedrooms
  let bedroomsMin: number | null = null;
  const bedDigitMatch = text.match(/\b(\d+)\s*[- ]?(?:bed(?:room)?s?|br)\b/i);
  const bedWordMatch = text.match(
    /\b(one|two|three|four|five|six|seven|eight|nine|ten)\s*[- ]?(?:bed(?:room)?s?|br)\b/i
  );
  if (bedDigitMatch) bedroomsMin = Number(bedDigitMatch[1]);
  else if (bedWordMatch) bedroomsMin = WORD_TO_NUM[bedWordMatch[1].toLowerCase()] ?? null;

  // Bathrooms & Toilets
  let bathroomsMin: number | null = null;
  const bathMatch = text.match(/\b(\d+)\s*[- ]?bath(?:room)?s?\b/i);
  if (bathMatch) bathroomsMin = Number(bathMatch[1]);

  let toiletsMin: number | null = null;
  const toiletMatch = text.match(/\b(\d+)\s*[- ]?toilet[s]?\b/i);
  if (toiletMatch) toiletsMin = Number(toiletMatch[1]);

  // Property types (preferred vs excluded)
  const propertyTypes: PropertyType[] = [];
  const excludedPropertyTypes: PropertyType[] = [];
  for (const item of PROPERTY_TYPE_PATTERNS) {
    if (excludeClause && item.pattern.test(excludeClause)) {
      if (!excludedPropertyTypes.includes(item.type)) excludedPropertyTypes.push(item.type);
    } else if (item.pattern.test(mainClause)) {
      if (!propertyTypes.includes(item.type)) propertyTypes.push(item.type);
    }
  }

  // Locations (preferred vs excluded)
  const preferredLocations: string[] = [];
  const excludedLocations: string[] = [];
  for (const area of KNOWN_LAGOS_AREAS) {
    const areaRegex = new RegExp(`\\b${area.replace(/\s+/g, "\\s+")}\\b`, "i");
    if (excludeClause && areaRegex.test(excludeClause)) {
      if (!excludedLocations.includes(area)) excludedLocations.push(area);
    } else if (areaRegex.test(mainClause)) {
      if (!preferredLocations.includes(area)) preferredLocations.push(area);
    }
  }

  if (preferredLocations.length === 0) {
    warnings.push("No preferred location detected — results will not be location-restricted.");
  }

  // Features
  const requiredFeatures: string[] = [];
  const preferredFeatures: string[] = [];
  const isPreferClause = /\bprefer\b/i.test(mainClause);
  for (const feat of FEATURE_KEYWORDS) {
    if (mainClause.toLowerCase().includes(feat)) {
      if (isPreferClause) preferredFeatures.push(feat);
      else requiredFeatures.push(feat);
    }
  }

  // Title requirements
  const titleRequirements: string[] = [];
  for (const t of TITLE_KEYWORDS) {
    if (t.pattern.test(text) && !titleRequirements.includes(t.label)) {
      titleRequirements.push(t.label);
    }
  }

  const criteria: SearchCriteria = {
    rawBrief: text,
    transactionType,
    minBudget,
    maxBudget,
    currency,
    propertyTypes,
    excludedPropertyTypes,
    bedroomsMin,
    bedroomsMax: null,
    bathroomsMin,
    toiletsMin,
    preferredLocations,
    excludedLocations,
    requiredFeatures,
    preferredFeatures,
    titleRequirements,
    otherConstraints: [],
    recencyMonths: 6,
  };

  return {
    criteria,
    provider: process.env.OPENAI_API_KEY ? "openai_ready_deterministic_fallback" : "deterministic-rule-parser",
    model: "pse-brief-parser-v1",
    confidence: preferredLocations.length > 0 && (maxBudget !== null || minBudget !== null) ? 0.92 : 0.72,
    warnings,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Generates query variations for permitted discovery source adapters.
 */
export function generateSearchQueries(criteria: SearchCriteria): string[] {
  const queries: string[] = [];
  const tx = criteria.transactionType === "rent" ? "for rent" : criteria.transactionType === "shortlet" ? "shortlet" : "for sale";
  const typeLabel = criteria.propertyTypes[0]?.replace(/_/g, " ") ?? "property";
  const bedLabel = criteria.bedroomsMin ? `${criteria.bedroomsMin} bedroom ` : "";
  const locs = criteria.preferredLocations.length > 0 ? criteria.preferredLocations : ["Lagos"];

  for (const loc of locs) {
    queries.push(`${bedLabel}${typeLabel} ${tx} in ${loc} Lagos`.trim());
    if (criteria.titleRequirements.length > 0) {
      queries.push(`${bedLabel}${typeLabel} ${tx} ${loc} ${criteria.titleRequirements[0]}`.trim());
    }
  }
  return Array.from(new Set(queries));
}

/**
 * Generates a structured comparison summary without inventing facts or auto-recommending the cheapest option.
 */
export function buildComparisonSummary(properties: PropertyRecord[]): {
  advantages: string[];
  tradeoffs: string[];
  missingInfo: string[];
  recommendedVerificationSteps: string[];
} {
  if (properties.length === 0) {
    return {
      advantages: [],
      tradeoffs: [],
      missingInfo: ["No properties selected for comparison."],
      recommendedVerificationSteps: [],
    };
  }

  const advantages: string[] = [];
  const tradeoffs: string[] = [];
  const missingInfo: string[] = [];
  const recommendedVerificationSteps: string[] = [];

  const confirmed = properties.filter((p) =>
    ["confirmed_available", "inspection_pending", "inspection_completed"].includes(p.verificationStatus)
  );
  if (confirmed.length > 0) {
    advantages.push(`${confirmed.length} of ${properties.length} properties have agent-confirmed availability.`);
  } else {
    tradeoffs.push("None of the compared properties have confirmed availability yet.");
    recommendedVerificationSteps.push("Contact listing agents to confirm availability before scheduling client viewings.");
  }

  const unknownDates = properties.filter((p) => p.dates.originalPublicationDate === null);
  if (unknownDates.length > 0) {
    missingInfo.push(`${unknownDates.length} listing(s) have unknown original publication dates.`);
  }

  const unverifiedTitles = properties.filter((p) => !p.titleVerified);
  if (unverifiedTitles.length > 0) {
    recommendedVerificationSteps.push(
      `Conduct independent legal verification of title documents for ${unverifiedTitles.length} listing(s).`
    );
  }

  const prices = properties.map((p) => p.askingPrice).filter((n): n is number => n !== null);
  if (prices.length >= 2) {
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    if (max > min) {
      tradeoffs.push(
        `Asking price spread is ₦${(max - min).toLocaleString()} (ranging ₦${min.toLocaleString()} to ₦${max.toLocaleString()}). Price alone does not reflect title strength, road access or finish quality.`
      );
    }
  }

  const noPrice = properties.filter((p) => p.askingPrice === null);
  if (noPrice.length > 0) {
    missingInfo.push(`${noPrice.length} listing(s) do not disclose an asking price.`);
  }

  recommendedVerificationSteps.push("Verify road access, flooding history, and parking capacity during physical inspection.");

  return {
    advantages,
    tradeoffs,
    missingInfo,
    recommendedVerificationSteps: Array.from(new Set(recommendedVerificationSteps)),
  };
}
