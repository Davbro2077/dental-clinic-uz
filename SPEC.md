# SPEC — Техническая спецификация «ORIS ATELIER»

## 1. Технологический стек
- **Framework:** Next.js 15 (App Router, React 19, TypeScript strict)
- **Styling:** Tailwind CSS v4 + тактильная система поверхностей (`globals.css`: фарфоровые клавиши, утопленные керамические лотки, минеральная хвоя `#102824` и изумруд `#0D8A72`)
- **Typography:** `Unbounded` (акцидентные заголовки и цифры), `Onest` (основной интерфейс, полная кириллица), `JetBrains Mono` (цены в сумах и номера `+998`)
- **Animations:** `motion` (`motion/react` — `useSpring`, `useMotionValue`, `useMotionTemplate`, `AnimatePresence`, `layoutId`, 3D-tilt поверхности, пружинный счётчик цен, SVG-одонтограмма)
- **Database:** Neon PostgreSQL (`@neondatabase/serverless`) + Drizzle ORM (`drizzle-orm`, `drizzle-kit`) с локальным JSON-fallback (`.data/local-db.json`) при работе без сети
- **AI Providers:** Google Gemini (`gemini-3.1-flash-lite-preview`, `@google/genai`) и Groq (`llama-3.3-70b-versatile`) с автоматическим переключением и локальным резервным ответом по прайсу
- **Telegram Integration:** Telegram WebApp SDK (`telegram-web-app.js`) + Telegram Bot API (`sendMessage`, webhook `/start`)
- **Quality & E2E:** ESLint 9, TypeScript (`tsc --noEmit`), Playwright (`@playwright/test`)

## 2. Изоляция таблиц в Neon PostgreSQL
Чтобы проект мог безопасно использовать единый кластер Neon PostgreSQL параллельно с `autoservice-uz`, все таблицы изолированы префиксом `dental_*`, а в `drizzle.config.ts` задан фильтр `tablesFilter: ["dental_*"]`:
1. `dental_site_content` — редактируемые тексты, контакты и показатели клиники
2. `dental_services` — каталог стоматологических процедур с ценами в `сум` (`price_uzs`) и длительностью (`duration_min`)
3. `dental_qa_entries` — база знаний Q&A (`source = 'admin' | 'ai'`, `usage_count`)
4. `dental_chat_messages` — история диалогов с AI-координатором (`is_edited`, `qa_entry_id`)
5. `dental_feedback_requests` — записи на приём с сайта и из Telegram Mini App (`treatment_area`, `phone`, `estimated_uzs`, `status`, `telegram_sent`)

## 3. Маршруты и API
### Страницы
- `/` — Публичный тактильный сайт клиники + плавающий AI-координатор
- `/admin` — Тактильная админ-панель (5 вкладок)
- `/tg` — Telegram Mini App

### REST API
- `GET / PUT /api/content` — чтение и сохранение контента сайта
- `GET / POST /api/services` и `PATCH / DELETE /api/services/[id]` — CRUD процедур и цен
- `GET / POST /api/qa` и `PATCH / DELETE /api/qa/[id]` — CRUD базы знаний Q&A
- `GET / POST /api/chat` и `PATCH / DELETE /api/chat/[id]` — AI-чат с проверкой Q&A, автосохранением ответов AI, редактированием и удалением сообщений
- `GET / POST /api/feedback` и `PATCH / DELETE /api/feedback/[id]` — создание записи на приём (`+998`), отправка в Telegram-бот и смена статуса заявки
- `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/me` — HTTP-only HMAC-подписанная cookie-сессия администратора
- `POST /api/telegram/webhook` — обработчик команды `/start` с кнопкой запуска Mini App
