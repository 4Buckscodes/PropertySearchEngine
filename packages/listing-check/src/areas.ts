interface Area {
  name: string;
  /** Broad area this sits in. Two areas in different zones are never the same home. */
  zone: string;
  aliases: string[];
  /** The name covers a whole zone, so it agrees with anything inside it. */
  broad?: boolean;
}

export const AREAS: Area[] = [
  { name: "Lekki Phase 1", zone: "Lekki", aliases: ["lekki phase 1", "lekki phase one", "lekki phase i", "lekki ph 1", "lekki ph1", "lekki phase1", "lekki 1", "lp1", "admiralty way"] },
  { name: "Lekki Phase 2", zone: "Lekki", aliases: ["lekki phase 2", "lekki phase two", "lekki phase ii", "lekki ph2", "lekki ph 2", "lekki phase2"] },
  { name: "Ikate", zone: "Lekki", aliases: ["ikate", "ikate elegushi", "elegushi"] },
  { name: "Jakande", zone: "Lekki", aliases: ["jakande"] },
  { name: "Osapa", zone: "Lekki", aliases: ["osapa", "osapa london"] },
  { name: "Agungi", zone: "Lekki", aliases: ["agungi"] },
  { name: "Idado", zone: "Lekki", aliases: ["idado"] },
  { name: "Igbo Efon", zone: "Lekki", aliases: ["igbo efon", "igbo-efon", "igboefon"] },
  { name: "Chevron", zone: "Lekki", aliases: ["chevron", "chevron drive", "chevy view", "chevyview"] },
  { name: "Orchid Road", zone: "Lekki", aliases: ["orchid", "orchid road", "orchid hotel road"] },
  { name: "Ologolo", zone: "Lekki", aliases: ["ologolo"] },
  { name: "Ikota", zone: "Lekki", aliases: ["ikota"] },
  { name: "VGC", zone: "Lekki", aliases: ["vgc", "victoria garden city"] },
  { name: "Lekki", zone: "Lekki", aliases: ["lekki"], broad: true },
  { name: "Ajah", zone: "Ajah", aliases: ["ajah"], broad: true },
  { name: "Badore", zone: "Ajah", aliases: ["badore"] },
  { name: "Ado Road", zone: "Ajah", aliases: ["ado road"] },
  { name: "Abraham Adesanya", zone: "Ajah", aliases: ["abraham adesanya"] },
  { name: "Lekki Gardens", zone: "Ajah", aliases: ["lekki gardens"] },
  { name: "Sangotedo", zone: "Ajah", aliases: ["sangotedo"] },
  { name: "Awoyaya", zone: "Ibeju-Lekki", aliases: ["awoyaya"] },
  { name: "Ibeju-Lekki", zone: "Ibeju-Lekki", aliases: ["ibeju lekki", "ibeju-lekki", "ibeju"], broad: true },
  { name: "Epe", zone: "Epe", aliases: ["epe"], broad: true },
  { name: "Banana Island", zone: "Ikoyi", aliases: ["banana island"] },
  { name: "Old Ikoyi", zone: "Ikoyi", aliases: ["old ikoyi"] },
  { name: "Parkview", zone: "Ikoyi", aliases: ["parkview"] },
  { name: "Ikoyi", zone: "Ikoyi", aliases: ["ikoyi"], broad: true },
  { name: "Oniru", zone: "Victoria Island", aliases: ["oniru"] },
  { name: "Victoria Island", zone: "Victoria Island", aliases: ["victoria island", "v.i", "vi"], broad: true },
  { name: "Gbagada", zone: "Gbagada", aliases: ["gbagada"], broad: true },
  { name: "Magodo", zone: "Magodo", aliases: ["magodo"], broad: true },
  { name: "Omole", zone: "Omole", aliases: ["omole"], broad: true },
  { name: "Ikeja", zone: "Ikeja", aliases: ["ikeja"], broad: true },
  { name: "Maryland", zone: "Maryland", aliases: ["maryland"], broad: true },
  { name: "Ogudu", zone: "Ogudu", aliases: ["ogudu"], broad: true },
  { name: "Ilupeju", zone: "Ilupeju", aliases: ["ilupeju"], broad: true },
  { name: "Yaba", zone: "Yaba", aliases: ["yaba"], broad: true },
  { name: "Surulere", zone: "Surulere", aliases: ["surulere"], broad: true },
  { name: "Festac", zone: "Festac", aliases: ["festac"], broad: true },
  { name: "Isolo", zone: "Isolo", aliases: ["isolo"], broad: true },
  { name: "Ogba", zone: "Ogba", aliases: ["ogba"], broad: true },
  { name: "Ikorodu", zone: "Ikorodu", aliases: ["ikorodu"], broad: true },
];

const BY_NAME = new Map(AREAS.map((a) => [a.name.toLowerCase(), a]));

export function areasAgree(a: string, b: string): boolean {
  if (a.toLowerCase() === b.toLowerCase()) return true;
  const x = BY_NAME.get(a.toLowerCase());
  const y = BY_NAME.get(b.toLowerCase());
  if (!x || !y || x.zone !== y.zone) return false;
  return Boolean(x.broad || y.broad);
}

const LANDMARK_BEFORE = /(?:near|close to|closer to|behind|after|before|opposite|opp|beside|from|to)\s+(?:the\s+)?$/i;

export function findArea(text: string): { name: string; evidence: string } | null {
  let best: { area: Area; evidence: string; rank: number; index: number } | null = null;
  for (const area of AREAS) {
    for (const alias of area.aliases) {
      const pattern = alias.replace(/[.]/g, "\\.").replace(/[ -]/g, "[\\s-]*");
      const re = new RegExp(`(?<![a-z0-9])${pattern}(?![a-z0-9])`, "gi");
      for (const m of text.matchAll(re)) {
        const isLandmark = LANDMARK_BEFORE.test(text.slice(Math.max(0, m.index - 24), m.index));
        // Specific beats broad; a landmark ("close to Chevron") loses to both.
        const rank = (isLandmark ? 0 : 1000) + (area.broad ? 0 : 500) + alias.length;
        if (!best || rank > best.rank || (rank === best.rank && m.index < best.index)) {
          best = { area, evidence: m[0], rank, index: m.index };
        }
      }
    }
  }
  return best && { name: best.area.name, evidence: best.evidence };
}
