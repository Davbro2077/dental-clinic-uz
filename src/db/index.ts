import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

let cachedDb: NeonHttpDatabase<typeof schema> | null = null;
let cachedUrl: string | undefined;

export function getCleanDatabaseUrl(): string | null {
  const raw = process.env.DATABASE_URL?.trim();
  if (!raw) return null;
  const cleaned = raw.replace(/^["']+|["']+$/g, "").trim();
  return cleaned || null;
}

export function getNeonDb(): NeonHttpDatabase<typeof schema> | null {
  const url = getCleanDatabaseUrl();
  if (!url) return null;

  if (!cachedDb || cachedUrl !== url) {
    try {
      const sql = neon(url);
      cachedDb = drizzle(sql, { schema });
      cachedUrl = url;
    } catch (err) {
      console.error("Invalid DATABASE_URL format:", err);
      return null;
    }
  }
  return cachedDb;
}
