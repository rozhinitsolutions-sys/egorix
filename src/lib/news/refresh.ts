import { revalidatePath } from "next/cache";
import { routing } from "@/i18n/routing";
import { CATEGORY_IDS, type CategoryId } from "./types";
import { articlePath } from "./urls";

/*
 * Pages are kept ready for every reader until their time is up. These calls drop the
 * ready copies early, so that a change is on the site at once. Only what changed is
 * dropped: every new copy counts towards the host's monthly allowance.
 */

/** After articles of these sections came out. */
export function refreshLists(categories: readonly CategoryId[] = CATEGORY_IDS): void {
  // On the older pages every article moves down.
  for (const route of ["/[locale]/news", "/[locale]/news/page/[page]", "/[locale]/news/category/[category]/page/[page]"]) revalidatePath(route, "page");
  for (const category of new Set(categories)) for (const locale of routing.locales) revalidatePath(`/${locale}/news/category/${category}`);
}

/** After a comment, a release or a new source. Every language of the menu has its own copy. */
export function refreshArticle(slug: string): void {
  for (const locale of routing.locales) revalidatePath(articlePath(locale, slug));
}

/** After the editor's work, which can touch any page. */
export function refreshAll(): void {
  revalidatePath("/", "layout");
}
