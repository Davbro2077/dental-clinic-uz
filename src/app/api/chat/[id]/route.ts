import { NextResponse } from "next/server";
import { z } from "zod";
import {
  deleteChatMessage,
  getChatMessageById,
  updateChatMessage,
} from "@/db/repository";
import { isAdminAuthenticated } from "@/lib/auth";

const patchMessageSchema = z.object({
  content: z.string().trim().min(1).max(3000),
  sessionId: z.string().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId)) {
    return NextResponse.json({ error: "Некорректный ID" }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = patchMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Текст сообщения не может быть пустым" },
      { status: 400 }
    );
  }

  const existing = await getChatMessageById(numId);
  if (!existing) {
    return NextResponse.json(
      { error: "Сообщение не найдено" },
      { status: 404 }
    );
  }

  const isAdmin = await isAdminAuthenticated();
  const isOwner =
    Boolean(parsed.data.sessionId) &&
    existing.sessionId === parsed.data.sessionId;

  if (!isAdmin && !isOwner) {
    return NextResponse.json({ error: "Нет доступа" }, { status: 403 });
  }

  const updated = await updateChatMessage(numId, parsed.data.content);
  return NextResponse.json({ message: updated });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId)) {
    return NextResponse.json({ error: "Некорректный ID" }, { status: 400 });
  }

  const existing = await getChatMessageById(numId);
  if (!existing) {
    return NextResponse.json(
      { error: "Сообщение не найдено" },
      { status: 404 }
    );
  }

  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get("sessionId");
  const isAdmin = await isAdminAuthenticated();
  const isOwner = Boolean(sessionId) && existing.sessionId === sessionId;

  if (!isAdmin && !isOwner) {
    return NextResponse.json({ error: "Нет доступа" }, { status: 403 });
  }

  await deleteChatMessage(numId);
  return NextResponse.json({ ok: true });
}
