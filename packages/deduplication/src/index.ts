import type { DuplicateConfidence, PropertyRecord } from "@pse/shared-types";

export interface DuplicateCandidate {
  propertyAId: string;
  propertyBId: string;
  confidence: DuplicateConfidence;
  score: number; // 0 - 100
  signals: string[];
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 2)
  );
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Detects candidate duplicate listings without discarding any source data.
 * Never auto-merges uncertain matches — exposes confidence levels for manual review.
 */
export function detectDuplicatePair(a: PropertyRecord, b: PropertyRecord): DuplicateCandidate | null {
  if (a.id === b.id) return null;

  let score = 0;
  const signals: string[] = [];

  // External listing ID match
  const aExtIds = new Set(a.sources.map((s) => s.externalListingId).filter(Boolean));
  const bExtIds = new Set(b.sources.map((s) => s.externalListingId).filter(Boolean));
  for (const id of aExtIds) {
    if (bExtIds.has(id)) {
      score += 45;
      signals.push(`Shared external listing ID: ${id}`);
      break;
    }
  }

  // Same area + property type + bedrooms
  if (a.locationArea.toLowerCase() === b.locationArea.toLowerCase()) {
    score += 15;
    signals.push(`Same location area (${a.locationArea})`);
  }
  if (a.propertyType === b.propertyType) {
    score += 10;
    signals.push(`Same property type (${a.propertyType.replace(/_/g, " ")})`);
  }
  if (a.bedrooms !== null && b.bedrooms !== null && a.bedrooms === b.bedrooms) {
    score += 10;
    signals.push(`Same bedroom count (${a.bedrooms})`);
  }

  // Price similarity within 5%
  if (
    a.askingPrice !== null &&
    b.askingPrice !== null &&
    a.currency === b.currency
  ) {
    const ratio = Math.min(a.askingPrice, b.askingPrice) / Math.max(a.askingPrice, b.askingPrice);
    if (ratio >= 0.95) {
      score += 15;
      signals.push("Asking price within 5%");
    } else if (ratio >= 0.88) {
      score += 8;
      signals.push("Asking price within 12%");
    }
  }

  // Description token similarity
  const descSim = jaccardSimilarity(tokenize(a.description), tokenize(b.description));
  if (descSim >= 0.55) {
    score += 20;
    signals.push(`High description similarity (${Math.round(descSim * 100)}%)`);
  } else if (descSim >= 0.35) {
    score += 10;
    signals.push(`Moderate description similarity (${Math.round(descSim * 100)}%)`);
  }

  // Shared agent phone
  const aPhones = new Set(a.contacts.map((c) => c.phone?.replace(/\D/g, "")).filter(Boolean));
  const bPhones = new Set(b.contacts.map((c) => c.phone?.replace(/\D/g, "")).filter(Boolean));
  for (const phone of aPhones) {
    if (phone && bPhones.has(phone)) {
      score += 15;
      signals.push("Shared contact phone number");
      break;
    }
  }

  if (score < 40) return null;

  const confidence: DuplicateConfidence =
    score >= 75 ? "high" : score >= 55 ? "medium" : "low";

  return {
    propertyAId: a.id,
    propertyBId: b.id,
    confidence,
    score: Math.min(100, score),
    signals,
  };
}

export function findDuplicateCandidates(properties: PropertyRecord[]): DuplicateCandidate[] {
  const results: DuplicateCandidate[] = [];
  for (let i = 0; i < properties.length; i++) {
    for (let j = i + 1; j < properties.length; j++) {
      const pair = detectDuplicatePair(properties[i], properties[j]);
      if (pair) results.push(pair);
    }
  }
  return results.sort((a, b) => b.score - a.score);
}
