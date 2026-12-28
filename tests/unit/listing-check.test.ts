import { describe, expect, it } from "vitest";
import {
  areasAgree, buildReply, extractWithRules, findMatches, formatPrice, maskPhones, trackerCsv,
  type ListingFacts, type MatchAdvert,
} from "../../packages/listing-check/src/index";

const facts = (o: Partial<ListingFacts> = {}): ListingFacts => ({
  deal: "sale", price: 180e6, currency: "NGN", per: null, beds: 4, type: "terrace", area: "Ikate", estate: null, title: null, ...o,
});

describe("reading adverts", () => {
  const cases: Array<[string, string, Partial<ListingFacts>]> = [
    ["typical sale", "🔥🔥 FOR SALE 🔥🔥\nNewly built 4 bedroom terrace duplex with BQ\nLocation: Ikate, Lekki\nPrice: ₦180m\nTitle: C of O\nCall 0803 123 4567", { deal: "sale", price: 180e6, beds: 4, type: "terrace", area: "Ikate", title: "C of O" }],
    ["rent with fees", "To let: 3 bedroom flat at Lekki Phase 1\nRent: 5m per annum\nAgency: 500k\nLegal: 500k\nCaution fee: 1m\nService charge 2.5m", { deal: "rent", price: 5e6, per: "year", beds: 3, type: "flat", area: "Lekki Phase 1" }],
    ["fees first", "Service charge: ₦1.5m\nCaution: ₦500k\nRent ₦7m p.a\n2 bed apartment, Oniru", { deal: "rent", price: 7e6, per: "year", beds: 2, area: "Oniru" }],
    ["plain digits", "3 bed Lekki, asking 170,000,000 for sale", { price: 170e6, area: "Lekki", beds: 3 }],
    ["self con", "Self con for rent Ajah 800k yearly", { type: "self-contained", beds: 0, price: 800e3, per: "year", area: "Ajah", deal: "rent" }],
    ["self-contained BQ is not the home", "5 bedroom fully detached duplex with self contained BQ, Chevron Drive. N350M", { type: "detached", beds: 5, price: 350e6, area: "Chevron" }],
    ["landmark", "4bed semi detached duplex in Osapa London, close to Chevron. 150M", { area: "Osapa", type: "semi-detached", beds: 4 }],
    ["land per plot", "Land for sale at Epe. 2 plots, 15m per plot. Gazette", { deal: "sale", type: "land", price: 15e6, per: "plot", area: "Epe", title: "Gazette" }],
    ["dollars", "Four bedroom penthouse Banana Island $2.5m", { price: 2.5e6, currency: "USD", beds: 4, area: "Banana Island" }],
    ["price drop", "4 bedroom terrace Agungi. Was ₦200m, now ₦175m. For sale", { price: 175e6 }],
    ["distances and sizes", "Plot of 600sqm, 200m from the expressway, Sangotedo. Asking N45m", { price: 45e6, area: "Sangotedo" }],
    ["shortlet", "Shortlet: 2 bedroom apartment VI, 150k per night", { deal: "shortlet", price: 150e3, per: "night", area: "Victoria Island" }],
    ["estate", "3 bedroom terrace for sale in Victoria Bay Estate, Orchid Road. ₦95m", { estate: "Victoria Bay Estate", area: "Orchid Road" }],
    ["title pending", "Duplex, Ikota. C of O in process. ₦120m", { title: "C of O (in process)" }],
  ];
  it.each(cases)("%s", (_name, text, want) => {
    expect(extractWithRules(text).facts).toMatchObject(want);
  });

  it("leaves out what the advert doesn't say, and warns", () => {
    const r = extractWithRules("Lovely house available, call me");
    expect(r.facts).toMatchObject({ price: null, beds: null, area: null, deal: null });
    expect(r.warnings).toHaveLength(3);
  });

  it("does not read a phone number as a price", () => {
    expect(extractWithRules("4 bed Ikate price 08031234567").facts.price).toBeNull();
    expect(maskPhones("Call +234 803 123 4567 now")).not.toMatch(/\d/);
  });

  it("warns about several listings in one message", () => {
    expect(extractWithRules("4 bedroom Ikate 180m\n5 bedroom Osapa 250m").warnings.join()).toContain("more than one listing");
  });
});

describe("matching homes", () => {
  const print = { dhash: "0f0f0f0f0f0f0f0f", phash: "3333333333333333" };
  const near = { dhash: "0f0f0f0f0f0f0f0e", phash: "3333333333333331" };
  const far = { dhash: "f0f0f0f0f0f0f0f0", phash: "cccccccccccccccc" };
  const home = (o: Partial<MatchAdvert> = {}): MatchAdvert => ({ homeId: 1, text: "", facts: facts(), photos: [], ...o });
  const wording = "Tastefully finished terrace duplex with fitted kitchen swimming pool gym and constant light in a serene mini estate off the main road";

  it("finds the same home at a higher price from another agent", () => {
    const m = findMatches({ text: "Direct brief", facts: facts({ price: 210e6, type: "duplex" }), photos: [near] }, [home({ photos: [print] })]);
    expect(m[0]).toMatchObject({ homeId: 1, level: "same" });
  });
  it("keeps two different homes in one area apart", () => {
    expect(findMatches({ text: "New build", facts: facts(), photos: [far] }, [home({ photos: [print] })])).toEqual([]);
  });
  it("asks when photos match but details don't", () => {
    const m = findMatches({ text: "", facts: facts({ beds: 5 }), photos: [near] }, [home({ photos: [print] })]);
    expect(m[0].level).toBe("maybe");
    expect(m[0].differences[0]).toContain("Bedrooms");
  });
  it("matches copied wording with a changed price", () => {
    const m = findMatches({ text: `${wording} ₦195m`, facts: facts(), photos: [] }, [home({ text: `${wording} ₦180m` })]);
    expect(m[0].level).toBe("same");
  });
  it("only asks when wording matches but the photos are different", () => {
    const m = findMatches({ text: wording, facts: facts(), photos: [far] }, [home({ text: wording, photos: [print] })]);
    expect(m[0].level).toBe("maybe");
  });
  it("ignores a logo that appears on many homes", () => {
    const known = [1, 2, 3].map((homeId) => home({ homeId, photos: [print] }));
    expect(findMatches({ text: "", facts: facts(), photos: [near] }, known)).toEqual([]);
  });
  it("respects a 'different house' answer", () => {
    expect(findMatches({ text: "", facts: facts(), photos: [near] }, [home({ photos: [print] })], [1])).toEqual([]);
  });
  it("knows which areas can be the same place", () => {
    expect(areasAgree("Lekki", "Ikate")).toBe(true);
    expect(areasAgree("Lekki Phase 1", "Ikate")).toBe(false);
    expect(areasAgree("Magodo", "Ajah")).toBe(false);
  });
});

describe("replies", () => {
  const now = new Date("2027-01-20T10:00:00Z");
  const day = (n: number) => new Date(now.getTime() - n * 86_400_000);

  it("shows every price and flags an old confirmation", () => {
    const text = buildReply({
      facts: facts({ title: "C of O" }),
      adverts: [180, 195, 210].map((p, i) => ({ facts: facts({ price: p * 1e6 }), at: day(14 - i) })),
      checks: [{ status: "available", source: "the advertising agent", at: day(12) }], maybe: null, now,
    });
    expect(text).toContain("Seen 3 times since 6 Jan, at different prices: ₦180m, ₦195m, ₦210m.");
    expect(text).toContain("12 days ago, by the advertising agent. That's old");
    expect(text).toContain("advert says C of O. Not verified.");
  });
  it("mentions a title claimed only in another advert", () => {
    const text = buildReply({ facts: facts(), adverts: [{ facts: facts({ title: "C of O" }), at: day(2) }, { facts: facts(), at: now }], checks: [], maybe: null, now });
    expect(text).toContain("Title: another advert says C of O. Not verified.");
  });
  it("says when a home is gone", () => {
    const text = buildReply({ facts: facts(), adverts: [{ facts: facts(), at: now }, { facts: facts(), at: now }], checks: [{ status: "gone", source: "the landlord", at: now }], maybe: null, now });
    expect(text).toContain("Gone: the landlord told me on 20 Jan.");
    expect(text).not.toContain("Want me to check");
  });
  it("formats prices", () => {
    expect([formatPrice(3.5e6, "NGN", "year"), formatPrice(1.25e9), formatPrice(800e3), formatPrice(2.5e6, "USD"), formatPrice(null)])
      .toEqual(["₦3.5m/year", "₦1.25bn", "₦800k", "$2.5m", "no price given"]);
  });
  it("exports tracker rows without letting text run as a formula", () => {
    const csv = trackerCsv([{ at: now, sender: "A01", homeId: 7, facts: facts({ estate: "=HYPERLINK(1)" }) }]);
    expect(csv).toContain("2027-01-20,A01,Ikate,'=HYPERLINK(1),Terrace,4,180000000,Sale,,P007");
  });
});
