# Подробная пошаговая инструкция по настройке внешних сервисов

Ниже описан каждый шаг настройки сторонних площадок с точными названиями разделов, кнопок и команд — для запуска с нуля.

---

## 1. Настройка Telegram-бота и Telegram Mini App (`/tg`)

Один и тот же бот открывает мобильное приложение клиники внутри Telegram и присылает администратору уведомления о новых записях с сайта и из Mini App.

### Шаг 1.1. Создание бота в `@BotFather`
1. Откройте приложение **Telegram** (на телефоне или компьютере).
2. В строке поиска сверху введите **`@BotFather`** и выберите официального бота с синей галочкой верификации.
3. Нажмите кнопку **Запустить** (**Start**) внизу экрана.
4. Отправьте в чат команду `/newbot`.
5. В ответ на запрос имени введите понятное название клиники, например: `ORIS ATELIER Стоматология Ташкент` и отправьте сообщение.
6. Далее введите уникальный `username` бота латиницей, который обязательно заканчивается на `bot`, например: `oris_atelier_uz_bot`.
7. `@BotFather` пришлёт сообщение `Done! Congratulations on your new bot.` В этом сообщении найдите строку после `Use this token to access the HTTP API:` (вида `7412345678:AAH...`).
8. Нажмите на токен, чтобы скопировать его, откройте файл `D:\Learn\Новая папка\dental-clinic-uz\.env.local` и вставьте значение в строку:
   ```env
   TELEGRAM_BOT_TOKEN=ваш_скопированный_токен
   NEXT_PUBLIC_TELEGRAM_BOT_USERNAME=oris_atelier_uz_bot
   ```

### Шаг 1.2. Узнаём `TELEGRAM_ADMIN_CHAT_ID` для получения заявок
1. В поиске Telegram найдите только что созданного вами бота (`@oris_atelier_uz_bot`), откройте диалог с ним и обязательно нажмите кнопку **Запустить** (**Start**). Без первого нажатия Start Telegram не разрешает боту присылать вам личные уведомления.
2. Теперь в поиске Telegram введите **`@userinfobot`**, откройте его и нажмите **Запустить** (**Start**).
3. Бот мгновенно пришлёт карточку вашего профиля со строкой `Id: 123456789`.
4. Скопируйте эти цифры и вставьте в `.env.local`:
   ```env
   TELEGRAM_ADMIN_CHAT_ID=123456789
   ```
   *(Если заявки должны приходить в общую рабочую группу регистратуры: создайте группу в Telegram → нажмите на название группы сверху → **Добавить участников** → добавьте вашего бота → откройте **Управление группой** → **Администраторы** → назначьте бота администратором → добавьте в группу `@userinfobot`, скопируйте ID группы со знаком минус вида `-1001987654321`, удалите `@userinfobot` из группы и пропишите этот отрицательный ID в `TELEGRAM_ADMIN_CHAT_ID`.)*

### Шаг 1.3. Привязка кнопки Telegram Mini App после публикации сайта
Telegram открывает Mini App только по защищённой `https://` ссылке.
1. После деплоя сайта (например, на Netlify или Vercel) скопируйте ваш публичный адрес вида `https://oris-atelier.netlify.app` и укажите его в `.env.local` (и в переменных окружения хостинга):
   ```env
   NEXT_PUBLIC_APP_URL=https://oris-atelier.netlify.app
   ```
2. Вернитесь в чат с **`@BotFather`** и отправьте команду `/mybots`.
3. Нажмите на кнопку с именем вашего бота (`@oris_atelier_uz_bot`).
4. В появившемся меню нажмите **Bot Settings** → затем **Menu Button** → затем **Configure menu button**.
5. Отправьте боту полную ссылку на страницу Mini App:
   `https://oris-atelier.netlify.app/tg`
6. В следующем сообщении отправьте короткий текст для кнопки меню (до 16 символов), например: `Запись и прайс`.
7. Чтобы бот также отвечал кнопкой открытия Mini App на команду `/start`, выполните в терминале PowerShell один запрос (подставив ваш токен и домен):
   ```powershell
   Invoke-RestMethod -Method Post -Uri "https://api.telegram.org/bot<ВАШ_TELEGRAM_BOT_TOKEN>/setWebhook?url=https://oris-atelier.netlify.app/api/telegram/webhook"
   ```

---

## 2. Получение API-ключа для AI-координатора (Google Gemini или Groq)

### Вариант А (основной): Google Gemini (`gemini-3.1-flash-lite-preview`)
1. Откройте в браузере страницу **[Google AI Studio — API Keys](https://aistudio.google.com/apikey)** и войдите в свой аккаунт Google.
2. В правом верхнем углу нажмите кнопку **Create API key**.
3. В открывшемся модальном окне выберите существующий Google Cloud проект в выпадающем списке (либо нажмите **Create API key in new project**).
4. Дождитесь генерации строки вида `AIzaSy...` и нажмите кнопку **Copy**.
5. Откройте `.env.local` и заполните поля:
   ```env
   AI_PROVIDER=gemini
   GEMINI_API_KEY=AIzaSy...
   GEMINI_MODEL=gemini-3.1-flash-lite-preview
   ```

### Вариант Б (резервный / альтернативный): Groq (`llama-3.3-70b-versatile`)
1. Откройте в браузере **[Groq Cloud Console](https://console.groq.com/keys)** и авторизуйтесь через Google или GitHub.
2. В левом боковом меню выберите раздел **API Keys**.
3. Нажмите кнопку **Create API Key** справа вверху.
4. В поле **Display Name** введите `oris-atelier-uz` и нажмите кнопку **Submit**.
5. Сразу нажмите **Copy** рядом со сгенерированным ключом `gsk_...` (после закрытия окна он больше не показывается целиком) и добавьте в `.env.local`:
   ```env
   GROQ_API_KEY=gsk_...
   GROQ_MODEL=llama-3.3-70b-versatile
   ```

---

## 3. Настройка облачной базы данных Neon PostgreSQL

В текущем `.env.local` уже подключена база Neon с изолированными таблицами `dental_*` (данные `autoservice-uz` не затрагиваются). Если вы захотите создать отдельный проект Neon с нуля:
1. Перейдите на **[console.neon.tech](https://console.neon.tech)** и нажмите **Sign Up / Log In** (можно войти в один клик через GitHub или Google).
2. На главной панели нажмите кнопку **New Project**.
3. Заполните параметры:
   - **Project name:** `oris-atelier-uz`
   - **Postgres version:** `17`
   - **Region:** выберите ближайший регион, например `AWS Europe (Frankfurt) — eu-central-1`
4. Нажмите кнопку **Create Project**.
5. На открывшемся экране **Connection Details** убедитесь, что включён переключатель **Connection pooling**, и нажмите кнопку **Copy snippet** (строка начинается с `postgresql://...` и заканчивается на `?sslmode=require`).
6. Вставьте строку подключения в `.env.local`:
   ```env
   DATABASE_URL=postgresql://...
   ```
7. Примените таблицы `dental_*` и стартовый прайс клиники командами:
   ```powershell
   cd "D:\Learn\Новая папка\dental-clinic-uz"
   npm.cmd run db:push
   npm.cmd run db:seed
   ```
