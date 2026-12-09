import { NextResponse } from "next/server";
import { z } from "zod";
import {
  deleteFeedbackRequest,
  updateFeedbackRequest,
} from "@/db/repository";
import { isAdminAuthenticated } from "@/lib/auth";

const patchFeedbackSchema = z.object({
  status: z.enum(["new", "in_progress", "done"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json(
      { error: "Требуется авторизация" },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId)) {
    return NextResponse.json({ error: "Некорректный ID" }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = patchFeedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Некорректный статус" }, { status: 400 });
  }

  const updated = await updateFeedbackRequest(numId, {
    status: parsed.data.status,
  });
  if (!updated) {
    return NextResponse.json({ error: "Заявка не найдена" }, { status: 404 });
  }

  return NextResponse.json({ feedback: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json(
      { error: "Требуется авторизация" },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId)) {
    return NextResponse.json({ error: "Некорректный ID" }, { status: 400 });
  }

  const ok = await deleteFeedbackRequest(numId);
  if (!ok) {
    return NextResponse.json({ error: "Заявка не найдена" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
