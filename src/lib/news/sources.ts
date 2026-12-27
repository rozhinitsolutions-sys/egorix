import { readFile } from "node:fs/promises";
import { newsConfig } from "./config";
import type { FeedSource } from "./types";

/** State media of Kazakhstan answer to one owner, so they cannot confirm each other. */
const KZ_STATE = "kz-state";

/**
 * Default RSS sources. How they were chosen: docs/NEWS_PLAN.md, section 3.
 *
 * weight 3: international newsrooms with public correction rules, leading
 * science and technology editors, agencies and official primary sources;
 * weight 2: solid professional outlets; weight 1: useful, but never enough alone.
 *
 * Some addresses are not confirmed: `alternates` are tried in turn, and the
 * admin page shows which feeds do not answer. A failing feed does not break the
 * run. Check each site's terms too: some publishers forbid automated use.
 *
 * To use your own list without editing code, point NEWS_SOURCES_FILE at a JSON
 * file with the same shape (an array of FeedSource).
 */
export const DEFAULT_SOURCES: FeedSource[] = [
  // Kazakhstan, in Russian
  { id: "tengrinews", name: "Tengrinews", url: "https://tengrinews.kz/news.rss", defaultCategory: "kazakhstan", weight: 2, domains: ["tengrihealth.kz"] },
  { id: "vlast", name: "Власть", url: "https://vlast.kz/rss/", alternates: ["https://vlast.kz/rss", "https://vlast.kz/feed/"], defaultCategory: "politics", weight: 3 },
  { id: "azattyq-ru", name: "Радио Азаттык", url: "https://rus.azattyq.org/api/", defaultCategory: "kazakhstan", weight: 2, outlet: "azattyq", domains: ["azattyqasia.org", "azattyq.org"] },
  { id: "kursiv", name: "Kursiv", url: "https://kz.kursiv.media/feed/", defaultCategory: "economy", weight: 2 },
  { id: "orda", name: "Orda.kz", url: "https://orda.kz/feed/", alternates: ["https://orda.kz/rss/"], defaultCategory: "kazakhstan", weight: 2 },
  { id: "inform", name: "Казинформ", url: "https://www.inform.kz/rss/rus.xml", alternates: ["https://www.inform.kz/rss"], defaultCategory: "kazakhstan", weight: 2, owner: KZ_STATE, outlet: "inform" },
  { id: "lada", name: "Lada.kz", url: "https://www.lada.kz/rss.xml", defaultCategory: "kazakhstan", weight: 1 },
  // Kazakhstan: money, business and technology
  { id: "digitalbusiness", name: "Digital Business", url: "https://digitalbusiness.kz/feed/", defaultCategory: "tech", weight: 2 },
  { id: "inbusiness", name: "Inbusiness.kz", url: "https://inbusiness.kz/ru/rss", alternates: ["https://inbusiness.kz/rss", "https://inbusiness.kz/rss.xml"], defaultCategory: "economy", weight: 2 },
  { id: "bizmedia", name: "Bizmedia.kz", url: "https://bizmedia.kz/feed/", alternates: ["https://bizmedia.kz/rss.xml"], defaultCategory: "economy", weight: 1 },
  { id: "profit", name: "Profit.kz", url: "https://profit.kz/rss/", alternates: ["https://profit.kz/rss.xml", "https://profit.kz/rss/news/"], defaultCategory: "tech", weight: 2 },
  { id: "bluescreen", name: "Bluescreen.kz", url: "https://bluescreen.kz/feed/", alternates: ["https://bluescreen.kz/rss/"], defaultCategory: "tech", weight: 1 },
  { id: "the-tech", name: "The Tech", url: "https://the-tech.kz/feed/", defaultCategory: "tech", weight: 1 },
  // Kazakhstan, in Kazakh (only with AI, which translates)
  { id: "azattyq-kk", name: "Азаттық", url: "https://www.azattyq.org/api/", defaultCategory: "kazakhstan", weight: 2, language: "kk", outlet: "azattyq", domains: ["azattyqasia.org", "azattyq.org"] },
  { id: "egemen", name: "Egemen Qazaqstan", url: "https://egemen.kz/rss", alternates: ["https://egemen.kz/feed", "https://egemen.kz/rss.xml"], defaultCategory: "kazakhstan", weight: 2, language: "kk", owner: KZ_STATE },
  { id: "tengrinews-kk", name: "Tengrinews", url: "https://kaz.tengrinews.kz/news.rss", defaultCategory: "kazakhstan", weight: 2, language: "kk", outlet: "tengrinews" },
  // Kazakhstan and Central Asia, in English
  { id: "timesca", name: "The Times of Central Asia", url: "https://timesca.com/feed/", defaultCategory: "kazakhstan", weight: 2, language: "en" },
  { id: "astanatimes", name: "The Astana Times", url: "https://astanatimes.com/feed/", defaultCategory: "kazakhstan", weight: 1, language: "en", owner: KZ_STATE },
  // World, in Russian
  { id: "bbc-russian", name: "BBC News Русская служба", url: "https://feeds.bbci.co.uk/russian/rss.xml", defaultCategory: "world", weight: 3, outlet: "bbc", domains: ["bbc.com", "bbc.co.uk"] },
  { id: "dw-russian", name: "DW", url: "https://rss.dw.com/xml/rss-ru-all", defaultCategory: "world", weight: 3, outlet: "dw" },
  { id: "un-russian", name: "Новости ООН", url: "https://news.un.org/feed/subscribe/ru/news/all/rss.xml", defaultCategory: "world", weight: 3, official: true },
  { id: "euronews-russian", name: "Euronews", url: "https://ru.euronews.com/rss", defaultCategory: "world", weight: 2 },
  { id: "interfax", name: "Интерфакс", url: "https://www.interfax.ru/rss.asp", defaultCategory: "world", weight: 2, domains: ["sport-interfax.ru", "interfax-russia.ru"] },
  { id: "kommersant", name: "Коммерсантъ", url: "https://www.kommersant.ru/RSS/news.xml", defaultCategory: "economy", weight: 2 },
  // World, in English
  { id: "bbc-world", name: "BBC News", url: "https://feeds.bbci.co.uk/news/world/rss.xml", defaultCategory: "world", weight: 3, language: "en", outlet: "bbc", domains: ["bbc.com", "bbc.co.uk"] },
  { id: "dw-en", name: "DW", url: "https://rss.dw.com/xml/rss-en-all", defaultCategory: "world", weight: 3, language: "en", outlet: "dw" },
  { id: "npr", name: "NPR", url: "https://feeds.npr.org/1004/rss.xml", defaultCategory: "world", weight: 3, language: "en" },
  { id: "guardian-world", name: "The Guardian", url: "https://www.theguardian.com/world/rss", defaultCategory: "world", weight: 3, language: "en", outlet: "guardian" },
  { id: "france24", name: "France 24", url: "https://www.france24.com/en/rss", defaultCategory: "world", weight: 2, language: "en" },
  { id: "aljazeera", name: "Al Jazeera", url: "https://www.aljazeera.com/xml/rss/all.xml", defaultCategory: "world", weight: 2, language: "en" },
  // Technology
  { id: "bbc-tech", name: "BBC News", url: "https://feeds.bbci.co.uk/news/technology/rss.xml", defaultCategory: "tech", weight: 3, language: "en", outlet: "bbc", domains: ["bbc.com", "bbc.co.uk"] },
  { id: "arstechnica", name: "Ars Technica", url: "https://feeds.arstechnica.com/arstechnica/index", defaultCategory: "tech", weight: 3, language: "en" },
  { id: "technologyreview", name: "MIT Technology Review", url: "https://www.technologyreview.com/feed/", defaultCategory: "tech", weight: 3, language: "en" },
  { id: "ieee", name: "IEEE Spectrum", url: "https://spectrum.ieee.org/feeds/feed.rss", defaultCategory: "tech", weight: 3, language: "en" },
  // Ars Technica and WIRED share an owner (Condé Nast) but not a newsroom.
  { id: "wired", name: "WIRED", url: "https://www.wired.com/feed/rss", defaultCategory: "tech", weight: 3, language: "en" },
  { id: "theverge", name: "The Verge", url: "https://www.theverge.com/rss/index.xml", defaultCategory: "tech", weight: 2, language: "en" },
  { id: "techcrunch", name: "TechCrunch", url: "https://techcrunch.com/feed/", defaultCategory: "tech", weight: 2, language: "en" },
  { id: "404media", name: "404 Media", url: "https://www.404media.co/rss/", defaultCategory: "tech", weight: 2, language: "en" },
  // About AI only. The company blogs announce their own products, so they do not count as official proof.
  { id: "the-decoder", name: "The Decoder", url: "https://the-decoder.com/feed/", defaultCategory: "tech", weight: 2, language: "en" },
  { id: "openai", name: "OpenAI", url: "https://openai.com/news/rss.xml", defaultCategory: "tech", weight: 1, language: "en" },
  { id: "deepmind", name: "Google DeepMind", url: "https://deepmind.google/blog/rss.xml", defaultCategory: "tech", weight: 1, language: "en" },
  { id: "habr-news", name: "Хабр Новости", url: "https://habr.com/ru/rss/news/?fl=ru", defaultCategory: "tech", weight: 1 },
  { id: "3dnews", name: "3DNews", url: "https://3dnews.ru/news/rss/", defaultCategory: "tech", weight: 1 },
  // Science and space
  { id: "nature", name: "Nature", url: "https://www.nature.com/nature.rss", defaultCategory: "tech", weight: 3, language: "en" },
  { id: "science", name: "Science", url: "https://www.science.org/rss/news_current.xml", defaultCategory: "tech", weight: 3, language: "en" },
  { id: "guardian-science", name: "The Guardian", url: "https://www.theguardian.com/science/rss", defaultCategory: "tech", weight: 3, language: "en", outlet: "guardian" },
  { id: "nasa", name: "NASA", url: "https://www.nasa.gov/news-release/feed/", defaultCategory: "tech", weight: 3, language: "en", official: true },
  { id: "spacenews", name: "SpaceNews", url: "https://spacenews.com/feed/", defaultCategory: "tech", weight: 2, language: "en" },
  { id: "nplus1", name: "N + 1", url: "https://nplus1.ru/rss", defaultCategory: "tech", weight: 2 },
  // University press releases, not journalism.
  { id: "sciencedaily", name: "ScienceDaily", url: "https://www.sciencedaily.com/rss/top.xml", defaultCategory: "tech", weight: 1, language: "en" },
  // Sport and culture
  { id: "bbc-sport", name: "BBC Sport", url: "https://feeds.bbci.co.uk/sport/rss.xml", defaultCategory: "sport", weight: 3, language: "en", outlet: "bbc", domains: ["bbc.com", "bbc.co.uk"] },
  { id: "espn", name: "ESPN", url: "https://www.espn.com/espn/rss/news", defaultCategory: "sport", weight: 2, language: "en" },
  { id: "guardian-culture", name: "The Guardian", url: "https://www.theguardian.com/culture/rss", defaultCategory: "culture", weight: 3, language: "en", outlet: "guardian" },
  { id: "variety", name: "Variety", url: "https://variety.com/feed/", defaultCategory: "culture", weight: 2, language: "en" },
];

/** Who stands behind an outlet known only by its name (from a stored article). */
export function ownerByName(name: string): string {
  const source = DEFAULT_SOURCES.find((s) => s.name === name);
  return source?.owner ?? source?.outlet ?? source?.id ?? name;
}

export async function loadSources(): Promise<FeedSource[]> {
  const file = newsConfig.ingest.sourcesFile;
  const sources = file ? (JSON.parse(await readFile(file, "utf8")) as FeedSource[]) : DEFAULT_SOURCES;
  return sources.filter((s) => s.enabled !== false && (newsConfig.ai.enabled || (s.language ?? "ru") === "ru"));
}
