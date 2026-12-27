import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { replaceDrawing } from "@/lib/news/covers";
import { cronAuthorized } from "@/lib/news/cron-auth";
import { releaseDue } from "@/lib/news/schedule";

export const dynamic = "force-dynamic";
// Drawing a cover takes up to a minute or two.
export const maxDuration = 300;

/** Releases queued articles whose time has come. Meant to be called every few minutes. */
async function handle(req: NextRequest) {
  if (!cronAuthorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const published = await releaseDue();
  const replaced = await replaceDrawing();
  if (published > 0 || replaced) revalidatePath("/", "layout");
  return NextResponse.json({ published });
}

export const GET = handle;
export const POST = handle;
