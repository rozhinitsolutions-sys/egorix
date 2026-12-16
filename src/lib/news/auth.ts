import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { newsConfig } from "./config";

export const ADMIN_COOKIE = "news_admin";
const SESSION_DAYS = 7;

function sign(value: string): string {
  return createHmac("sha256", newsConfig.secrets.signing).update(value).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
}

export function adminConfigured(): boolean {
  return Boolean(newsConfig.secrets.adminPassword);
}

export function passwordMatches(password: string): boolean {
  const expected = newsConfig.secrets.adminPassword;
  return Boolean(expected) && safeEqual(password, expected!);
}

export function createSessionToken(): { token: string; maxAge: number } {
  const maxAge = SESSION_DAYS * 24 * 3600;
  const expires = String(Date.now() + maxAge * 1000);
  return { token: `${expires}.${sign(expires)}`, maxAge };
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token || !adminConfigured()) return false;
  const [expires, signature] = token.split(".");
  if (!expires || !signature || Number(expires) < Date.now()) return false;
  return safeEqual(signature, sign(expires));
}

export async function isAdmin(): Promise<boolean> {
  const jar = await cookies();
  return verifySessionToken(jar.get(ADMIN_COOKIE)?.value);
}
