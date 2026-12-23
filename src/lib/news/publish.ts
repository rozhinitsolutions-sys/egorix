import { newsConfig } from "./config";
import { coverForRelease } from "./covers";
import { postToTelegram } from "./ingest/telegram";
import { getStore } from "./store";
import type { Article } from "./types";
import { absoluteUrl, articlePath } from "./urls";

/** Announces a published article in the Telegram channel (main language only). */
export async function announce(article: Article): Promise<void> {
  if (article.status !== "published" || article.locale !== newsConfig.contentLocales[0]) return;
  await postToTelegram(article, absoluteUrl(articlePath(article.locale, article.slug)));
}

/**
 * Puts an article on the site by the editor's decision or on schedule. A draft or a
 * queued article goes out as fresh news: dated now and announced. A hidden article was public before, so
 * it returns with its old date and without a second announcement.
 */
export async function publishArticle(id: string): Promise<void> {
  const store = getStore();
  const article = await store.getArticleById(id);
  if (!article || article.status === "published") return;
  if (article.status === "hidden") {
    await store.updateArticle(id, { status: "published" });
    return;
  }
  const cover = await coverForRelease(article);
  // Drawing takes a while: someone may have published, hidden or deleted the article meanwhile.
  if ((await store.getArticleById(id))?.status !== article.status) return;
  const publishedAt = new Date().toISOString();
  await store.updateArticle(id, { status: "published", publishedAt });
  // The article is already on the site, so a Telegram failure must not undo it.
  await announce({ ...article, imageUrl: cover ?? article.imageUrl, status: "published", publishedAt }).catch((err) =>
    console.error(`telegram: ${err instanceof Error ? err.message : String(err)}`),
  );
}
