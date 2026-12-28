import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema/index";

export * from "./schema/index";

export function createDbClient(databaseUrl = process.env.DATABASE_URL) {
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not configured. Please set it in .env.local.");
  }
  const sql = neon(databaseUrl);
  return drizzle(sql, { schema });
}
