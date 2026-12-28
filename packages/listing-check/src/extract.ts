import { findArea } from "./areas";
import type { Currency, Deal, ExtractResult, HomeType, ListingFacts, PricePeriod } from "./types";

const PHONE = /(?:\+?234|(?<!\d)0)[\s-]?[789][01][\s-]?\d(?:[\s-]?\d){7}(?!\d)/g;

/** Hides phone numbers, keeping the text the same length. */
export function maskPhones(text: string): string {
  return text.replace(PHONE, (m) => "*".repeat(m.length));
}

export interface Amount {
  value: number;
  currency: Currency;
  per: PricePeriod | null;
  evidence: string;
  isFee: boolean;
  score: number;
}

const FEE = "caution|service|legal|agency|agreement|commission|diesel|deposit|damages?|total|inspection|survey|levy|dues|development|documentation";
const FEE_BEFORE = new RegExp(`(?:${FEE})[^\\d\\n₦$£]{0,22}$`, "i");
const FEE_AFTER = new RegExp(`^\\s*(?:for\\s+|as\\s+)?(?:${FEE})\\b(?!\\s*(?:fee|charge)?s?\\s*[:=–-]?\\s*(?:₦|n|#)?\\s*\\d)`, "i");
const LABEL_BEFORE = /(?:price|asking|rent|selling|going for|cost|amount|budget|@)\s*(?:price|is|now)?\s*[:=–-]*\s*$/i;
const REDUCED_BEFORE = /(?:now|reduced to|slashed to|down to)\s*[:=–-]*\s*$/i;
const OLD_BEFORE = /(?:was|previously|initially|formerly|old price)\s*[:=–-]*\s*$/i;

function periodAfter(after: string): PricePeriod | null {
  const s = after.slice(0, 26).split("\n")[0];
  const near = "^[^\\d₦$£]{0,12}";
  if (new RegExp(`${near}(?:per\\s*annum|p\\.?\\s?a\\b|yearly|annually|(?:per|a|\\/)\\s*(?:year|yr|annum))`, "i").test(s)) return "year";
  if (new RegExp(`${near}(?:monthly|(?:per|a|\\/)\\s*month)`, "i").test(s)) return "month";
  if (new RegExp(`${near}(?:nightly|daily|(?:per|a|\\/)\\s*(?:night|day))`, "i").test(s)) return "night";
  if (new RegExp(`${near}(?:per|a|\\/)\\s*plot`, "i").test(s)) return "plot";
  if (new RegExp(`${near}(?:per|\\/)\\s*(?:sqm|square met)`, "i").test(s)) return "sqm";
  return null;
}

export function findAmounts(rawText: string): Amount[] {
  const text = maskPhones(rawText);
  const re =
    /(?<![a-z0-9.,])(₦|ngn|n|#|\$|usd|£|gbp)?\s?(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)[ ]?(billion|million|thousand|bn|mil|b|m|k)?(?![a-z0-9²])/gi;
  const found: Amount[] = [];
  for (const m of text.matchAll(re)) {
    const [whole, symbol = "", digits, unitRaw = ""] = m;
    const unit = unitRaw.toLowerCase();
    const before = text.slice(Math.max(0, m.index - 40), m.index).split("\n").pop() ?? "";
    const after = text.slice(m.index + whole.length);
    const multiplier = /^b/.test(unit) ? 1e9 : /^m/.test(unit) ? 1e6 : unit ? 1e3 : 1;
    const value = Math.round(Number(digits.replace(/,/g, "")) * multiplier);
    const sym = symbol.toLowerCase();
    const currency: Currency = sym === "$" || sym === "usd" ? "USD" : sym === "£" || sym === "gbp" ? "GBP" : "NGN";
    const labelled = LABEL_BEFORE.test(before) || REDUCED_BEFORE.test(before);

    if (!unit && value < (currency === "NGN" ? 50_000 : 300)) continue;
    if (!unit && !symbol && !digits.includes(",") && !labelled) continue;
    // "Block 4B" and "10m from the expressway" are not prices.
    if (unit === "b" && !symbol && !labelled && !digits.includes(".")) continue;
    if (unit === "m" && !symbol && /^\s*(?:from|away|off|drive|walk)\b/i.test(after)) continue;

    const isFee = FEE_BEFORE.test(before) || FEE_AFTER.test(after);
    let score = isFee ? -10 : 0;
    if (LABEL_BEFORE.test(before)) score += 2;
    if (REDUCED_BEFORE.test(before)) score += 3;
    if (OLD_BEFORE.test(before)) score -= 5;
    found.push({ value, currency, per: periodAfter(after), evidence: whole.trim(), isFee, score });
  }
  return found;
}

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

function findBeds(text: string): Array<{ value: number; evidence: string }> {
  const re = new RegExp(
    `(?<![a-z0-9.])(\\d{1,2}|${NUMBER_WORDS.slice(1).join("|")})\\s*(?:\\(\\d+\\)\\s*)?(?:units?\\s*)?[-–]?\\s*(?:bed(?:room)?s?|bdrms?|bdr|br|b\\/r)(?![a-z])`,
    "gi"
  );
  return [...text.matchAll(re)].map((m) => ({
    value: /^\d/.test(m[1]) ? Number(m[1]) : NUMBER_WORDS.indexOf(m[1].toLowerCase()),
    evidence: m[0].trim(),
  }));
}

const TYPE_PATTERNS: Array<[HomeType, RegExp]> = [
  ["semi-detached", /semi[\s-]*(?:detached|detach)/i],
  ["terrace", /\bterraced?\b/i],
  ["detached", /\b(?:fully[\s-]*)?detached\b/i],
  ["maisonette", /\bmais?sonn?ette\b/i],
  ["penthouse", /\bpent[\s-]?house\b/i],
  ["mini flat", /\bmini[\s-]*flat\b/i],
  ["duplex", /\bduplex\b/i],
  ["bungalow", /\bbungalow\b/i],
  ["flat", /\b(?:flats?|apartments?|apt)\b/i],
  ["self-contained", /\b(?:self[\s-]*con(?:tain(?:ed)?)?|studio)\b(?!\s*(?:bq|b\.q|boys?))/i],
  ["warehouse", /\bware[\s-]?house\b/i],
  ["office", /\boffice(?:\s+space)?\b/i],
  ["shop", /\bshops?\b/i],
  ["land", /\b(?:land|plots?)\b/i],
];

const TITLES: Array<[string, RegExp]> = [
  ["C of O", /\bc[\s.]*of[\s.]*o\b|\bcertificate of occupancy\b/i],
  ["Governor's Consent", /\bgovernor'?s?[’']?s?\s+consent\b/i],
  ["Gazette", /\bgazetted?\b/i],
  ["Excision", /\bexcision\b/i],
  ["Deed of Assignment", /\bdeed\b/i],
  ["Registered Survey", /\bregistered survey\b/i],
  ["Family Receipt", /\bfamily receipt\b/i],
];

const NOT_ESTATE_NAMES = new Set(
  "a an the in at of this gated secured secure serene private luxury serviced mini real good nice beautiful new newly standard estate lovely big well fully detached semi terrace bedroom exquisite inside within prime".split(" ")
);

function findEstate(text: string): string | null {
  const re = /((?:[A-Z][\w'&-]*[ ]){1,4})(Estate|Court|Gardens?|Villas?|Residences?|Homes|Towers?)\b/g;
  for (const m of text.matchAll(re)) {
    const words = m[1].trim().split(" ");
    while (words.length && NOT_ESTATE_NAMES.has(words[0].toLowerCase())) words.shift();
    if (words.length === 0 || words.some((w) => NOT_ESTATE_NAMES.has(w.toLowerCase()))) continue;
    return `${words.join(" ")} ${m[2]}`;
  }
  return null;
}

function findDeal(text: string): { value: Deal; evidence: string } | null {
  const tests: Array<[Deal, RegExp]> = [
    ["shortlet", /\bshort[\s-]*(?:let|stay)\b/i],
    ["sale", /\b(?:for|on|outright)\s+(?:sale|sell)\b|\bdistress(?:ed)?\s+sale\b/i],
    ["rent", /\b(?:to|for)\s*-?\s*(?:let|rent|lease)\b|\bletting\b/i],
    ["sale", /\b(?:selling|sale)\b/i],
    ["rent", /\brent\b(?!al)|\bper\s*annum\b|\byearly\b/i],
  ];
  for (const [value, re] of tests) {
    const m = text.match(re);
    if (m) return { value, evidence: m[0] };
  }
  return null;
}

/** Reads an advert with fixed rules. Anything it can't find stays null. */
export function extractWithRules(text: string): ExtractResult {
  const evidence: ExtractResult["evidence"] = {};
  const warnings: string[] = [];
  const facts: ListingFacts = {
    deal: null, price: null, currency: "NGN", per: null, beds: null, type: null, area: null, estate: null, title: null,
  };

  for (const [type, re] of TYPE_PATTERNS) {
    const m = text.match(re);
    if (m) {
      facts.type = type;
      evidence.type = m[0];
      break;
    }
  }

  const beds = findBeds(text);
  if (beds.length) {
    facts.beds = beds[0].value;
    evidence.beds = beds[0].evidence;
  } else if (facts.type === "mini flat") {
    facts.beds = 1;
    evidence.beds = evidence.type;
  } else if (facts.type === "self-contained") {
    facts.beds = 0;
    evidence.beds = evidence.type;
  }

  const main = findAmounts(text).filter((a) => !a.isFee);
  const top = [...main].sort((a, b) => b.score - a.score)[0];
  if (top) {
    facts.price = top.value;
    facts.currency = top.currency;
    facts.per = top.per;
    evidence.price = top.evidence;
  } else {
    warnings.push("No price found.");
  }

  const deal = findDeal(text);
  if (deal) {
    facts.deal = deal.value;
    evidence.deal = deal.evidence;
  } else if (facts.per === "year") {
    facts.deal = "rent";
    evidence.deal = evidence.price;
  } else {
    warnings.push("It doesn't say whether this is for rent or sale.");
  }

  const area = findArea(text);
  if (area) {
    facts.area = area.name;
    evidence.area = area.evidence;
  } else {
    warnings.push("No Lagos area recognised.");
  }

  const estate = findEstate(text);
  if (estate && estate.toLowerCase() !== facts.area?.toLowerCase()) {
    facts.estate = estate;
    evidence.estate = estate;
  }

  for (const [title, re] of TITLES) {
    const m = text.match(re);
    if (m) {
      const pending = /^[^.\n,]{0,15}\b(?:in (?:process|view|progress)|processing|ongoing)\b/i.test(text.slice(m.index! + m[0].length));
      facts.title = pending ? `${title} (in process)` : title;
      evidence.title = m[0];
      break;
    }
  }

  if (new Set(beds.map((b) => b.value)).size > 1) {
    warnings.push("This looks like more than one listing. Paste them one at a time.");
  }
  return { facts, evidence, warnings };
}
