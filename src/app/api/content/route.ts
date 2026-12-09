import { NextResponse } from "next/server";
import { getSiteContent, updateSiteContent } from "@/db/repository";
import { isAdminAuthenticated } from "@/lib/auth";
import type { SiteContentMap } from "@/lib/types";

export async function GET() {
  const content = await getSiteContent();
  return NextResponse.json({ content });
}

export async function PUT(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json(
      { error: "Требуется авторизация" },
      { status: 401 }
    );
  }

  const body = (await request.json().catch(() => null)) as {
    content?: Partial<SiteContentMap>;
  } | null;

  if (!body?.content || typeof body.content !== "object") {
    return NextResponse.json(
      { error: "Некорректные данные" },
      { status: 400 }
    );
  }

  const updated = await updateSiteContent(body.content);
  return NextResponse.json({ content: updated });
}
