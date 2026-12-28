import { areasAgree } from "./areas";
import { maskPhones } from "./extract";
import { samePhoto, type PhotoPrint } from "./photo-hash";
import type { HomeType, ListingFacts } from "./types";

export interface MatchAdvert {
  homeId: number;
  text: string;
  facts: ListingFacts;
  photos: PhotoPrint[];
}

export interface HomeMatch {
  homeId: number;
  level: "same" | "maybe";
  reasons: string[];
  differences: string[];
  strength: number;
}

const HOUSES: HomeType[] = ["terrace", "semi-detached", "detached", "duplex", "maisonette", "bungalow"];
const FLATS: HomeType[] = ["flat", "mini flat", "penthouse", "maisonette", "self-contained"];

function typesAgree(a: HomeType, b: HomeType): boolean {
  return a === b || [HOUSES, FLATS].some((family) => family.includes(a) && family.includes(b));
}

function wordsOf(text: string): string[] {
  return maskPhones(text)
    .toLowerCase()
    // Agents reuse the wording and change the price, so prices are left out.
    .replace(/[₦#$£]?\s?\d[\d,.]*\s?(?:billion|million|thousand|bn|mil|b|m|k)(?![a-z])/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

export function wordingSimilarity(a: string, b: string): number {
  const triples = (text: string) => {
    const w = wordsOf(text);
    return new Set(w.slice(2).map((_, i) => w.slice(i, i + 3).join(" ")));
  };
  const x = triples(a), y = triples(b);
  if (x.size < 6 || y.size < 6) return 0;
  let shared = 0;
  for (const t of x) if (y.has(t)) shared++;
  return shared / (x.size + y.size - shared);
}

const simplify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** A picture on this many different homes is a logo or stock image, not evidence. */
const SHARED_BY_TOO_MANY = 3;

/**
 * Finds homes already on record that the new advert may describe.
 * Price and who posted it are never used: the same home at a new price is exactly what we look for.
 */
export function findMatches(advert: Omit<MatchAdvert, "homeId">, known: MatchAdvert[], notThese: number[] = []): HomeMatch[] {
  const homesPerPhoto = advert.photos.map(
    (p) => new Set(known.filter((k) => k.photos.some((q) => samePhoto(p, q))).map((k) => k.homeId))
  );
  const best = new Map<number, HomeMatch>();

  for (const other of known) {
    if (notThese.includes(other.homeId)) continue;
    const f = advert.facts, g = other.facts;
    const photoHits = advert.photos.filter(
      (p, i) => homesPerPhoto[i].size < SHARED_BY_TOO_MANY && other.photos.some((q) => samePhoto(p, q))
    ).length;
    const wording = wordingSimilarity(advert.text, other.text);
    const sameEstate = Boolean(f.estate && g.estate && simplify(f.estate) === simplify(g.estate));
    const sameBeds = f.beds !== null && f.beds === g.beds;

    const reasons: string[] = [];
    const differences: string[] = [];
    if (photoHits) reasons.push(photoHits === 1 ? "1 matching photo" : `${photoHits} matching photos`);
    if (wording >= 0.5) reasons.push(wording >= 0.85 ? "Almost the same wording" : "Similar wording");
    if (sameEstate) reasons.push(`Same estate (${g.estate})`);
    if (sameBeds) reasons.push(`Same number of bedrooms (${f.beds})`);

    if (f.beds !== null && g.beds !== null && !sameBeds) differences.push(`Bedrooms: ${f.beds} here, ${g.beds} before`);
    if (f.area && g.area && !areasAgree(f.area, g.area)) differences.push(`Area: ${f.area} here, ${g.area} before`);
    if (f.type && g.type && !typesAgree(f.type, g.type)) differences.push(`Type: ${f.type} here, ${g.type} before`);

    const conflict = differences.length > 0;
    const bothHavePhotos = advert.photos.length > 0 && other.photos.length > 0;
    let level: HomeMatch["level"] | null = null;
    if (photoHits) level = conflict ? "maybe" : "same";
    else if (wording >= 0.85) level = conflict || bothHavePhotos ? "maybe" : "same";
    else if (!conflict && (wording >= 0.5 || (sameEstate && sameBeds))) level = "maybe";
    if (!level) continue;

    const strength = (level === "same" ? 100 : 0) + photoHits * 10 + wording * 10 + (sameEstate ? 3 : 0) - differences.length * 5;
    const current = best.get(other.homeId);
    if (!current || strength > current.strength) {
      best.set(other.homeId, { homeId: other.homeId, level, reasons, differences, strength });
    }
  }
  return [...best.values()].sort((a, b) => b.strength - a.strength);
}
