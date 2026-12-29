import { mkdirSync } from "node:fs";
import path from "node:path";

export type Row = Record<string, unknown>;
export type Query = (sql: string, params?: unknown[]) => Promise<Row[]>;

interface Db {
  query: Query;
  transaction<T>(work: (query: Query) => Promise<T>): Promise<T>;
}

// Kept out of "public" so hosted Postgres services don't expose it through an automatic API.
const SCHEMA = `
CREATE SCHEMA IF NOT EXISTS listing_check;
CREATE TABLE IF NOT EXISTS listing_check.homes (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS listing_check.adverts (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  home_id INTEGER NOT NULL REFERENCES listing_check.homes(id),
  sender TEXT NOT NULL,
  raw_text TEXT NOT NULL,
  facts JSONB NOT NULL,
  evidence JSONB NOT NULL,
  warnings JSONB NOT NULL,
  read_by TEXT NOT NULL,
  link TEXT NOT NULL CHECK (link IN ('new', 'auto', 'confirmed')),
  link_reasons JSONB NOT NULL DEFAULT '[]',
  received_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS adverts_home_idx ON listing_check.adverts(home_id);
CREATE TABLE IF NOT EXISTS listing_check.photos (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  advert_id INTEGER NOT NULL REFERENCES listing_check.adverts(id) ON DELETE CASCADE,
  dhash TEXT,
  phash TEXT,
  image BYTEA NOT NULL
);
CREATE INDEX IF NOT EXISTS photos_advert_idx ON listing_check.photos(advert_id);
CREATE TABLE IF NOT EXISTS listing_check.checks (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  home_id INTEGER NOT NULL REFERENCES listing_check.homes(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('available', 'gone', 'no_answer')),
  source TEXT NOT NULL,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS checks_home_idx ON listing_check.checks(home_id);
CREATE TABLE IF NOT EXISTS listing_check.not_same (
  advert_id INTEGER NOT NULL REFERENCES listing_check.adverts(id) ON DELETE CASCADE,
  home_id INTEGER NOT NULL REFERENCES listing_check.homes(id) ON DELETE CASCADE,
  PRIMARY KEY (advert_id, home_id)
);
`;

async function openPostgres(url: string): Promise<Db> {
  const { Pool } = await import("pg");
  const pool = new Pool({ connectionString: url, max: 3 });
  // Hosted Postgres drops idle connections. Without a listener that would crash the server; the pool reconnects itself.
  pool.on("error", (err) => console.warn("Listing Check: idle database connection closed:", err.message));
  await pool.query(SCHEMA);
  return {
    query: async (sql, params) => (await pool.query(sql, params)).rows,
    async transaction(work) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const result = await work(async (sql, params) => (await client.query(sql, params)).rows);
        await client.query("COMMIT");
        return result;
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      } finally {
        client.release();
      }
    },
  };
}

async function openLocal(): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = path.resolve(process.env.CHECK_DATA_DIR || ".data/listing-check");
  mkdirSync(dir, { recursive: true });
  const db = await PGlite.create(dir);
  await db.exec(SCHEMA);
  return {
    query: async (sql, params) => (await db.query<Row>(sql, params)).rows,
    transaction: (work) => db.transaction((tx) => work(async (sql, params) => (await tx.query<Row>(sql, params)).rows)),
  };
}

const holder = globalThis as unknown as { __listingCheckDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  if (!holder.__listingCheckDb) {
    const url = process.env.DATABASE_URL;
    if (!url && process.env.VERCEL) {
      // Vercel wipes local files between requests, so saving there would lose data silently.
      return Promise.reject(new Error("Set DATABASE_URL to a Postgres database before using Listing Check on Vercel."));
    }
    holder.__listingCheckDb = (url ? openPostgres(url) : openLocal()).catch((err) => {
      holder.__listingCheckDb = undefined;
      throw err;
    });
  }
  return holder.__listingCheckDb;
}
