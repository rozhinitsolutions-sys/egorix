import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { sameOrigin } from "@/lib/news/request";
import { getStore } from "@/lib/news/store";

export const dynamic = "force-dynamic";

const Body = z.object({ id: z.uuid(), event: z.enum(["view", "click"]) });
const BOTS = /bot|crawl|spider|slurp|headless|lighthouse|preview/i;

/** Counts banner views and clicks. */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  if (!BOTS.test(req.headers.get("user-agent") ?? "bot")) await getStore().countBanner(parsed.data.id, parsed.data.event);
  return new NextResponse(null, { status: 204 });
}
