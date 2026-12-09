import { NextResponse } from "next/server";
import { z } from "zod";
import { createQaEntry, listQaEntries } from "@/db/repository";
import { isAdminAuthenticated } from "@/lib/auth";

const createQaSchema = z.object({
  question: z.string().trim().min(2),
  answer: z.string().trim().min(2),
});

export async function GET() {
  const entries = await listQaEntries();
  return NextResponse.json({ entries });
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json(
      { error: "Требуется авторизация" },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = createQaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Укажите вопрос и ответ" },
      { status: 400 }
    );
  }

  const entry = await createQaEntry({
    question: parsed.data.question,
    answer: parsed.data.answer,
    source: "admin",
  });
  return NextResponse.json({ entry }, { status: 201 });
}
