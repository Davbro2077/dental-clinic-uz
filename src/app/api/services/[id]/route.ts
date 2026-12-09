import { NextResponse } from "next/server";
import { z } from "zod";
import { deleteService, updateService } from "@/db/repository";
import { isAdminAuthenticated } from "@/lib/auth";

const patchServiceSchema = z.object({
  title: z.string().trim().min(2).optional(),
  category: z.string().trim().min(2).optional(),
  description: z.string().trim().min(2).optional(),
  priceUzs: z.number().int().min(0).optional(),
  durationMin: z.number().int().min(5).optional(),
  isPopular: z.boolean().optional(),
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
  const parsed = patchServiceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Некорректные поля" }, { status: 400 });
  }

  const updated = await updateService(numId, parsed.data);
  if (!updated) {
    return NextResponse.json({ error: "Услуга не найдена" }, { status: 404 });
  }

  return NextResponse.json({ service: updated });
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

  const ok = await deleteService(numId);
  if (!ok) {
    return NextResponse.json({ error: "Услуга не найдена" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
