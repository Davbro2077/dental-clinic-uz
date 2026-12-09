import { GoogleGenAI } from "@google/genai";
import type { ServiceItem, SiteContentMap } from "./types";
import { formatUzs } from "./format";

function buildSystemPrompt(
  content: SiteContentMap,
  services: ServiceItem[]
): string {
  const priceLines = services
    .map(
      (s) =>
        `- ${s.title} (${s.category}): ${formatUzs(s.priceUzs)}, визит ~${s.durationMin} мин`
    )
    .join("\n");

  return [
    `Ты — внимательный старший координатор лечения стоматологической и эстетической клиники "${content.brand_name}" в городе ${content.city} (Узбекистан).`,
    `Адрес клиники: ${content.address}.`,
    `График приёма: ${content.work_hours}.`,
    `Телефон регистратуры: ${content.phone}.`,
    `Текущее предложение месяца: ${content.promo_banner}.`,
    "",
    "Актуальный прайс-лист клиники (все цены строго в узбекских сумах — сум):",
    priceLines,
    "",
    "Правила ответа:",
    "1. Отвечай спокойно, конкретно и бережно, на русском языке (или на узбекском, если пациент обратился на узбекском).",
    "2. Все цены называй строго в узбекских сумах (например, 350 000 сум), телефоны в формате +998.",
    "3. Избегай рекламных штампов и длинных вступлений. Пиши как практикующий куратор стоматологической клиники, объясняя этапы лечения простым языком.",
    "4. Если точной процедуры нет в прайсе или нужен осмотр снимка, дай честный ориентир в сумах и предложи очную консультацию с 3D-КТ снимком или запись по телефону регистратуры.",
  ].join("\n");
}

async function askGemini(
  question: string,
  systemPrompt: string
): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const model =
    process.env.GEMINI_MODEL?.trim() || "gemini-3.1-flash-lite-preview";

  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model,
    contents: question,
    config: {
      systemInstruction: systemPrompt,
      temperature: 0.4,
      maxOutputTokens: 450,
    },
  });

  return response.text?.trim() || null;
}

async function askGroq(
  question: string,
  systemPrompt: string
): Promise<string | null> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.GROQ_MODEL?.trim() || "llama-3.3-70b-versatile";

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      max_tokens: 450,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: question },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`Groq HTTP ${res.status}`);
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return data.choices?.[0]?.message?.content?.trim() || null;
}

function buildFallbackAnswer(
  question: string,
  content: SiteContentMap,
  services: ServiceItem[]
): string {
  const lower = question.toLowerCase();
  const matchedService = services.find((s) =>
    s.title
      .toLowerCase()
      .split(/\s+/)
      .some((word) => word.length > 4 && lower.includes(word))
  );

  if (matchedService) {
    return `По вашему запросу подходит процедура «${matchedService.title}» со стоимостью ${formatUzs(matchedService.priceUzs)} (длительность визита около ${matchedService.durationMin} мин). Для выбора удобного окна приёма оставьте заявку на сайте или позвоните в регистратуру: ${content.phone}.`;
  }

  return `В клинике ${content.brand_name} (${content.address}) стоимость 3D-КТ диагностики составляет 250 000 сум, профгигиены AirFlow — 350 000 сум, лечения кариеса под микроскопом Carl Zeiss — от 480 000 сум. Чтобы составить точный план лечения, запишитесь через форму ниже или позвоните нам: ${content.phone} (${content.work_hours}).`;
}

export async function generateAiAnswer(
  question: string,
  content: SiteContentMap,
  services: ServiceItem[]
): Promise<{ answer: string; provider: string }> {
  const systemPrompt = buildSystemPrompt(content, services);
  const preferred = (process.env.AI_PROVIDER || "gemini").toLowerCase();

  const order: Array<"gemini" | "groq"> =
    preferred === "groq" ? ["groq", "gemini"] : ["gemini", "groq"];

  for (const provider of order) {
    try {
      const answer =
        provider === "gemini"
          ? await askGemini(question, systemPrompt)
          : await askGroq(question, systemPrompt);
      if (answer) {
        return { answer, provider };
      }
    } catch (err) {
      console.error(`AI provider "${provider}" error:`, err);
    }
  }

  return {
    answer: buildFallbackAnswer(question, content, services),
    provider: "local-fallback",
  };
}
