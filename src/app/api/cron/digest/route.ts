import { NextResponse, type NextRequest } from "next/server";
import { cronAuthorized } from "@/lib/news/cron-auth";
import { sendDigest } from "@/lib/news/digest";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Posts the main stories of the last day to the Telegram channel. Meant to be called once, in the morning. */
async function handle(req: NextRequest) {
  if (!cronAuthorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    return NextResponse.json({ digest: await sendDigest() });
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    console.error(`digest: ${error}`);
    return NextResponse.json({ error }, { status: 502 });
  }
}

export const GET = handle;
export const POST = handle;
