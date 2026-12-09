import { NextResponse } from "next/server";
import { getAdminPassword, setAdminSessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    password?: string;
  } | null;

  if (!body?.password || body.password !== getAdminPassword()) {
    return NextResponse.json(
      { error: "Неверный пароль администратора" },
      { status: 401 }
    );
  }

  await setAdminSessionCookie();
  return NextResponse.json({ ok: true });
}
