import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
} from "drizzle-orm/pg-core";

export const siteContent = pgTable("dental_site_content", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const services = pgTable("dental_services", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull(),
  priceUzs: integer("price_uzs").notNull(),
  durationMin: integer("duration_min").notNull(),
  isPopular: boolean("is_popular").default(false).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const qaEntries = pgTable("dental_qa_entries", {
  id: serial("id").primaryKey(),
  question: text("question").notNull(),
  normalizedQuestion: text("normalized_question").notNull(),
  answer: text("answer").notNull(),
  source: text("source").default("admin").notNull(), // 'admin' | 'ai'
  usageCount: integer("usage_count").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const chatMessages = pgTable("dental_chat_messages", {
  id: serial("id").primaryKey(),
  sessionId: text("session_id").notNull(),
  role: text("role").notNull(), // 'user' | 'assistant'
  content: text("content").notNull(),
  source: text("source").default("user").notNull(), // 'user' | 'admin_kb' | 'ai'
  qaEntryId: integer("qa_entry_id").references(() => qaEntries.id, {
    onDelete: "set null",
  }),
  isEdited: boolean("is_edited").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const feedbackRequests = pgTable("dental_feedback_requests", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  treatmentArea: text("treatment_area").notNull(),
  message: text("message").notNull(),
  selectedServices: text("selected_services").default("").notNull(),
  estimatedUzs: integer("estimated_uzs").default(0).notNull(),
  source: text("source").default("website").notNull(), // 'website' | 'telegram_mini_app'
  status: text("status").default("new").notNull(), // 'new' | 'in_progress' | 'done'
  telegramSent: boolean("telegram_sent").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
