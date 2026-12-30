import en from "../../messages/en.json";
import kk from "../../messages/kk.json";
import ru from "../../messages/ru.json";
import { siteDate } from "./banners";
import { newsConfig } from "./config";
import { formatDay } from "./format";
import { GUIDES } from "./guides";
import { escapeHtml, sendToChannel } from "./ingest/telegram";
import { formatNumber, formatTemp } from "./intl";
import { getStore } from "./store";
import { isSameStory, titleTokens } from "./text";
import type { Article } from "./types";
import { absoluteUrl, articlePath } from "./urls";
import { getRates, type Rates } from "./widgets/currency";
import { getWeather, type CityWeather } from "./widgets/weather";

const TEXTS: Record<string, typeof ru.News> = { ru: ru.News, kk: kk.News, en: en.News };

const STORIES = 5;
/** A shorter list is no digest: better silence than two lines. */
const MIN_STORIES = 3;
const PER_CATEGORY = 2;
const DAY_MS = 86_400_000;

export type Period = "day" | "week";
const DAYS: Record<Period, number> = { day: 1, week: 7 };

/** The most important stories of the period; one subject takes two places at most, unless there is nothing else. */
export function pickStories(articles: Article[], since: number): Article[] {
  const ranked = articles
    .filter((a) => Date.parse(a.publishedAt) >= since)
    .sort((a, b) => b.importance - a.importance || Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  const unique = ranked.filter((a, i) => !ranked.slice(0, i).some((b) => isSameStory(titleTokens(a.title), titleTokens(b.title))));
  const mixed = unique.filter((a, i) => unique.slice(0, i).filter((b) => b.category === a.category).length < PER_CATEGORY);
  return [...mixed, ...unique.filter((a) => !mixed.includes(a))].slice(0, STORIES);
}

export type DigestData = { period: Period; locale: string; stories: Article[]; rates: Rates | null; weather: CityWeather[]; now: number };

const link = (url: string, text: string) => `<a href="${escapeHtml(url)}">${escapeHtml(text)}</a>`;
const storyUrl = (a: Article) => absoluteUrl(articlePath(a.locale, a.slug));

function ratesLine({ rates: list, base, date, provider }: Rates, locale: string, t: typeof ru.News.telegram): string {
  const sign = base === "KZT" ? "₸" : base === "RUB" ? "₽" : base;
  const names: Record<string, string> = t.currencies;
  const values = list.map(({ code, nominal, value, change }) => {
    const step = (change ?? 0) / nominal;
    const moved = Math.abs(step) >= 0.005 ? ` (${step > 0 ? "+" : "\u2212"}${formatNumber(Math.abs(step), locale)})` : "";
    return `${names[code] ?? code} ${formatNumber(value / nominal, locale)} ${sign}${moved}`;
  });
  return `<b>${escapeHtml(t.rates.replace("{date}", date))}</b>\n${values.join("\n")}\n${escapeHtml(provider)}`;
}

function weatherLine(w: CityWeather, locale: string, texts: typeof ru.News): string {
  const parts = [formatTemp(w.temp), texts.widgets.conditions[w.condition]];
  if (w.max !== null) parts.push(texts.telegram.today.replace("{temp}", formatTemp(w.max)));
  if (w.aqiLevel && w.aqiLevel !== "good" && w.aqiLevel !== "moderate") parts.push(`${texts.widgets.airQuality.toLowerCase()} ${texts.widgets.aqi[w.aqiLevel]}`);
  return `${w.city.name[locale] ?? w.city.name.ru}: ${parts.join(", ")}`;
}

/** The text of the post, in Telegram's HTML. */
export function composeDigest({ period, locale, stories, rates, weather, now }: DigestData): string {
  const texts = TEXTS[locale] ?? TEXTS.ru;
  const t = texts.telegram;
  const parts = [
    `<b>${t[period]}</b>\n${formatDay(now, locale)}`,
    stories.map((a, i) => `${i + 1}. ${link(storyUrl(a), a.title)}`).join("\n\n"),
  ];
  if (rates) parts.push(ratesLine(rates, locale, t));
  if (weather.length > 0) parts.push(`<b>${texts.widgets.weather}</b>\n${weather.map((w) => weatherLine(w, locale, texts)).join("\n")}`);
  // The guides exist in Russian only. A new one every day, in turn.
  const guide = GUIDES[Math.floor(Date.parse(siteDate(now)) / DAY_MS) % GUIDES.length];
  if (locale === "ru") parts.push(`<b>${t.tip}</b>\n${link(absoluteUrl(`/ru/news/guides/${guide.slug}`), guide.title)}`);
  parts.push(link(absoluteUrl(`/${locale}/news`), t.all));
  return parts.join("\n\n");
}

/** Posts the digest to the Telegram channel. No AI and no tokens: the stories are already written. */
export async function sendDigest(period: Period = "day", now = Date.now()): Promise<"sent" | "off" | "few"> {
  if (!newsConfig.telegram.ready) return "off";
  const locale = newsConfig.contentLocales[0];
  const stories = pickStories(await getStore().listArticles({ locale, limit: 60 * DAYS[period] }), now - DAYS[period] * DAY_MS);
  if (stories.length < MIN_STORIES) return "few";
  const [rates, weather] = await Promise.all([getRates(), getWeather()]);
  await sendToChannel(composeDigest({ period, locale, stories, rates, weather, now }), {
    url: storyUrl(stories[0]),
    prefer_large_media: true,
    show_above_text: true,
  });
  return "sent";
}
