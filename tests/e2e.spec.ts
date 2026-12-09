import { test, expect } from "@playwright/test";

test.describe("ORIS ATELIER — Полный E2E сценарий стоматологии", () => {
  const uniqueTag = `e2e-${Date.now()}`;
  const uniqueQuestion = `Сколько стоит герметизация фиссур ребёнку ${uniqueTag}?`;

  test("1. Главная страница: прайс в сумах, формат +998, фильтры, шкала VITA и калькулятор лечения", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.getByText("ORIS ATELIER").first()).toBeVisible();
    await expect(page.getByText("+998 71 205 88 40").first()).toBeVisible();

    // Проверка цен в узбекских сумах
    await expect(page.getByText("350 000 сум").first()).toBeVisible();
    await expect(page.getByText("480 000 сум").first()).toBeVisible();

    // Фильтр направлений
    await page
      .getByRole("button", { name: "Терапия под микроскопом", exact: true })
      .click();
    await expect(
      page
        .getByText(
          "Лечение кариеса под микроскопом Carl Zeiss с реставрацией Estelite"
        )
        .first()
    ).toBeVisible();

    // Вернуться ко всем услугам и проверить пересчёт калькулятора с пружинным счётчиком
    await page.getByRole("button", { name: "Все услуги", exact: true }).click();
    const totalBefore = await page
      .getByTestId("calculator-total")
      .getAttribute("aria-label");

    await page.getByTestId("toggle-service-3").click();

    await expect
      .poll(async () =>
        page.getByTestId("calculator-total").getAttribute("aria-label")
      )
      .not.toEqual(totalBefore);

    const totalAfter = await page
      .getByTestId("calculator-total")
      .getAttribute("aria-label");
    expect(totalAfter).toContain("сум");

    // Переключение тактильной шкалы эмали VITA
    await page.getByRole("button", { name: "BL2" }).click();
    await expect(
      page.getByText("Оттенок BL2 — Фарфоровая эстетика")
    ).toBeVisible();
  });

  test("2. Плавающий AI-координатор: ответ из БД админки, новый вопрос AI + запись в БД, редактирование и удаление сообщений", async ({
    page,
  }) => {
    await page.goto("/");

    await page.getByTestId("ai-assistant-toggle").click();
    const panel = page.getByTestId("ai-assistant-panel");
    await expect(panel).toBeVisible();

    // 2.1 Вопрос из базы знаний клиники
    await page
      .getByTestId("ai-chat-input")
      .fill("Сколько стоит профессиональная чистка зубов AirFlow?");
    await page.getByTestId("ai-chat-send").click();

    await expect(panel.getByText("Ответ из базы админки")).toBeVisible();
    await expect(panel.getByText("350 000 сум")).toBeVisible();

    // 2.2 Новый вопрос -> уходит в AI и записывается в БД
    await page.getByTestId("ai-chat-input").fill(uniqueQuestion);
    await page.getByTestId("ai-chat-send").click();

    await expect(panel.getByText("Ответ AI (сохранён в БД)")).toBeVisible();

    // 2.3 Редактирование сообщения
    const firstEditBtn = panel.locator('[data-testid^="edit-msg-"]').first();
    await firstEditBtn.click();
    await panel
      .getByTestId("chat-edit-input")
      .fill("Уточнённый вопрос по профгигиене AirFlow");
    await panel.getByTestId("chat-edit-save").click();

    await expect(
      panel.getByText("Уточнённый вопрос по профгигиене AirFlow")
    ).toBeVisible();
    await expect(panel.getByText("изменено").first()).toBeVisible();

    // 2.4 Удаление сообщения
    const messagesBefore = await panel
      .locator('[data-testid^="chat-message-"]')
      .count();
    await panel.locator('[data-testid^="delete-msg-"]').first().click();
    await expect(
      panel.locator('[data-testid^="chat-message-"]')
    ).toHaveCount(messagesBefore - 1);
  });

  test("3. Форма записи на приём с маской +998 XX XXX XX XX", async ({
    page,
  }) => {
    await page.goto("/");

    await page.locator("#booking-name").fill(`Тест Пациент ${uniqueTag}`);
    await page.locator("#booking-phone").fill("901234567");
    await expect(page.locator("#booking-phone")).toHaveValue(
      "+998 90 123 45 67"
    );

    await page
      .locator("#booking-area")
      .fill("Лечение кариеса под микроскопом Carl Zeiss");
    await page
      .locator("#booking-message")
      .fill(`E2E проверка записи в клинику ${uniqueTag}`);

    await page
      .getByRole("button", { name: "Записаться на приём в клинику" })
      .click();

    await expect(page.getByTestId("feedback-success")).toBeVisible();
  });

  test("4. Админ-панель (/admin): вход, проверка автосохранённого AI Q&A, добавление Q&A и просмотр записи", async ({
    page,
  }) => {
    await page.goto("/admin");

    await page.getByTestId("admin-password-input").fill("oris-admin-2026");
    await page.getByTestId("admin-login-btn").click();

    await expect(page.getByTestId("save-content-btn")).toBeVisible();

    // Переходим во вкладку База знаний AI (Q&A)
    await page.getByTestId("admin-tab-qa").click();
    await expect(page.getByText(uniqueQuestion)).toBeVisible();

    // Добавляем новую запись Q&A вручную из админки
    const adminQaQuestion = `Есть ли парковка у клиники ${uniqueTag}?`;
    await page.getByTestId("admin-qa-question-input").fill(adminQaQuestion);
    await page
      .getByTestId("admin-qa-answer-input")
      .fill("Да, перед входом на ул. Шота Руставели, 54А бесплатная парковка для пациентов.");
    await page.getByTestId("admin-qa-add-btn").click();

    await expect(page.getByText(adminQaQuestion)).toBeVisible();

    // Очистка тестовых Q&A записей
    const adminQaCard = page
      .locator('[data-testid^="admin-qa-item-"]')
      .filter({ hasText: adminQaQuestion })
      .first();
    await adminQaCard.getByRole("button", { name: "Удалить Q&A" }).click();
    await expect(page.getByText(adminQaQuestion)).not.toBeVisible();

    const aiQaCard = page
      .locator('[data-testid^="admin-qa-item-"]')
      .filter({ hasText: uniqueQuestion })
      .first();
    await aiQaCard.getByRole("button", { name: "Удалить Q&A" }).click();
    await expect(page.getByText(uniqueQuestion)).not.toBeVisible();

    // Проверяем запись пациента из теста #3
    await page.getByTestId("admin-tab-feedback").click();
    const feedbackCard = page
      .locator('[data-testid^="admin-feedback-item-"]')
      .filter({ hasText: `Тест Пациент ${uniqueTag}` })
      .first();
    await expect(feedbackCard).toBeVisible();
    await expect(feedbackCard.getByText("+998 90 123 45 67")).toBeVisible();

    await feedbackCard.getByRole("button", { name: "Удалить заявку" }).click();
    await expect(feedbackCard).not.toBeVisible();
  });

  test("5. Telegram Mini App (/tg): мобильный прайс в сумах, запись и AI-чат", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/tg");

    await expect(page.getByTestId("tg-services-tab")).toBeVisible();
    await expect(page.getByText("350 000 сум").first()).toBeVisible();

    await page.getByTestId("tg-nav-booking").click();
    await expect(page.getByTestId("tg-booking-tab")).toBeVisible();

    await page.getByTestId("tg-name-input").fill(`TG Пациент ${uniqueTag}`);
    await page.getByTestId("tg-phone-input").fill("935554433");
    await expect(page.getByTestId("tg-phone-input")).toHaveValue(
      "+998 93 555 44 33"
    );
    await page.getByTestId("tg-area-input").fill("Виниры IPS e.max");
    await page.getByTestId("tg-submit-btn").click();

    await expect(page.getByTestId("tg-booking-success")).toBeVisible();

    await page.getByTestId("tg-nav-ai").click();
    await expect(page.getByTestId("tg-ai-tab")).toBeVisible();

    // Очистим тестовую заявку из /admin
    await page.goto("/admin");
    await page.getByTestId("admin-password-input").fill("oris-admin-2026");
    await page.getByTestId("admin-login-btn").click();
    await page.getByTestId("admin-tab-feedback").click();
    const tgFeedbackCard = page
      .locator('[data-testid^="admin-feedback-item-"]')
      .filter({ hasText: `TG Пациент ${uniqueTag}` })
      .first();
    await expect(tgFeedbackCard).toBeVisible();
    await expect(
      tgFeedbackCard.getByText("Telegram Mini App", { exact: true })
    ).toBeVisible();
    await tgFeedbackCard
      .getByRole("button", { name: "Удалить заявку" })
      .click();
  });
});
