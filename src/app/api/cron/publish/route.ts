import { NextResponse, type NextRequest } from "next/server";
import { replaceDrawing } from "@/lib/news/covers";
import { cronAuthorized } from "@/lib/news/cron-auth";
import { refreshArticle, refreshLists } from "@/lib/news/refresh";
import { releaseDue } from "@/lib/news/schedule";

export const dynamic = "force-dynamic";
// Drawing a cover takes up to a minute or two.
export const maxDuration = 300;

/** Releases queued articles whose time has come. Meant to be called every few minutes. */
async function handle(req: NextRequest) {
  if (!cronAuthorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const released = await releaseDue();
  const redrawn = await replaceDrawing();
  const changed = redrawn ? [...released, redrawn] : released;
  if (changed.length > 0) refreshLists(changed);
  // A released one too: someone may have opened its address too early, and "not found" is kept like any other page.
  for (const { slug } of changed) refreshArticle(slug);
  return NextResponse.json({ published: released.length });
}

export const GET = handle;
export const POST = handle;
