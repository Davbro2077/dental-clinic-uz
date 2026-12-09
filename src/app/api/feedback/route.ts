import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createFeedbackRequest,
  listFeedbackRequests,
  updateFeedbackRequest,
} from "@/db/repository";
import { isAdminAuthenticated } from "@/lib/auth";
import { isValidUzPhone } from "@/lib/format";
import { sendFeedbackToTelegramBot } from "@/lib/telegram";

const createFeedbackSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z
    .string()
    .trim()
    .refine(isValidUzPhone, "Телефон должен быть в формате +998 XX XXX XX XX"),
  treatmentArea: z.string().trim().min(2).max(160),
  message: z.string().trim().min(2).max(2000),
  selectedServices: z.string().max(1000).optional(),
  estimatedUzs: z.number().int().min(0).optional(),
  source: z.enum(["website", "telegram_mini_app"]).optional(),
});

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json(
      { error: "Требуется авторизация" },
      { status: 401 }
    );
  }

  const feedbacks = await listFeedbackRequests();
  return NextResponse.json({ feedbacks });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = createFeedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Проверьте корректность полей заявки",
      },
      { status: 400 }
    );
  }

  const created = await createFeedbackRequest(parsed.data);

  const sent = await sendFeedbackToTelegramBot(created);
  const finalFeedback = sent
    ? (await updateFeedbackRequest(created.id, { telegramSent: true })) ??
      created
    : created;

  return NextResponse.json({ feedback: finalFeedback }, { status: 201 });
}
