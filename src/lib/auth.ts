import crypto from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "oris_admin_session";
const TOKEN_PAYLOAD = "oris-atelier-admin-v1";

function getSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    "oris-atelier-default-dev-secret-change-me"
  );
}

export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "oris-admin-2026";
}

function signToken(): string {
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(TOKEN_PAYLOAD)
    .digest("hex");
  return `${TOKEN_PAYLOAD}.${sig}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const expected = signToken();
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function setAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, signToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
