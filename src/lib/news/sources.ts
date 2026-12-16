import { readFile } from "node:fs/promises";
import { newsConfig } from "./config";
import type { FeedSource } from "./types";

/**
 * Default RSS sources. Check each feed before launch (open it in a browser or an
 * RSS reader) and check the site's terms: some publishers forbid automated use.
 * Failing feeds do not break the run: the admin page shows each source's status.
 *
 * To use your own list without editing code, point NEWS_SOURCES_FILE at a JSON
 * file with the same shape (an array of FeedSource).
 */
export const DEFAULT_SOURCES: FeedSource[] = [
  // Kazakhstan
  { id: "tengrinews", name: "Tengrinews", url: "https://tengrinews.kz/news.rss", defaultCategory: "kazakhstan", weight: 3 },
  { id: "kaztag", name: "КазТАГ", url: "https://kaztag.kz/upload/export/yandex-news.xml", defaultCategory: "kazakhstan", weight: 3 },
  { id: "akorda", name: "Akorda.kz", url: "https://www.akorda.kz/ru/rss", defaultCategory: "politics", weight: 3 },
  { id: "kursiv", name: "Kursiv", url: "https://kz.kursiv.media/feed/", defaultCategory: "economy", weight: 2 },
  { id: "lada", name: "Lada.kz", url: "https://www.lada.kz/rss.xml", defaultCategory: "kazakhstan", weight: 1 },
  // World, in Russian
  { id: "bbc-russian", name: "BBC News Русская служба", url: "https://feeds.bbci.co.uk/russian/rss.xml", defaultCategory: "world", weight: 3 },
  { id: "interfax", name: "Интерфакс", url: "https://www.interfax.ru/rss.asp", defaultCategory: "world", weight: 3 },
  // Technology
  { id: "habr-news", name: "Хабр Новости", url: "https://habr.com/ru/rss/news/?fl=ru", defaultCategory: "tech", weight: 2 },
  { id: "3dnews", name: "3DNews", url: "https://3dnews.ru/news/rss/", defaultCategory: "tech", weight: 1 },
];

export async function loadSources(): Promise<FeedSource[]> {
  const file = newsConfig.ingest.sourcesFile;
  const sources = file ? (JSON.parse(await readFile(file, "utf8")) as FeedSource[]) : DEFAULT_SOURCES;
  return sources.filter((s) => s.enabled !== false);
}
