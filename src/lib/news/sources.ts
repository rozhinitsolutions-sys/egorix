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
  { id: "akorda", name: "Akorda.kz", url: "https://www.akorda.kz/ru/rss", defaultCategory: "politics", weight: 3, official: true },
  { id: "kursiv", name: "Kursiv", url: "https://kz.kursiv.media/feed/", defaultCategory: "economy", weight: 2 },
  { id: "lada", name: "Lada.kz", url: "https://www.lada.kz/rss.xml", defaultCategory: "kazakhstan", weight: 1 },
  // More Kazakh outlets, so that stories can be checked against each other.
  // Addresses not confirmed yet: the admin page shows which ones answer.
  { id: "inform", name: "Казинформ", url: "https://www.inform.kz/rss/rus.xml", defaultCategory: "kazakhstan", weight: 3 },
  { id: "zakon", name: "Zakon.kz", url: "https://www.zakon.kz/rss/", defaultCategory: "kazakhstan", weight: 2 },
  { id: "informburo", name: "Informburo.kz", url: "https://informburo.kz/rss", defaultCategory: "kazakhstan", weight: 2 },
  { id: "vlast", name: "Власть", url: "https://vlast.kz/rss/", defaultCategory: "politics", weight: 2 },
  { id: "orda", name: "Orda.kz", url: "https://orda.kz/feed/", defaultCategory: "kazakhstan", weight: 2 },
  // World, in Russian
  { id: "bbc-russian", name: "BBC News Русская служба", url: "https://feeds.bbci.co.uk/russian/rss.xml", defaultCategory: "world", weight: 3, domains: ["bbc.com", "bbc.co.uk"] },
  { id: "interfax", name: "Интерфакс", url: "https://www.interfax.ru/rss.asp", defaultCategory: "world", weight: 3, domains: ["sport-interfax.ru", "interfax-russia.ru"] },
  // Technology
  { id: "habr-news", name: "Хабр Новости", url: "https://habr.com/ru/rss/news/?fl=ru", defaultCategory: "tech", weight: 2 },
  { id: "3dnews", name: "3DNews", url: "https://3dnews.ru/news/rss/", defaultCategory: "tech", weight: 2 },
];

export async function loadSources(): Promise<FeedSource[]> {
  const file = newsConfig.ingest.sourcesFile;
  const sources = file ? (JSON.parse(await readFile(file, "utf8")) as FeedSource[]) : DEFAULT_SOURCES;
  return sources.filter((s) => s.enabled !== false);
}
