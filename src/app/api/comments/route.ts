import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { toPublic } from "@/lib/news/comments";
import { newsConfig } from "@/lib/news/config";
import { aiCheckComment, checkComment, hashIp } from "@/lib/news/moderation";
import { getStore } from "@/lib/news/store";

export const dynamic = "force-dynamic";

const MIN_FILL_MS = 3000;

const Body = z.object({
  articleId: z.string().min(1).max(64),
  parentId: z.string().min(1).max(64).nullable().optional(),
  name: z.string().trim().min(2).max(40),
  body: z.string().trim().min(2).max(2000),
  /** Honeypot: hidden field, real people leave it empty. */
  website: z.string().max(200).optional(),
  /** When the form was rendered; bots post instantly. */
  startedAt: z.number().int(),
});

function clientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host"));
  } catch {
    return false;
  }
}

export async function GET(req: NextRequest) {
  const articleId = req.nextUrl.searchParams.get("articleId");
  if (!articleId) return NextResponse.json({ error: "articleId required" }, { status: 400 });
  const comments = await getStore().listComments(articleId, "approved");
  return NextResponse.json({ comments: comments.map(toPublic) });
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const input = parsed.data;

  // Bots get a quiet fake success so they do not learn what tripped them.
  if (input.website) return NextResponse.json({ status: "pending" });
  if (Date.now() - input.startedAt < MIN_FILL_MS) return NextResponse.json({ error: "tooFast" }, { status: 400 });

  const store = getStore();
  const ipHash = hashIp(clientIp(req));
  const since = new Date(Date.now() - 10 * 60_000).toISOString();
  if ((await store.countCommentsByIpSince(ipHash, since)) >= newsConfig.comments.maxPerIpPer10Min) {
    return NextResponse.json({ error: "rateLimited" }, { status: 429 });
  }

  const article = await store.getArticleById(input.articleId);
  if (!article || article.status !== "published") return NextResponse.json({ error: "not found" }, { status: 404 });

  // Replies are one level deep: a reply to a reply hangs off the same root.
  let parentId: string | null = null;
  if (input.parentId) {
    const parent = (await store.listComments(article.id)).find((c) => c.id === input.parentId);
    if (!parent) return NextResponse.json({ error: "invalid" }, { status: 400 });
    parentId = parent.parentId ?? parent.id;
  }

  let verdict = checkComment(input.name, input.body);
  if (verdict.status === "approved" && newsConfig.comments.aiModeration) {
    verdict = await aiCheckComment(article.title, input.body);
  }

  const comment = await store.addComment({
    articleId: article.id,
    parentId,
    authorName: input.name,
    body: input.body,
    status: verdict.status,
    moderationNote: verdict.note,
    ipHash,
  });
  return NextResponse.json({ status: comment.status, comment: toPublic(comment) }, { status: 201 });
}
