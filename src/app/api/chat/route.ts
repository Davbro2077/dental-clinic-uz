import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createChatMessage,
  createQaEntry,
  findBestQaMatch,
  getSiteContent,
  listChatMessages,
  listServices,
} from "@/db/repository";
import { generateAiAnswer } from "@/lib/ai";
import { isAdminAuthenticated } from "@/lib/auth";

const postChatSchema = z.object({
  sessionId: z.string().trim().min(2).max(120),
  message: z.string().trim().min(1).max(2000),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const all = searchParams.get("all");
  const sessionId = searchParams.get("sessionId");

  if (all === "1") {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json(
        { error: "Требуется авторизация" },
        { status: 401 }
      );
    }
    const messages = await listChatMessages();
    return NextResponse.json({ messages });
  }

  if (!sessionId) {
    return NextResponse.json({ messages: [] });
  }

  const messages = await listChatMessages(sessionId);
  return NextResponse.json({ messages });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = postChatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Введите текст вопроса" },
      { status: 400 }
    );
  }

  const { sessionId, message } = parsed.data;

  // 1. Сохраняем сообщение пациента
  const userMessage = await createChatMessage({
    sessionId,
    role: "user",
    content: message,
    source: "user",
  });

  // 2. Ищем ответ в базе знаний клиники (заполненной из админки или ранее AI)
  const kbMatch = await findBestQaMatch(message);

  if (kbMatch) {
    const assistantMessage = await createChatMessage({
      sessionId,
      role: "assistant",
      content: kbMatch.answer,
      source: "admin_kb",
      qaEntryId: kbMatch.id,
    });

    return NextResponse.json({
      userMessage,
      assistantMessage,
      fromKnowledgeBase: true,
      qaEntryId: kbMatch.id,
    });
  }

  // 3. Ответа нет в базе -> обращаемся к AI-агенту (Gemini 3.1 Flash Lite / Groq)
  const [content, services] = await Promise.all([
    getSiteContent(),
    listServices(),
  ]);
  const { answer, provider } = await generateAiAnswer(
    message,
    content,
    services
  );

  // 4. Автоматически сохраняем новый вопрос и ответ AI в БД (dental_qa_entries)
  const savedQa = await createQaEntry({
    question: message,
    answer,
    source: "ai",
  });

  const assistantMessage = await createChatMessage({
    sessionId,
    role: "assistant",
    content: answer,
    source: "ai",
    qaEntryId: savedQa.id,
  });

  return NextResponse.json({
    userMessage,
    assistantMessage,
    fromKnowledgeBase: false,
    provider,
    qaEntryId: savedQa.id,
  });
}
