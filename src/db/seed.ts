import "dotenv/config";
import { config } from "dotenv";
import { count } from "drizzle-orm";
import { getNeonDb } from "./index";
import { qaEntries, services, siteContent } from "./schema";
import {
  DEFAULT_QA_ENTRIES,
  DEFAULT_SERVICES,
  DEFAULT_SITE_CONTENT,
} from "../lib/defaults";

config({ path: ".env.local" });

async function seed() {
  const db = getNeonDb();
  if (!db) {
    console.error("DATABASE_URL не задан в .env.local — seed пропущен.");
    process.exit(1);
  }

  for (const [key, value] of Object.entries(DEFAULT_SITE_CONTENT)) {
    await db
      .insert(siteContent)
      .values({ key, value })
      .onConflictDoNothing({ target: siteContent.key });
  }

  const [{ value: serviceCount }] = await db
    .select({ value: count() })
    .from(services);
  if (serviceCount === 0) {
    await db.insert(services).values(
      DEFAULT_SERVICES.map((s) => ({
        title: s.title,
        category: s.category,
        description: s.description,
        priceUzs: s.priceUzs,
        durationMin: s.durationMin,
        isPopular: s.isPopular,
        sortOrder: s.sortOrder,
      }))
    );
  }

  const [{ value: qaCount }] = await db
    .select({ value: count() })
    .from(qaEntries);
  if (qaCount === 0) {
    await db.insert(qaEntries).values(
      DEFAULT_QA_ENTRIES.map((q) => ({
        question: q.question,
        normalizedQuestion: q.normalizedQuestion,
        answer: q.answer,
        source: q.source,
        usageCount: q.usageCount,
      }))
    );
  }

  console.log("Neon PostgreSQL seed для ORIS ATELIER успешно выполнен.");
}

seed().catch((err) => {
  console.error("Ошибка seed:", err);
  process.exit(1);
});
