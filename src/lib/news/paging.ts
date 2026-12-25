/** The number of an older page of a list, from its address; null when the address is wrong. The first page is the list itself. */
export function pageNumber(raw: string): number | null {
  return /^[1-9]\d{0,3}$/.test(raw) && raw !== "1" ? Number(raw) : null;
}

/**
 * Older pages used to be /ru/news?page=2. A page that reads its query is built anew
 * for every reader, so the number moved into the path: /ru/news/page/2.
 */
export function movedPage(address: string): URL | null {
  const url = new URL(address);
  const page = url.searchParams.get("page");
  if (page === null || !/^\/\w\w\/news(\/category\/\w+)?\/?$/.test(url.pathname)) return null;
  url.searchParams.delete("page");
  if (pageNumber(page)) url.pathname = `${url.pathname.replace(/\/$/, "")}/page/${page}`;
  return url;
}
