import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { newsConfig } from "./config";

/** Schedulers identify themselves with "Authorization: Bearer $CRON_SECRET". */
export function cronAuthorized(req: NextRequest): boolean {
  const secret = newsConfig.secrets.cron;
  if (!secret) return false;
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
