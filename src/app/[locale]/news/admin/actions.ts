"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, createSessionToken, isAdmin, passwordMatches } from "@/lib/news/auth";
import { runIngest } from "@/lib/news/ingest/pipeline";
import { makeCover } from "@/lib/news/covers";
import { publishArticle } from "@/lib/news/publish";
import { refreshAll } from "@/lib/news/refresh";
import { getStore } from "@/lib/news/store";
import { videoIdFrom } from "@/lib/news/videos";
import type { ArticleStatus, CommentStatus } from "@/lib/news/types";

async function requireAdmin() {
  if (!(await isAdmin())) throw new Error("unauthorized");
}

export async function login(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  // A small fixed delay slows down password guessing.
  await new Promise((r) => setTimeout(r, 600));
  if (!passwordMatches(password)) return;
  const { token, maxAge } = createSessionToken();
  (await cookies()).set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  });
}

export async function logout() {
  (await cookies()).delete(ADMIN_COOKIE);
}

/** For changes made past the site, straight in the database. */
export async function refreshPages() {
  await requireAdmin();
  refreshAll();
}

export async function collectNow() {
  await requireAdmin();
  await runIngest().catch(() => undefined);
  refreshAll();
}

export async function setArticleStatus(id: string, status: ArticleStatus) {
  await requireAdmin();
  if (status === "published") await publishArticle(id);
  else await getStore().updateArticle(id, { status });
  refreshAll();
}

/** Draws a cover, or a new one in place of a poor one. */
export async function drawCover(id: string, locale: string) {
  await requireAdmin();
  const article = await getStore().getArticleById(id);
  let notice = "cover-failed";
  if (article) {
    try {
      notice = (await makeCover(article)).kind === "made" ? "cover-made" : "cover-unsuitable";
    } catch (err) {
      console.error(err instanceof Error ? err.message : String(err));
    }
  }
  refreshAll();
  redirect(`/${locale}/news/admin?notice=${notice}`);
}

/** Attaches a YouTube video by its link; an empty link removes it. */
export async function setArticleVideo(id: string, locale: string, formData: FormData) {
  await requireAdmin();
  const link = String(formData.get("link") ?? "").trim();
  const videoId = videoIdFrom(link);
  if (link && !videoId) redirect(`/${locale}/news/admin?notice=video-invalid`);
  let video = null;
  if (videoId) {
    const watch = encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`);
    const info = await fetch(`https://www.youtube.com/oembed?format=json&url=${watch}`, { signal: AbortSignal.timeout(8000) })
      .then((r) => (r.ok ? (r.json() as Promise<{ title?: string; author_name?: string }>) : null))
      .catch(() => null);
    const article = await getStore().getArticleById(id);
    video = { id: videoId, title: info?.title ?? article?.title ?? "", channel: info?.author_name ?? "" };
  }
  await getStore().updateArticle(id, { video });
  refreshAll();
  redirect(`/${locale}/news/admin?notice=video-saved`);
}

export async function deleteArticle(id: string) {
  await requireAdmin();
  await getStore().deleteArticle(id);
  refreshAll();
}

export async function setCommentStatus(id: string, status: CommentStatus) {
  await requireAdmin();
  await getStore().setCommentStatus(id, status);
  refreshAll();
}

export async function deleteComment(id: string) {
  await requireAdmin();
  await getStore().deleteComment(id);
  refreshAll();
}
