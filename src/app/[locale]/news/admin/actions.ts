"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, createSessionToken, isAdmin, passwordMatches } from "@/lib/news/auth";
import { runIngest } from "@/lib/news/ingest/pipeline";
import { makeCover } from "@/lib/news/covers";
import { publishArticle } from "@/lib/news/publish";
import { getStore } from "@/lib/news/store";
import type { ArticleStatus, CommentStatus } from "@/lib/news/types";

async function requireAdmin() {
  if (!(await isAdmin())) throw new Error("unauthorized");
}

function refresh() {
  revalidatePath("/", "layout");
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
  refresh();
}

export async function logout() {
  (await cookies()).delete(ADMIN_COOKIE);
  refresh();
}

export async function collectNow() {
  await requireAdmin();
  await runIngest().catch(() => undefined);
  refresh();
}

export async function setArticleStatus(id: string, status: ArticleStatus) {
  await requireAdmin();
  if (status === "published") await publishArticle(id);
  else await getStore().updateArticle(id, { status });
  refresh();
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
  refresh();
  redirect(`/${locale}/news/admin?notice=${notice}`);
}

export async function deleteArticle(id: string) {
  await requireAdmin();
  await getStore().deleteArticle(id);
  refresh();
}

export async function setCommentStatus(id: string, status: CommentStatus) {
  await requireAdmin();
  await getStore().setCommentStatus(id, status);
  refresh();
}

export async function deleteComment(id: string) {
  await requireAdmin();
  await getStore().deleteComment(id);
  refresh();
}
