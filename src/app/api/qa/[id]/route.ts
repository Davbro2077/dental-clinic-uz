import { NextResponse } from "next/server";
import { z } from "zod";
import { deleteQaEntry, updateQaEntry } from "@/db/repository";
import { isAdminAuthenticated } from "@/lib/auth";

const patchQaSchema = z.object({
  question: z.string().trim().min(2).optional(),
  answer: z.string().trim().min(2).optional(),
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
  const parsed = patchQaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Некорректные поля" }, { status: 400 });
  }

  const updated = await updateQaEntry(numId, {
    ...parsed.data,
    source: "admin",
  });
  if (!updated) {
    return NextResponse.json({ error: "Запись не найдена" }, { status: 404 });
  }
  return NextResponse.json({ entry: updated });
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

  const ok = await deleteQaEntry(numId);
  if (!ok) {
    return NextResponse.json({ error: "Запись не найдена" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
