import {
  buildReply, describeHome, findMatches, formatPrice, homeCode, trackerCsv,
  type ExtractResult, type FactField, type HomeMatch, type ListingFacts, type MatchAdvert, type ReplyCheck,
} from "@pse/listing-check";
import { getDb, type Query } from "./db";
import type { StoredPhoto } from "./photos";

interface Advert extends MatchAdvert {
  id: number;
  sender: string;
  evidence: Partial<Record<FactField, string>>;
  warnings: string[];
  readBy: string;
  link: "new" | "auto" | "confirmed";
  linkReasons: string[];
  receivedAt: Date;
  photoIds: number[];
}

export interface AdvertView {
  id: number;
  text: string;
  sender: string;
  receivedAt: string;
  facts: ListingFacts;
  evidence: Partial<Record<FactField, string>>;
  warnings: string[];
  readBy: string;
  photoIds: number[];
  link: Advert["link"];
  linkReasons: string[];
  home: {
    code: string;
    id: number;
    adverts: Array<{ id: number; sender: string; receivedAt: string; price: string; photoId: number | null }>;
    checks: Array<{ status: ReplyCheck["status"]; source: string; at: string }>;
  };
  maybe: Array<{ homeId: number; code: string; label: string; price: string; lastSeen: string; reasons: string[]; differences: string[]; photoIds: number[] }>;
  reply: string;
}

export interface HomeSummary {
  id: number;
  code: string;
  latestAdvertId: number;
  label: string;
  prices: string[];
  timesSeen: number;
  lastSeen: string;
  status: ReplyCheck["status"] | null;
  checkedAt: string | null;
  photoId: number | null;
  needsAnswer: boolean;
}

export class NotFound extends Error {}

async function loadAdverts(q: Query): Promise<Advert[]> {
  const [adverts, photos] = [
    await q("SELECT * FROM listing_check.adverts ORDER BY received_at, id"),
    await q("SELECT id, advert_id, dhash, phash FROM listing_check.photos ORDER BY id"),
  ];
  const byAdvert = new Map<number, typeof photos>();
  for (const p of photos) byAdvert.set(p.advert_id as number, [...(byAdvert.get(p.advert_id as number) ?? []), p]);
  return adverts.map((r) => {
    const mine = byAdvert.get(r.id as number) ?? [];
    return {
      id: r.id as number,
      homeId: r.home_id as number,
      sender: r.sender as string,
      text: r.raw_text as string,
      facts: r.facts as ListingFacts,
      evidence: r.evidence as Advert["evidence"],
      warnings: r.warnings as string[],
      readBy: r.read_by as string,
      link: r.link as Advert["link"],
      linkReasons: r.link_reasons as string[],
      receivedAt: new Date(r.received_at as string),
      photoIds: mine.map((p) => p.id as number),
      photos: mine.filter((p) => p.dhash && p.phash).map((p) => ({ dhash: p.dhash as string, phash: p.phash as string })),
    };
  });
}

function pick(adverts: Advert[], id: number): Advert {
  const found = adverts.find((a) => a.id === id);
  if (!found) throw new NotFound("That listing no longer exists.");
  return found;
}

async function rejectedHomes(q: Query, advertId: number): Promise<number[]> {
  return (await q("SELECT home_id FROM listing_check.not_same WHERE advert_id = $1", [advertId])).map((r) => r.home_id as number);
}

function matchesFor(advert: Advert, all: Advert[], rejected: number[]): HomeMatch[] {
  const others = all.filter((a) => a.id !== advert.id);
  return findMatches(advert, others, [...rejected, advert.homeId]);
}

async function moveTo(q: Query, advert: Advert, homeId: number, link: Advert["link"], reasons: string[]) {
  await q("UPDATE listing_check.adverts SET home_id = $2, link = $3, link_reasons = $4 WHERE id = $1", [advert.id, homeId, link, JSON.stringify(reasons)]);
  if (homeId === advert.homeId) return;
  // Availability checks belong to the building, so they follow when the old record empties out.
  const left = await q("SELECT 1 FROM listing_check.adverts WHERE home_id = $1 LIMIT 1", [advert.homeId]);
  if (left.length === 0) {
    await q("UPDATE listing_check.checks SET home_id = $2 WHERE home_id = $1", [advert.homeId, homeId]);
    await q("DELETE FROM listing_check.homes WHERE id = $1", [advert.homeId]);
  }
}

async function newHome(q: Query): Promise<number> {
  return (await q("INSERT INTO listing_check.homes DEFAULT VALUES RETURNING id"))[0].id as number;
}

/** Attaches an advert that stands alone to a home it clearly matches. */
async function autoLink(q: Query, advertId: number) {
  const all = await loadAdverts(q);
  const advert = pick(all, advertId);
  if (advert.link === "confirmed" || all.some((a) => a.id !== advertId && a.homeId === advert.homeId)) return;
  const best = matchesFor(advert, all, await rejectedHomes(q, advertId))[0];
  if (best?.level === "same") await moveTo(q, advert, best.homeId, "auto", best.reasons);
}

// One writer at a time, so two copies arriving together can't both become "new".
const lock = (q: Query) => q("SELECT pg_advisory_xact_lock(724301)");

async function change<T>(work: (q: Query) => Promise<T>): Promise<T> {
  return (await getDb()).transaction(async (q) => {
    await lock(q);
    return work(q);
  });
}

export async function addAdvert(input: { text: string; sender: string; read: ExtractResult & { readBy: string }; photos: StoredPhoto[] }): Promise<AdvertView> {
  return change(async (q) => {
    const homeId = await newHome(q);
    const [{ id }] = await q(
      `INSERT INTO listing_check.adverts (home_id, sender, raw_text, facts, evidence, warnings, read_by, link)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'new') RETURNING id`,
      [homeId, input.sender, input.text, JSON.stringify(input.read.facts), JSON.stringify(input.read.evidence), JSON.stringify(input.read.warnings), input.read.readBy]
    );
    for (const p of input.photos) {
      await q("INSERT INTO listing_check.photos (advert_id, dhash, phash, image) VALUES ($1, $2, $3, $4)", [id, p.print?.dhash ?? null, p.print?.phash ?? null, p.image]);
    }
    await autoLink(q, id as number);
    return view(q, id as number);
  });
}

export async function getAdvert(id: number): Promise<AdvertView> {
  return view((await getDb()).query, id);
}

export async function correctFacts(id: number, facts: ListingFacts): Promise<AdvertView> {
  return change(async (q) => {
    const all = await loadAdverts(q);
    const advert = pick(all, id);
    const stillMissing = advert.warnings.filter(
      (w) => !(w.startsWith("No price") && facts.price !== null) && !(w.includes("rent or sale") && facts.deal) && !(w.startsWith("No Lagos") && facts.area)
    );
    // A corrected fact no longer rests on the words it was first read from.
    const evidence = Object.fromEntries(Object.entries(advert.evidence).filter(([k]) => facts[k as FactField] === advert.facts[k as FactField]));
    await q("UPDATE listing_check.adverts SET facts = $2, warnings = $3, evidence = $4 WHERE id = $1", [id, JSON.stringify(facts), JSON.stringify(stillMissing), JSON.stringify(evidence)]);
    if (advert.link === "auto") {
      // The automatic match was made on the old details, so make it again.
      const kept = findMatches({ ...advert, facts }, all.filter((a) => a.id !== id && a.homeId === advert.homeId))[0];
      if (kept?.level !== "same") await moveTo(q, advert, await newHome(q), "new", []);
    }
    await autoLink(q, id);
    return view(q, id);
  });
}

export async function answerSame(id: number, homeId: number): Promise<AdvertView> {
  return change(async (q) => {
    const all = await loadAdverts(q);
    const advert = pick(all, id);
    if (!all.some((a) => a.homeId === homeId)) throw new NotFound("That home no longer exists.");
    const reasons = matchesFor(advert, all, [])[0]?.homeId === homeId ? matchesFor(advert, all, [])[0].reasons : advert.linkReasons;
    await q("DELETE FROM listing_check.not_same WHERE advert_id = $1 AND home_id = $2", [id, homeId]);
    await moveTo(q, advert, homeId, "confirmed", reasons);
    return view(q, id);
  });
}

export async function answerDifferent(id: number, homeId: number): Promise<AdvertView> {
  return change(async (q) => {
    const all = await loadAdverts(q);
    const advert = pick(all, id);
    if (advert.homeId === homeId) {
      if (!all.some((a) => a.id !== id && a.homeId === homeId)) throw new NotFound("There is nothing to separate this listing from.");
      await moveTo(q, advert, await newHome(q), "new", []);
    }
    await q("INSERT INTO listing_check.not_same (advert_id, home_id) SELECT $1, id FROM listing_check.homes WHERE id = $2 ON CONFLICT DO NOTHING", [id, homeId]);
    return view(q, id);
  });
}

export async function recordCheck(id: number, status: ReplyCheck["status"], source: string): Promise<AdvertView> {
  return change(async (q) => {
    const rows = await q("SELECT home_id FROM listing_check.adverts WHERE id = $1", [id]);
    if (!rows.length) throw new NotFound("That listing no longer exists.");
    await q("INSERT INTO listing_check.checks (home_id, status, source) VALUES ($1, $2, $3)", [rows[0].home_id, status, source]);
    return view(q, id);
  });
}

const removeEmptyHomes = (q: Query) =>
  q("DELETE FROM listing_check.homes h WHERE NOT EXISTS (SELECT 1 FROM listing_check.adverts a WHERE a.home_id = h.id)");

export async function deleteAdvert(id: number): Promise<void> {
  await change(async (q) => {
    await q("DELETE FROM listing_check.adverts WHERE id = $1", [id]);
    await removeEmptyHomes(q);
  });
}

export async function deleteSender(sender: string): Promise<number> {
  return change(async (q) => {
    const gone = await q("DELETE FROM listing_check.adverts WHERE lower(sender) = lower($1) RETURNING id", [sender]);
    await removeEmptyHomes(q);
    return gone.length;
  });
}

export async function getPhoto(id: number): Promise<Uint8Array> {
  const rows = await (await getDb()).query("SELECT image FROM listing_check.photos WHERE id = $1", [id]);
  if (!rows.length) throw new NotFound("That photo no longer exists.");
  return rows[0].image as Uint8Array;
}

export async function exportCsv(): Promise<string> {
  return trackerCsv((await loadAdverts((await getDb()).query)).map((a) => ({ at: a.receivedAt, sender: a.sender, homeId: a.homeId, facts: a.facts })));
}

const priceOf = (f: ListingFacts) => formatPrice(f.price, f.currency, f.per);

async function view(q: Query, id: number): Promise<AdvertView> {
  const all = await loadAdverts(q);
  const advert = pick(all, id);
  const siblings = all.filter((a) => a.homeId === advert.homeId);
  const checks = (await q("SELECT status, source, checked_at FROM listing_check.checks WHERE home_id = $1 ORDER BY checked_at DESC, id DESC", [advert.homeId])).map(
    (r) => ({ status: r.status as ReplyCheck["status"], source: r.source as string, at: new Date(r.checked_at as string) })
  );
  const maybe =
    advert.link === "new" && siblings.length === 1
      ? matchesFor(advert, all, await rejectedHomes(q, id)).slice(0, 3).map((m) => ({ m, latest: all.filter((a) => a.homeId === m.homeId).at(-1)! }))
      : [];
  return {
    id: advert.id,
    text: advert.text,
    sender: advert.sender,
    receivedAt: advert.receivedAt.toISOString(),
    facts: advert.facts,
    evidence: advert.evidence,
    warnings: advert.warnings,
    readBy: advert.readBy,
    photoIds: advert.photoIds,
    link: advert.link,
    linkReasons: advert.linkReasons,
    home: {
      id: advert.homeId,
      code: homeCode(advert.homeId),
      adverts: siblings.map((a) => ({ id: a.id, sender: a.sender, receivedAt: a.receivedAt.toISOString(), price: priceOf(a.facts), photoId: a.photoIds[0] ?? null })),
      checks: checks.map((c) => ({ ...c, at: c.at.toISOString() })),
    },
    maybe: maybe.map(({ m, latest }) => ({
      homeId: m.homeId,
      code: homeCode(m.homeId),
      label: describeHome(latest.facts),
      price: priceOf(latest.facts),
      lastSeen: latest.receivedAt.toISOString(),
      reasons: m.reasons,
      differences: m.differences,
      photoIds: latest.photoIds.slice(0, 3),
    })),
    reply: buildReply({
      facts: advert.facts,
      adverts: siblings.map((a) => ({ facts: a.facts, at: a.receivedAt })),
      checks,
      maybe: maybe[0] ? { facts: maybe[0].latest.facts, lastSeen: maybe[0].latest.receivedAt } : null,
      now: new Date(),
    }),
  };
}

export async function listHomes(): Promise<{ homes: HomeSummary[]; totals: { adverts: number; homes: number; repeats: number; priceConflicts: number } }> {
  const q = (await getDb()).query;
  const all = await loadAdverts(q);
  const lastCheck = new Map(
    (await q("SELECT DISTINCT ON (home_id) home_id, status, checked_at FROM listing_check.checks WHERE status <> 'no_answer' ORDER BY home_id, checked_at DESC, id DESC")).map((r) => [r.home_id as number, r])
  );
  const rejected = new Map<number, number[]>();
  for (const r of await q("SELECT advert_id, home_id FROM listing_check.not_same")) {
    rejected.set(r.advert_id as number, [...(rejected.get(r.advert_id as number) ?? []), r.home_id as number]);
  }
  const groups = new Map<number, Advert[]>();
  for (const a of all) groups.set(a.homeId, [...(groups.get(a.homeId) ?? []), a]);

  const homes = [...groups.entries()].map(([id, adverts]): HomeSummary => {
    const latest = adverts.at(-1)!;
    const check = lastCheck.get(id);
    // Only compare with earlier adverts, so a pair is asked about once, on the newer one.
    const earlier = all.slice(0, all.indexOf(latest));
    return {
      id,
      code: homeCode(id),
      latestAdvertId: latest.id,
      label: describeHome(latest.facts),
      prices: [...new Set(adverts.filter((a) => a.facts.price !== null).map((a) => priceOf(a.facts)))],
      timesSeen: adverts.length,
      lastSeen: latest.receivedAt.toISOString(),
      status: (check?.status as ReplyCheck["status"]) ?? null,
      checkedAt: check ? new Date(check.checked_at as string).toISOString() : null,
      photoId: adverts.flatMap((a) => a.photoIds)[0] ?? null,
      needsAnswer: adverts.length === 1 && latest.link === "new" && matchesFor(latest, earlier, rejected.get(latest.id) ?? []).length > 0,
    };
  });
  homes.sort((a, b) => b.lastSeen.localeCompare(a.lastSeen));
  return {
    homes,
    totals: { adverts: all.length, homes: homes.length, repeats: all.length - homes.length, priceConflicts: homes.filter((h) => h.prices.length > 1).length },
  };
}
