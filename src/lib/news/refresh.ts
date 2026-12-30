import { revalidatePath } from "next/cache";
import { routing } from "@/i18n/routing";
import { TOPIC_IDS, topicsOf } from "./topics";
import { CATEGORY_IDS, type Article } from "./types";
import { articlePath } from "./urls";

/*
 * Pages are kept ready for every reader until their time is up. These calls drop the
 * ready copies early, so that a change is on the site at once. Only what changed is
 * dropped: every new copy counts towards the host's monthly allowance.
 */

/** After these articles came out or changed. Without them, every list. */
export function refreshLists(articles?: readonly Pick<Article, "category" | "tags" | "title">[]): void {
  // The first three show articles of all sections, and on the older pages every article moves down.
  for (const route of ["/[locale]/news", "/[locale]/news/my", "/[locale]/news/page/[page]", "/[locale]/news/category/[category]/page/[page]"]) revalidatePath(route, "page");
  const categories = new Set(articles?.map((a) => a.category) ?? CATEGORY_IDS);
  const topics = new Set(articles?.flatMap(topicsOf) ?? TOPIC_IDS);
  for (const locale of routing.locales) {
    for (const category of categories) revalidatePath(`/${locale}/news/category/${category}`);
    for (const topic of topics) revalidatePath(`/${locale}/news/topic/${topic}`);
  }
}

/** After a comment, a release or a new source. Every language of the menu has its own copy. */
export function refreshArticle(slug: string): void {
  for (const locale of routing.locales) revalidatePath(articlePath(locale, slug));
}

/** After the editor's work, which can touch any page. */
export function refreshAll(): void {
  revalidatePath("/", "layout");
}
