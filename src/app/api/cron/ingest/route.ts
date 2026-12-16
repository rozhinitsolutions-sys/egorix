import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { newsConfig } from "@/lib/news/config";
import { runIngest } from "@/lib/news/ingest/pipeline";

export const dynamic = "force-dynamic";
// AI rewriting of several stories takes a while; raise the platform limit.
export const maxDuration = 300;

function authorized(req: NextRequest): boolean {
  const secret = newsConfig.secrets.cron;
  if (!secret) return false;
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * Starts one collection run. Called by a scheduler: Vercel Cron (sends
 * "Authorization: Bearer $CRON_SECRET" by itself), GitHub Actions
 * (.github/workflows/news-ingest.yml) or any cron service.
 */
async function handle(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const run = await runIngest();
    // 502 when no feed could be read at all, so the scheduler shows a failed run.
    const allFeedsDown = run.sources.length > 0 && run.sources.every((s) => !s.ok);
    const status = allFeedsDown ? 502 : run.errors.length && run.created === 0 ? 207 : 200;
    return NextResponse.json(run, { status });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status: 409 });
  }
}

export const GET = handle;
export const POST = handle;
