import { homeCode } from "./reply";
import type { HomeType, ListingFacts } from "./types";

const TRACKER_AREAS = ["Lekki Phase 1", "Ikate", "Osapa", "Agungi", "Chevron", "Ikota", "VGC", "Ajah", "Sangotedo"];
const TRACKER_TYPES: Partial<Record<HomeType, string>> = {
  flat: "Flat", "self-contained": "Self-contained", "mini flat": "Mini flat", terrace: "Terrace", "semi-detached": "Semi-detached",
  detached: "Detached", maisonette: "Maisonette", penthouse: "Penthouse", land: "Land", office: "Commercial", shop: "Commercial", warehouse: "Commercial",
};

function cell(value: string | number | null): string {
  if (value === null) return "";
  if (typeof value === "number") return String(value);
  // A leading = + - @ would run as a formula in Excel.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Columns B to K of the Listings tab in docs/agent-test-kit/agent-test-tracker.xlsx. */
export function trackerCsv(rows: Array<{ at: Date; sender: string; homeId: number; facts: ListingFacts }>): string {
  const head = ["Date received", "Agent ID", "Area", "Estate / street", "Type", "Beds", "Price (₦)", "Rent / Sale", "Title claimed in advert", "Property ID"];
  const lines = rows.map(({ at, sender, homeId, facts: f }) =>
    [
      new Date(at.getTime() + 3_600_000).toISOString().slice(0, 10),
      sender,
      f.area ? (TRACKER_AREAS.includes(f.area) ? f.area : "Other") : null,
      f.estate,
      f.type ? (TRACKER_TYPES[f.type] ?? "Other") : null,
      f.beds,
      f.currency === "NGN" ? f.price : null,
      f.deal === "rent" ? "Rent" : f.deal === "sale" ? "Sale" : null,
      f.title,
      homeCode(homeId),
    ].map(cell).join(",")
  );
  return "\uFEFF" + [head.map(cell).join(","), ...lines].join("\r\n") + "\r\n";
}
