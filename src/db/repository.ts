import fs from "fs/promises";
import os from "os";
import path from "path";
import { asc, count, desc, eq, sql } from "drizzle-orm";
import { neon } from "@neondatabase/serverless";
import { getCleanDatabaseUrl, getNeonDb } from "./index";
import {
  chatMessages,
  feedbackRequests,
  qaEntries,
  services,
  siteContent,
} from "./schema";
import {
  DEFAULT_QA_ENTRIES,
  DEFAULT_SERVICES,
  DEFAULT_SITE_CONTENT,
} from "@/lib/defaults";
import { normalizeQuestion } from "@/lib/format";
import type {
  ChatMessageItem,
  FeedbackItem,
  QaEntryItem,
  ServiceItem,
  SiteContentMap,
} from "@/lib/types";

interface LocalStore {
  content: SiteContentMap;
  services: ServiceItem[];
  qaEntries: QaEntryItem[];
  chatMessages: ChatMessageItem[];
  feedbackRequests: FeedbackItem[];
  counters: {
    services: number;
    qaEntries: number;
    chatMessages: number;
    feedbackRequests: number;
  };
}

const LOCAL_DB_PATH = process.env.VERCEL
  ? path.join(os.tmpdir(), "dental-clinic-uz-data", "local-db.json")
  : path.join(process.cwd(), ".data", "local-db.json");

const STOP_WORDS = new Set([
  "и",
  "в",
  "во",
  "на",
  "по",
  "у",
  "к",
  "с",
  "со",
  "о",
  "об",
  "от",
  "до",
  "за",
  "из",
  "для",
  "ли",
  "вас",
  "вы",
  "мне",
  "мой",
  "моя",
  "зуб",
  "зубы",
  "зубов",
  "клиника",
  "клинике",
  "это",
  "что",
  "как",
  "где",
  "есть",
  "можно",
  "нужно",
  "пожалуйста",
  "здравствуйте",
  "привет",
]);

function extractTokens(normalized: string): string[] {
  return normalized
    .split(" ")
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function computeQuestionSimilarity(
  inputNorm: string,
  entryNorm: string
): number {
  if (!inputNorm || !entryNorm) return 0;
  if (inputNorm === entryNorm) return 1.0;

  if (
    inputNorm.length >= 10 &&
    entryNorm.length >= 10 &&
    (entryNorm.includes(inputNorm) || inputNorm.includes(entryNorm))
  ) {
    return 0.85;
  }

  const aTokens = new Set(extractTokens(inputNorm));
  const bTokens = new Set(extractTokens(entryNorm));
  if (aTokens.size === 0 || bTokens.size === 0) return 0;

  let overlap = 0;
  for (const t of aTokens) {
    if (bTokens.has(t)) {
      overlap += 1;
    } else if (t.length >= 5) {
      const stem = t.slice(0, 5);
      for (const bt of bTokens) {
        if (bt.length >= 5 && bt.startsWith(stem)) {
          overlap += 0.85;
          break;
        }
      }
    }
  }

  const unionSize =
    aTokens.size + bTokens.size - Math.min(overlap, aTokens.size);
  const jaccard = unionSize > 0 ? overlap / unionSize : 0;
  const containment = overlap / Math.min(aTokens.size, bTokens.size);
  return Math.max(jaccard, containment * 0.85);
}

async function readLocalStore(): Promise<LocalStore> {
  try {
    const raw = await fs.readFile(LOCAL_DB_PATH, "utf-8");
    return JSON.parse(raw) as LocalStore;
  } catch {
    const initial: LocalStore = {
      content: { ...DEFAULT_SITE_CONTENT },
      services: DEFAULT_SERVICES.map((s) => ({ ...s })),
      qaEntries: DEFAULT_QA_ENTRIES.map((q) => ({ ...q })),
      chatMessages: [],
      feedbackRequests: [],
      counters: {
        services: DEFAULT_SERVICES.length + 1,
        qaEntries: DEFAULT_QA_ENTRIES.length + 1,
        chatMessages: 1,
        feedbackRequests: 1,
      },
    };
    await writeLocalStore(initial);
    return initial;
  }
}

async function writeLocalStore(store: LocalStore): Promise<void> {
  await fs.mkdir(path.dirname(LOCAL_DB_PATH), { recursive: true });
  await fs.writeFile(LOCAL_DB_PATH, JSON.stringify(store, null, 2), "utf-8");
}

let neonBootstrapped = false;

async function ensureNeonTablesExist() {
  const url = getCleanDatabaseUrl();
  if (!url) return;
  const client = neon(url);

  await client`
    CREATE TABLE IF NOT EXISTS dental_site_content (
      key text PRIMARY KEY,
      value text NOT NULL,
      updated_at timestamp NOT NULL DEFAULT now()
    )
  `;

  await client`
    CREATE TABLE IF NOT EXISTS dental_services (
      id serial PRIMARY KEY,
      title text NOT NULL,
      category text NOT NULL,
      description text NOT NULL,
      price_uzs integer NOT NULL,
      duration_min integer NOT NULL,
      is_popular boolean NOT NULL DEFAULT false,
      sort_order integer NOT NULL DEFAULT 0,
      created_at timestamp NOT NULL DEFAULT now()
    )
  `;

  await client`
    CREATE TABLE IF NOT EXISTS dental_qa_entries (
      id serial PRIMARY KEY,
      question text NOT NULL,
      normalized_question text NOT NULL,
      answer text NOT NULL,
      source text NOT NULL DEFAULT 'admin',
      usage_count integer NOT NULL DEFAULT 0,
      created_at timestamp NOT NULL DEFAULT now(),
      updated_at timestamp NOT NULL DEFAULT now()
    )
  `;

  await client`
    CREATE TABLE IF NOT EXISTS dental_chat_messages (
      id serial PRIMARY KEY,
      session_id text NOT NULL,
      role text NOT NULL,
      content text NOT NULL,
      source text NOT NULL DEFAULT 'user',
      qa_entry_id integer REFERENCES dental_qa_entries(id) ON DELETE SET NULL,
      is_edited boolean NOT NULL DEFAULT false,
      created_at timestamp NOT NULL DEFAULT now(),
      updated_at timestamp NOT NULL DEFAULT now()
    )
  `;

  await client`
    CREATE TABLE IF NOT EXISTS dental_feedback_requests (
      id serial PRIMARY KEY,
      name text NOT NULL,
      phone text NOT NULL,
      treatment_area text NOT NULL,
      message text NOT NULL,
      selected_services text NOT NULL DEFAULT '',
      estimated_uzs integer NOT NULL DEFAULT 0,
      source text NOT NULL DEFAULT 'website',
      status text NOT NULL DEFAULT 'new',
      telegram_sent boolean NOT NULL DEFAULT false,
      created_at timestamp NOT NULL DEFAULT now()
    )
  `;
}

async function ensureNeonBootstrapped(): Promise<boolean> {
  const db = getNeonDb();
  if (!db) return false;
  if (neonBootstrapped) return true;

  try {
    await ensureNeonTablesExist();

    const [{ value: contentCount }] = await db
      .select({ value: count() })
      .from(siteContent);
    if (contentCount === 0) {
      for (const [key, value] of Object.entries(DEFAULT_SITE_CONTENT)) {
        await db
          .insert(siteContent)
          .values({ key, value })
          .onConflictDoNothing({ target: siteContent.key });
      }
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

    neonBootstrapped = true;
    return true;
  } catch (err) {
    neonBootstrapped = false;
    console.warn("Neon unreachable or bootstrap warning, using local fallback:", err);
    return false;
  }
}

// ==========================================
// SITE CONTENT
// ==========================================
export async function getSiteContent(): Promise<SiteContentMap> {
  const db = getNeonDb();
  if (db && (await ensureNeonBootstrapped())) {
    try {
      const rows = await db.select().from(siteContent);
      const map: Record<string, string> = { ...DEFAULT_SITE_CONTENT };
      for (const row of rows) {
        map[row.key] = row.value;
      }
      return map as unknown as SiteContentMap;
    } catch (err) {
      console.warn("Neon read siteContent fallback:", err);
    }
  }

  const store = await readLocalStore();
  return { ...DEFAULT_SITE_CONTENT, ...store.content };
}

export async function updateSiteContent(
  updates: Partial<SiteContentMap>
): Promise<SiteContentMap> {
  const db = getNeonDb();
  if (db && (await ensureNeonBootstrapped())) {
    try {
      for (const [key, value] of Object.entries(updates)) {
        if (typeof value !== "string") continue;
        await db
          .insert(siteContent)
          .values({ key, value, updatedAt: new Date() })
          .onConflictDoUpdate({
            target: siteContent.key,
            set: { value, updatedAt: new Date() },
          });
      }
      return getSiteContent();
    } catch (err) {
      console.warn("Neon update siteContent fallback:", err);
    }
  }

  const store = await readLocalStore();
  store.content = { ...store.content, ...updates };
  await writeLocalStore(store);
  return store.content;
}

// ==========================================
// SERVICES
// ==========================================
export async function listServices(): Promise<ServiceItem[]> {
  const db = getNeonDb();
  if (db && (await ensureNeonBootstrapped())) {
    try {
      const rows = await db
        .select()
        .from(services)
        .orderBy(asc(services.sortOrder), asc(services.id));
      return rows.map((r) => ({
        id: r.id,
        title: r.title,
        category: r.category,
        description: r.description,
        priceUzs: r.priceUzs,
        durationMin: r.durationMin,
        isPopular: r.isPopular,
        sortOrder: r.sortOrder,
      }));
    } catch (err) {
      console.warn("Neon listServices fallback:", err);
    }
  }

  const store = await readLocalStore();
  return [...store.services].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.id - b.id
  );
}

export async function createService(input: {
  title: string;
  category: string;
  description: string;
  priceUzs: number;
  durationMin: number;
  isPopular?: boolean;
}): Promise<ServiceItem> {
  const db = getNeonDb();
  if (db && (await ensureNeonBootstrapped())) {
    try {
      const [created] = await db
        .insert(services)
        .values({
          title: input.title,
          category: input.category,
          description: input.description,
          priceUzs: input.priceUzs,
          durationMin: input.durationMin,
          isPopular: Boolean(input.isPopular),
          sortOrder: 50,
        })
        .returning();
      return {
        id: created.id,
        title: created.title,
        category: created.category,
        description: created.description,
        priceUzs: created.priceUzs,
        durationMin: created.durationMin,
        isPopular: created.isPopular,
        sortOrder: created.sortOrder,
      };
    } catch (err) {
      console.warn("Neon createService fallback:", err);
    }
  }

  const store = await readLocalStore();
  const created: ServiceItem = {
    id: store.counters.services++,
    title: input.title,
    category: input.category,
    description: input.description,
    priceUzs: input.priceUzs,
    durationMin: input.durationMin,
    isPopular: Boolean(input.isPopular),
    sortOrder: store.services.length + 1,
  };
  store.services.push(created);
  await writeLocalStore(store);
  return created;
}

export async function updateService(
  id: number,
  patch: Partial<Omit<ServiceItem, "id">>
): Promise<ServiceItem | null> {
  const db = getNeonDb();
  if (db && (await ensureNeonBootstrapped())) {
    try {
      const [updated] = await db
        .update(services)
        .set(patch)
        .where(eq(services.id, id))
        .returning();
      if (!updated) return null;
      return {
        id: updated.id,
        title: updated.title,
        category: updated.category,
        description: updated.description,
        priceUzs: updated.priceUzs,
        durationMin: updated.durationMin,
        isPopular: updated.isPopular,
        sortOrder: updated.sortOrder,
      };
    } catch (err) {
      console.warn("Neon updateService fallback:", err);
    }
  }

  const store = await readLocalStore();
  const idx = store.services.findIndex((s) => s.id === id);
  if (idx === -1) return null;
  store.services[idx] = { ...store.services[idx], ...patch };
  await writeLocalStore(store);
  return store.services[idx];
}

export async function deleteService(id: number): Promise<boolean> {
  const db = getNeonDb();
  if (db && (await ensureNeonBootstrapped())) {
    try {
      const deleted = await db
        .delete(services)
        .where(eq(services.id, id))
        .returning({ id: services.id });
      return deleted.length > 0;
    } catch (err) {
      console.warn("Neon deleteService fallback:", err);
    }
  }

  const store = await readLocalStore();
  const prevLen = store.services.length;
  store.services = store.services.filter((s) => s.id !== id);
  await writeLocalStore(store);
  return store.services.length < prevLen;
}

// ==========================================
// Q&A KNOWLEDGE BASE
// ==========================================
export async function listQaEntries(): Promise<QaEntryItem[]> {
  const db = getNeonDb();
  if (db && (await ensureNeonBootstrapped())) {
    try {
      const rows = await db
        .select()
        .from(qaEntries)
        .orderBy(desc(qaEntries.updatedAt), desc(qaEntries.id));
      return rows.map((r) => ({
        id: r.id,
        question: r.question,
        normalizedQuestion: r.normalizedQuestion,
        answer: r.answer,
        source: r.source === "ai" ? "ai" : "admin",
        usageCount: r.usageCount,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
      }));
    } catch (err) {
      console.warn("Neon listQaEntries fallback:", err);
    }
  }

  const store = await readLocalStore();
  return [...store.qaEntries].sort((a, b) => b.id - a.id);
}

export async function findBestQaMatch(
  question: string
): Promise<QaEntryItem | null> {
  const norm = normalizeQuestion(question);
  if (!norm) return null;

  const entries = await listQaEntries();
  let bestEntry: QaEntryItem | null = null;
  let bestScore = 0;

  for (const entry of entries) {
    const baseScore = computeQuestionSimilarity(
      norm,
      entry.normalizedQuestion || normalizeQuestion(entry.question)
    );
    const weighted = entry.source === "admin" ? baseScore + 0.05 : baseScore;
    if (baseScore >= 0.58 && weighted > bestScore) {
      bestScore = weighted;
      bestEntry = entry;
    }
  }

  if (bestEntry) {
    const db = getNeonDb();
    if (db && neonBootstrapped) {
      try {
        await db
          .update(qaEntries)
          .set({ usageCount: sql`${qaEntries.usageCount} + 1` })
          .where(eq(qaEntries.id, bestEntry.id));
        return bestEntry;
      } catch {
        // fallback below
      }
    }
    const store = await readLocalStore();
    const target = store.qaEntries.find((q) => q.id === bestEntry?.id);
    if (target) {
      target.usageCount += 1;
      await writeLocalStore(store);
    }
  }

  return bestEntry;
}

export async function createQaEntry(input: {
  question: string;
  answer: string;
  source: "admin" | "ai";
}): Promise<QaEntryItem> {
  const normalizedQuestion = normalizeQuestion(input.question);
  const db = getNeonDb();
  if (db && (await ensureNeonBootstrapped())) {
    try {
      const [created] = await db
        .insert(qaEntries)
        .values({
          question: input.question,
          normalizedQuestion,
          answer: input.answer,
          source: input.source,
          usageCount: input.source === "ai" ? 1 : 0,
        })
        .returning();
      return {
        id: created.id,
        question: created.question,
        normalizedQuestion: created.normalizedQuestion,
        answer: created.answer,
        source: created.source === "ai" ? "ai" : "admin",
        usageCount: created.usageCount,
        createdAt: created.createdAt.toISOString(),
        updatedAt: created.updatedAt.toISOString(),
      };
    } catch (err) {
      console.warn("Neon createQaEntry fallback:", err);
    }
  }

  const store = await readLocalStore();
  const now = new Date().toISOString();
  const created: QaEntryItem = {
    id: store.counters.qaEntries++,
    question: input.question,
    normalizedQuestion,
    answer: input.answer,
    source: input.source,
    usageCount: input.source === "ai" ? 1 : 0,
    createdAt: now,
    updatedAt: now,
  };
  store.qaEntries.unshift(created);
  await writeLocalStore(store);
  return created;
}

export async function updateQaEntry(
  id: number,
  patch: { question?: string; answer?: string; source?: "admin" | "ai" }
): Promise<QaEntryItem | null> {
  const db = getNeonDb();
  if (db && (await ensureNeonBootstrapped())) {
    try {
      const values: Partial<typeof qaEntries.$inferInsert> = {
        updatedAt: new Date(),
      };
      if (patch.question !== undefined) {
        values.question = patch.question;
        values.normalizedQuestion = normalizeQuestion(patch.question);
      }
      if (patch.answer !== undefined) values.answer = patch.answer;
      if (patch.source !== undefined) values.source = patch.source;

      const [updated] = await db
        .update(qaEntries)
        .set(values)
        .where(eq(qaEntries.id, id))
        .returning();
      if (!updated) return null;
      return {
        id: updated.id,
        question: updated.question,
        normalizedQuestion: updated.normalizedQuestion,
        answer: updated.answer,
        source: updated.source === "ai" ? "ai" : "admin",
        usageCount: updated.usageCount,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      };
    } catch (err) {
      console.warn("Neon updateQaEntry fallback:", err);
    }
  }

  const store = await readLocalStore();
  const idx = store.qaEntries.findIndex((q) => q.id === id);
  if (idx === -1) return null;
  const current = store.qaEntries[idx];
  store.qaEntries[idx] = {
    ...current,
    question: patch.question ?? current.question,
    normalizedQuestion: patch.question
      ? normalizeQuestion(patch.question)
      : current.normalizedQuestion,
    answer: patch.answer ?? current.answer,
    source: patch.source ?? current.source,
    updatedAt: new Date().toISOString(),
  };
  await writeLocalStore(store);
  return store.qaEntries[idx];
}

export async function deleteQaEntry(id: number): Promise<boolean> {
  const db = getNeonDb();
  if (db && (await ensureNeonBootstrapped())) {
    try {
      const deleted = await db
        .delete(qaEntries)
        .where(eq(qaEntries.id, id))
        .returning({ id: qaEntries.id });
      return deleted.length > 0;
    } catch (err) {
      console.warn("Neon deleteQaEntry fallback:", err);
    }
  }

  const store = await readLocalStore();
  const prevLen = store.qaEntries.length;
  store.qaEntries = store.qaEntries.filter((q) => q.id !== id);
  await writeLocalStore(store);
  return store.qaEntries.length < prevLen;
}

// ==========================================
// CHAT MESSAGES
// ==========================================
export async function listChatMessages(
  sessionId?: string
): Promise<ChatMessageItem[]> {
  const db = getNeonDb();
  if (db && (await ensureNeonBootstrapped())) {
    try {
      const rows = sessionId
        ? await db
            .select()
            .from(chatMessages)
            .where(eq(chatMessages.sessionId, sessionId))
            .orderBy(asc(chatMessages.id))
        : await db
            .select()
            .from(chatMessages)
            .orderBy(desc(chatMessages.id));

      return rows.map((r) => ({
        id: r.id,
        sessionId: r.sessionId,
        role: r.role === "assistant" ? "assistant" : "user",
        content: r.content,
        source:
          r.source === "admin_kb"
            ? "admin_kb"
            : r.source === "ai"
              ? "ai"
              : "user",
        qaEntryId: r.qaEntryId ?? null,
        isEdited: r.isEdited,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
      }));
    } catch (err) {
      console.warn("Neon listChatMessages fallback:", err);
    }
  }

  const store = await readLocalStore();
  if (sessionId) {
    return store.chatMessages
      .filter((m) => m.sessionId === sessionId)
      .sort((a, b) => a.id - b.id);
  }
  return [...store.chatMessages].sort((a, b) => b.id - a.id);
}

export async function createChatMessage(input: {
  sessionId: string;
  role: "user" | "assistant";
  content: string;
  source: "user" | "admin_kb" | "ai";
  qaEntryId?: number | null;
}): Promise<ChatMessageItem> {
  const db = getNeonDb();
  if (db && (await ensureNeonBootstrapped())) {
    try {
      const [created] = await db
        .insert(chatMessages)
        .values({
          sessionId: input.sessionId,
          role: input.role,
          content: input.content,
          source: input.source,
          qaEntryId: input.qaEntryId ?? null,
          isEdited: false,
        })
        .returning();
      return {
        id: created.id,
        sessionId: created.sessionId,
        role: created.role === "assistant" ? "assistant" : "user",
        content: created.content,
        source:
          created.source === "admin_kb"
            ? "admin_kb"
            : created.source === "ai"
              ? "ai"
              : "user",
        qaEntryId: created.qaEntryId ?? null,
        isEdited: created.isEdited,
        createdAt: created.createdAt.toISOString(),
        updatedAt: created.updatedAt.toISOString(),
      };
    } catch (err) {
      console.warn("Neon createChatMessage fallback:", err);
    }
  }

  const store = await readLocalStore();
  const now = new Date().toISOString();
  const created: ChatMessageItem = {
    id: store.counters.chatMessages++,
    sessionId: input.sessionId,
    role: input.role,
    content: input.content,
    source: input.source,
    qaEntryId: input.qaEntryId ?? null,
    isEdited: false,
    createdAt: now,
    updatedAt: now,
  };
  store.chatMessages.push(created);
  await writeLocalStore(store);
  return created;
}

export async function getChatMessageById(
  id: number
): Promise<ChatMessageItem | null> {
  const db = getNeonDb();
  if (db && (await ensureNeonBootstrapped())) {
    try {
      const [r] = await db
        .select()
        .from(chatMessages)
        .where(eq(chatMessages.id, id));
      if (!r) return null;
      return {
        id: r.id,
        sessionId: r.sessionId,
        role: r.role === "assistant" ? "assistant" : "user",
        content: r.content,
        source:
          r.source === "admin_kb"
            ? "admin_kb"
            : r.source === "ai"
              ? "ai"
              : "user",
        qaEntryId: r.qaEntryId ?? null,
        isEdited: r.isEdited,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
      };
    } catch (err) {
      console.warn("Neon getChatMessageById fallback:", err);
    }
  }

  const store = await readLocalStore();
  return store.chatMessages.find((m) => m.id === id) ?? null;
}

export async function updateChatMessage(
  id: number,
  content: string
): Promise<ChatMessageItem | null> {
  const db = getNeonDb();
  if (db && (await ensureNeonBootstrapped())) {
    try {
      const [updated] = await db
        .update(chatMessages)
        .set({ content, isEdited: true, updatedAt: new Date() })
        .where(eq(chatMessages.id, id))
        .returning();
      if (!updated) return null;
      return {
        id: updated.id,
        sessionId: updated.sessionId,
        role: updated.role === "assistant" ? "assistant" : "user",
        content: updated.content,
        source:
          updated.source === "admin_kb"
            ? "admin_kb"
            : updated.source === "ai"
              ? "ai"
              : "user",
        qaEntryId: updated.qaEntryId ?? null,
        isEdited: updated.isEdited,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      };
    } catch (err) {
      console.warn("Neon updateChatMessage fallback:", err);
    }
  }

  const store = await readLocalStore();
  const idx = store.chatMessages.findIndex((m) => m.id === id);
  if (idx === -1) return null;
  store.chatMessages[idx] = {
    ...store.chatMessages[idx],
    content,
    isEdited: true,
    updatedAt: new Date().toISOString(),
  };
  await writeLocalStore(store);
  return store.chatMessages[idx];
}

export async function deleteChatMessage(id: number): Promise<boolean> {
  const db = getNeonDb();
  if (db && (await ensureNeonBootstrapped())) {
    try {
      const deleted = await db
        .delete(chatMessages)
        .where(eq(chatMessages.id, id))
        .returning({ id: chatMessages.id });
      return deleted.length > 0;
    } catch (err) {
      console.warn("Neon deleteChatMessage fallback:", err);
    }
  }

  const store = await readLocalStore();
  const prevLen = store.chatMessages.length;
  store.chatMessages = store.chatMessages.filter((m) => m.id !== id);
  await writeLocalStore(store);
  return store.chatMessages.length < prevLen;
}

// ==========================================
// FEEDBACK / APPOINTMENT REQUESTS
// ==========================================
export async function listFeedbackRequests(): Promise<FeedbackItem[]> {
  const db = getNeonDb();
  if (db && (await ensureNeonBootstrapped())) {
    try {
      const rows = await db
        .select()
        .from(feedbackRequests)
        .orderBy(desc(feedbackRequests.id));
      return rows.map((r) => ({
        id: r.id,
        name: r.name,
        phone: r.phone,
        treatmentArea: r.treatmentArea,
        message: r.message,
        selectedServices: r.selectedServices,
        estimatedUzs: r.estimatedUzs,
        source:
          r.source === "telegram_mini_app" ? "telegram_mini_app" : "website",
        status:
          r.status === "in_progress"
            ? "in_progress"
            : r.status === "done"
              ? "done"
              : "new",
        telegramSent: r.telegramSent,
        createdAt: r.createdAt.toISOString(),
      }));
    } catch (err) {
      console.warn("Neon listFeedbackRequests fallback:", err);
    }
  }

  const store = await readLocalStore();
  return [...store.feedbackRequests].sort((a, b) => b.id - a.id);
}

export async function createFeedbackRequest(input: {
  name: string;
  phone: string;
  treatmentArea: string;
  message: string;
  selectedServices?: string;
  estimatedUzs?: number;
  source?: "website" | "telegram_mini_app";
}): Promise<FeedbackItem> {
  const db = getNeonDb();
  if (db && (await ensureNeonBootstrapped())) {
    try {
      const [created] = await db
        .insert(feedbackRequests)
        .values({
          name: input.name,
          phone: input.phone,
          treatmentArea: input.treatmentArea,
          message: input.message,
          selectedServices: input.selectedServices ?? "",
          estimatedUzs: input.estimatedUzs ?? 0,
          source: input.source ?? "website",
          status: "new",
          telegramSent: false,
        })
        .returning();
      return {
        id: created.id,
        name: created.name,
        phone: created.phone,
        treatmentArea: created.treatmentArea,
        message: created.message,
        selectedServices: created.selectedServices,
        estimatedUzs: created.estimatedUzs,
        source:
          created.source === "telegram_mini_app"
            ? "telegram_mini_app"
            : "website",
        status: "new",
        telegramSent: created.telegramSent,
        createdAt: created.createdAt.toISOString(),
      };
    } catch (err) {
      console.warn("Neon createFeedbackRequest fallback:", err);
    }
  }

  const store = await readLocalStore();
  const created: FeedbackItem = {
    id: store.counters.feedbackRequests++,
    name: input.name,
    phone: input.phone,
    treatmentArea: input.treatmentArea,
    message: input.message,
    selectedServices: input.selectedServices ?? "",
    estimatedUzs: input.estimatedUzs ?? 0,
    source: input.source ?? "website",
    status: "new",
    telegramSent: false,
    createdAt: new Date().toISOString(),
  };
  store.feedbackRequests.unshift(created);
  await writeLocalStore(store);
  return created;
}

export async function updateFeedbackRequest(
  id: number,
  patch: { status?: FeedbackItem["status"]; telegramSent?: boolean }
): Promise<FeedbackItem | null> {
  const db = getNeonDb();
  if (db && (await ensureNeonBootstrapped())) {
    try {
      const [updated] = await db
        .update(feedbackRequests)
        .set(patch)
        .where(eq(feedbackRequests.id, id))
        .returning();
      if (!updated) return null;
      return {
        id: updated.id,
        name: updated.name,
        phone: updated.phone,
        treatmentArea: updated.treatmentArea,
        message: updated.message,
        selectedServices: updated.selectedServices,
        estimatedUzs: updated.estimatedUzs,
        source:
          updated.source === "telegram_mini_app"
            ? "telegram_mini_app"
            : "website",
        status:
          updated.status === "in_progress"
            ? "in_progress"
            : updated.status === "done"
              ? "done"
              : "new",
        telegramSent: updated.telegramSent,
        createdAt: updated.createdAt.toISOString(),
      };
    } catch (err) {
      console.warn("Neon updateFeedbackRequest fallback:", err);
    }
  }

  const store = await readLocalStore();
  const idx = store.feedbackRequests.findIndex((f) => f.id === id);
  if (idx === -1) return null;
  store.feedbackRequests[idx] = { ...store.feedbackRequests[idx], ...patch };
  await writeLocalStore(store);
  return store.feedbackRequests[idx];
}

export async function deleteFeedbackRequest(id: number): Promise<boolean> {
  const db = getNeonDb();
  if (db && (await ensureNeonBootstrapped())) {
    try {
      const deleted = await db
        .delete(feedbackRequests)
        .where(eq(feedbackRequests.id, id))
        .returning({ id: feedbackRequests.id });
      return deleted.length > 0;
    } catch (err) {
      console.warn("Neon deleteFeedbackRequest fallback:", err);
    }
  }

  const store = await readLocalStore();
  const prevLen = store.feedbackRequests.length;
  store.feedbackRequests = store.feedbackRequests.filter((f) => f.id !== id);
  await writeLocalStore(store);
  return store.feedbackRequests.length < prevLen;
}
