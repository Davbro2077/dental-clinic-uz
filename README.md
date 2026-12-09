# ORIS ATELIER — Цифровая стоматология и эстетика улыбки (Ташкент, Узбекистан)

Полнофункциональная веб-платформа стоматологической клиники в Ташкенте с тактильной дизайн-системой и пружинной физикой `motion`, построенная на той же серверной архитектуре, что и `autoservice-uz` (Next.js 15 App Router, Neon PostgreSQL + Drizzle ORM, AI-ассистент Gemini/Groq с самообучаемой базой Q&A, Админ-панель и Telegram Mini App).

## Ключевые возможности
- **Тактильный `motion`-интерфейс:** выпуклые фарфоровые клавиши (`.tactile-key-*`), утопленные керамические лотки (`.tactile-well`), 3D-tilt карточки с курсорным бликом (`TactileTiltCard`), физические пружинные тумблеры процедур (`TactileSwitchIndicator`) и плавный механический счётчик цен (`AnimatedUzsPrice`).
- **Интерактивная зубная дуга (SVG-одонтограмма) и шкала эмали VITA:** выбор любого зуба на схеме челюсти в Hero-секции и сравнение оттенков эмали `A3 -> A1 -> B1 -> BL2` с расчётом процедуры в узбекских сумах (`сум`).
- **Изоляция таблиц в Neon PostgreSQL:** таблицы `dental_site_content`, `dental_services`, `dental_qa_entries`, `dental_chat_messages`, `dental_feedback_requests` (и `tablesFilter: ["dental_*"]`) позволяют безопасно работать в одной БД Neon параллельно с `autoservice-uz`.
- **AI-координатор + база знаний Q&A:** сначала проверяет подтверждённые ответы из админки, а при новом вопросе обращается к `Gemini 3.1 Flash Lite` / `Groq` и автоматически сохраняет ответ в БД. Поддерживает редактирование и удаление сообщений.
- **Админ-панель (`/admin`) и Telegram Mini App (`/tg`):** пароль по умолчанию `oris-admin-2026`, отправка всех заявок `+998 XX XXX XX XX` одновременно в админку и в Telegram-бот.

## Быстрый запуск на диске `D:`

```powershell
cd "D:\Learn\Новая папка\dental-clinic-uz"

# Запуск режима разработки (http://localhost:3000)
npm.cmd run dev

# Применение схемы и стартовых данных в Neon PostgreSQL
npm.cmd run db:push
npm.cmd run db:seed

# Проверки качества и сборка
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build

# Полный E2E прогон Playwright
npm.cmd run test:e2e
```

Подробная пошаговая инструкция по настройке внешних площадок (Telegram `@BotFather`, Mini App, Google AI Studio Gemini, Groq и Neon DB) находится в файле [TELEGRAM_SETUP.md](./TELEGRAM_SETUP.md).
