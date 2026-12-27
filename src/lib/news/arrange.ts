/**
 * Pairs stories for a two-column grid. A story with a picture is much taller
 * than one without, so each takes a neighbour of its own kind; the odd one out
 * gets the full width. The order changes only as much as the pairs need.
 */
export function arrange<T extends { imageUrl: string | null }>(articles: T[]): { article: T; wide: boolean }[] {
  const left = [...articles];
  const out: { article: T; wide: boolean }[] = [];
  while (left.length > 0) {
    const article = left.shift()!;
    const i = left.findIndex((a) => !a.imageUrl === !article.imageUrl);
    if (i < 0) out.push({ article, wide: true });
    else out.push({ article, wide: false }, { article: left.splice(i, 1)[0], wide: false });
  }
  return out;
}
