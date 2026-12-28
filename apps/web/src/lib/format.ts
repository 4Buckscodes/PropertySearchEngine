import type { CurrencyCode, MatchTier, VerificationStatus } from "@pse/shared-types";

export function formatCurrency(amount: number | null, currency: CurrencyCode = "NGN"): string {
  if (amount === null || Number.isNaN(amount)) return "Price not disclosed";
  const symbol = currency === "NGN" ? "₦" : currency === "USD" ? "$" : "£";
  return `${symbol}${amount.toLocaleString("en-NG")}`;
}

export function formatDate(iso: string | null): string {
  if (!iso) return "Unknown";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Unknown";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export const VERIFICATION_STATUS_META: Record<
  VerificationStatus,
  { label: string; className: string }
> = {
  discovered: { label: "Discovered", className: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
  advertised_online: { label: "Advertised Online", className: "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300" },
  unconfirmed: { label: "Unconfirmed", className: "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300" },
  contacted: { label: "Contacted", className: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300" },
  confirmed_available: { label: "Confirmed Available", className: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" },
  inspection_pending: { label: "Inspection Pending", className: "bg-cyan-50 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300" },
  inspection_completed: { label: "Inspection Completed", className: "bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-300" },
  under_negotiation: { label: "Under Negotiation", className: "bg-purple-50 text-purple-800 dark:bg-purple-950 dark:text-purple-300" },
  reserved: { label: "Reserved", className: "bg-orange-50 text-orange-800 dark:bg-orange-950 dark:text-orange-300" },
  sold: { label: "Sold", className: "bg-rose-50 text-rose-800 dark:bg-rose-950 dark:text-rose-300" },
  unavailable: { label: "Unavailable", className: "bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300" },
  rejected: { label: "Rejected", className: "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300" },
  archived: { label: "Archived", className: "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400" },
};

export const MATCH_TIER_META: Record<
  MatchTier,
  { label: string; badge: string }
> = {
  exact_match: { label: "Exact Match", badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" },
  strong_match: { label: "Strong Match", badge: "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300" },
  close_alternative: { label: "Close Alternative", badge: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" },
  conditional_lead: { label: "Conditional Lead", badge: "bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300" },
  excluded: { label: "Excluded", badge: "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300" },
};

export function formatPropertyType(type: string): string {
  return type
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}
