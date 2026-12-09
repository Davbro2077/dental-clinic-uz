import { NextResponse } from "next/server";
import { z } from "zod";
import { createService, listServices } from "@/db/repository";
import { isAdminAuthenticated } from "@/lib/auth";

const createServiceSchema = z.object({
  title: z.string().trim().min(2),
  category: z.string().trim().min(2),
  description: z.string().trim().min(2),
  priceUzs: z.number().int().min(0),
  durationMin: z.number().int().min(5),
  isPopular: z.boolean().optional(),
});

export async function GET() {
  const services = await listServices();
  return NextResponse.json({ services });
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json(
      { error: "Требуется авторизация" },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = createServiceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Проверьте поля услуги", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const service = await createService(parsed.data);
  return NextResponse.json({ service }, { status: 201 });
}
