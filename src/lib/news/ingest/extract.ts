import { parse, type HTMLElement } from "node-html-parser";
import { fetchText } from "../http";
import { collapseWhitespace, decodeEntities } from "../text";

const NOISE = "script,style,noscript,iframe,nav,header,footer,aside,form,figure figcaption,.comments,.related,.share,.social,.advert,.ads,.banner,.subscribe";

function paragraphsOf(root: HTMLElement): string[] {
  return root
    .querySelectorAll("p")
    .map((p) => collapseWhitespace(decodeEntities(p.textContent)))
    .filter((t) => t.length >= 40 && !/cookie|подпис(ывайтесь|аться)|telegram-канал|реклама/i.test(t));
}

/**
 * Pulls the main text out of an article page: picks the container with the most
 * paragraph text (an <article> when the page has one). Good enough for most news
 * sites; it is only used as background material for the AI editor, never shown.
 */
export function extractMainText(html: string, maxChars = 6000): { text: string; image: string | null } {
  const root = parse(html, { blockTextElements: { script: false, style: false, noscript: false } });
  const image = root.querySelector('meta[property="og:image"]')?.getAttribute("content") ?? null;
  for (const el of root.querySelectorAll(NOISE)) el.remove();

  const candidates = [...root.querySelectorAll("article, [itemprop=articleBody], main, .article, .article-body, .news-text, .content")];
  let best: string[] = [];
  for (const c of candidates) {
    const paragraphs = paragraphsOf(c);
    if (paragraphs.join("").length > best.join("").length) best = paragraphs;
  }
  if (best.join("").length < 300) {
    // Fall back to the parent element holding the most paragraphs.
    const byParent = new Map<HTMLElement, number>();
    for (const p of root.querySelectorAll("p")) {
      if (p.parentNode) byParent.set(p.parentNode, (byParent.get(p.parentNode) ?? 0) + p.textContent.length);
    }
    const parent = [...byParent.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    if (parent) best = paragraphsOf(parent);
  }

  let text = "";
  for (const p of best) {
    if (text.length + p.length > maxChars) break;
    text += `${p}\n\n`;
  }
  return { text: text.trim(), image: image?.startsWith("http") ? image : null };
}

export async function fetchArticleText(url: string): Promise<{ text: string; image: string | null }> {
  try {
    return extractMainText(await fetchText(url, 10_000));
  } catch {
    return { text: "", image: null };
  }
}
