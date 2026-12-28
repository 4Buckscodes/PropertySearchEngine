export const DEALS = ["rent", "sale", "shortlet"] as const;
export type Deal = (typeof DEALS)[number];

export const PRICE_PERIODS = ["year", "month", "night", "plot", "sqm"] as const;
export type PricePeriod = (typeof PRICE_PERIODS)[number];

export const HOME_TYPES = [
  "flat",
  "mini flat",
  "self-contained",
  "penthouse",
  "maisonette",
  "terrace",
  "semi-detached",
  "detached",
  "duplex",
  "bungalow",
  "land",
  "office",
  "shop",
  "warehouse",
] as const;
export type HomeType = (typeof HOME_TYPES)[number];

export const CURRENCIES = ["NGN", "USD", "GBP"] as const;
export type Currency = (typeof CURRENCIES)[number];

/** What an advert claims. Null means the advert does not say. */
export interface ListingFacts {
  deal: Deal | null;
  price: number | null;
  currency: Currency;
  per: PricePeriod | null;
  beds: number | null;
  type: HomeType | null;
  area: string | null;
  estate: string | null;
  title: string | null;
}

export type FactField = Exclude<keyof ListingFacts, "currency" | "per">;

export interface ExtractResult {
  facts: ListingFacts;
  /** The words in the advert each fact was read from. */
  evidence: Partial<Record<FactField, string>>;
  warnings: string[];
}
