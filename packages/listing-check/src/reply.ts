import type { Currency, ListingFacts, PricePeriod } from "./types";

/** After this many days a confirmation is too old to rely on. */
export const CONFIRMATION_DAYS = 7;

export const homeCode = (id: number) => `P${String(id).padStart(3, "0")}`;

export function formatPrice(price: number | null, currency: Currency = "NGN", per: PricePeriod | null = null): string {
  if (price === null) return "no price given";
  const symbol = { NGN: "₦", USD: "$", GBP: "£" }[currency];
  const units: Array<[number, string]> = [[1e9, "bn"], [1e6, "m"], [1e3, "k"]];
  const unit = units.find(([size]) => price >= size && Number.isInteger((price / size) * 1000));
  const amount = unit ? `${price / unit[0]}${unit[1]}` : price.toLocaleString("en-NG");
  return `${symbol}${amount}${per ? `/${per}` : ""}`;
}

export function describeHome(f: ListingFacts): string {
  const bedsInType = f.type === "self-contained" || f.type === "mini flat";
  const what = [f.beds && !bedsInType ? `${f.beds}-bed` : "", f.type ?? (f.beds ? "home" : "Listing")].filter(Boolean).join(" ");
  const place = [f.estate, f.area].filter(Boolean).join(", ");
  const text = place ? `${what}, ${place}` : what;
  return text[0].toUpperCase() + text.slice(1);
}

export function formatDay(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Lagos" }).format(date);
}

export function daysBetween(from: Date, to: Date): number {
  const day = (d: Date) => Math.floor((d.getTime() + 3_600_000) / 86_400_000); // Lagos is UTC+1 all year
  return Math.max(0, day(to) - day(from));
}

export interface ReplyCheck {
  status: "available" | "gone" | "no_answer";
  source: string;
  at: Date;
}

export interface ReplyInput {
  facts: ListingFacts;
  /** Every advert for this home, oldest first, including the one just received. */
  adverts: Array<{ facts: ListingFacts; at: Date }>;
  /** Availability checks, newest first. */
  checks: ReplyCheck[];
  maybe: { facts: ListingFacts; lastSeen: Date } | null;
  now: Date;
}

function availabilityLine(checks: ReplyCheck[], now: Date): string {
  const last = checks.find((c) => c.status !== "no_answer");
  if (!last) return "Availability: not confirmed yet.";
  if (last.status === "gone") return `Gone: ${last.source} told me on ${formatDay(last.at)}.`;
  const days = daysBetween(last.at, now);
  const when = days === 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
  const stale = days > CONFIRMATION_DAYS ? " That's old, so check again." : "";
  return `Last confirmed available: ${when}, by ${last.source}.${stale}`;
}

/** Writes the WhatsApp reply. It never says who sent an advert, and never says "verified". */
export function buildReply({ facts, adverts, checks, maybe, now }: ReplyInput): string {
  const price = formatPrice(facts.price, facts.currency, facts.per);
  const earlierTitle = [...adverts].reverse().find((a) => a.facts.title)?.facts.title;
  const title = facts.title
    ? `Title: advert says ${facts.title}. Not verified.`
    : earlierTitle
      ? `Title: another advert says ${earlierTitle}. Not verified.`
      : null;

  if (maybe && adverts.length === 1) {
    const before = formatPrice(maybe.facts.price, maybe.facts.currency, maybe.facts.per);
    return [
      `${describeHome(facts)}, ${price}.`,
      `This looks like one I saw on ${formatDay(maybe.lastSeen)} (${before}), but I'm not certain. Do you know if it's the same house?`,
    ].join("\n");
  }

  if (adverts.length === 1) {
    return [`Logged: ${describeHome(facts)}, ${price}.`, "First time I'm seeing this one.", availabilityLine(checks, now), title]
      .filter(Boolean)
      .join("\n");
  }

  const prices = [...new Set(adverts.filter((a) => a.facts.price !== null).map((a) => formatPrice(a.facts.price, a.facts.currency, a.facts.per)))];
  const seen = `Seen ${adverts.length} times since ${formatDay(adverts[0].at)}`;
  const last = checks.find((c) => c.status !== "no_answer");
  const fresh = last && (last.status === "gone" || daysBetween(last.at, now) <= CONFIRMATION_DAYS);
  return [
    `${describeHome(facts)}.`,
    prices.length > 1 ? `${seen}, at different prices: ${prices.join(", ")}.` : prices.length ? `${seen}, always at ${prices[0]}.` : `${seen}.`,
    availabilityLine(checks, now),
    title,
    fresh ? null : "Want me to check if it's still available?",
  ]
    .filter(Boolean)
    .join("\n");
}
