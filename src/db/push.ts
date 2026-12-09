import "dotenv/config";
import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";

config({ path: ".env.local" });

async function pushTables() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    console.error("DATABASE_URL не задан в .env.local — push пропущен.");
    process.exit(1);
  }

  const sql = neon(url);

  await sql`
    CREATE TABLE IF NOT EXISTS dental_site_content (
      key text PRIMARY KEY,
      value text NOT NULL,
      updated_at timestamp NOT NULL DEFAULT now()
    )
  `;

  await sql`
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

  await sql`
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

  await sql`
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

  await sql`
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

  console.log("Изолированные таблицы dental_* успешно созданы в Neon PostgreSQL.");
}

pushTables().catch((err) => {
  console.error("Ошибка создания таблиц Neon:", err);
  process.exit(1);
});
