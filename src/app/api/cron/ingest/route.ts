import { NextResponse, type NextRequest } from "next/server";
import { cronAuthorized } from "@/lib/news/cron-auth";
import { runIngest } from "@/lib/news/ingest/pipeline";
import { refreshArticle, refreshLists } from "@/lib/news/refresh";

export const dynamic = "force-dynamic";
// AI rewriting of several stories takes a while; raise the platform limit.
export const maxDuration = 300;

/**
 * Starts one collection run. Called by a scheduler: Vercel Cron (sends
 * "Authorization: Bearer $CRON_SECRET" by itself), GitHub Actions
 * (.github/workflows/news-ingest.yml) or any cron service.
 */
async function handle(req: NextRequest) {
  if (!cronAuthorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const run = await runIngest({ onChange: (article) => refreshArticle(article.slug) });
    refreshLists();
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
