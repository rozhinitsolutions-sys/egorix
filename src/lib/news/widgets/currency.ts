import { XMLParser } from "fast-xml-parser";
import { newsConfig } from "../config";

export type Rate = { code: string; nominal: number; value: number; change: number | null };
export type Rates = { base: string; provider: string; date: string; rates: Rate[] };

const xml = new XMLParser({ parseTagValue: false, isArray: (name) => name === "item" });

async function get(url: string, maxAge: number): Promise<Response> {
  const res = await fetch(url, { next: { revalidate: maxAge }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res;
}

const num = (s: unknown) => Number.parseFloat(String(s ?? "").replace(",", ".").replace(/\s/g, ""));

/** National Bank of Kazakhstan: official rates in tenge. */
async function nbk(codes: string[], maxAge: number): Promise<Rates> {
  const doc = xml.parse(await (await get("https://nationalbank.kz/rss/rates_all.xml", maxAge)).text());
  const items = (doc?.rss?.channel?.item ?? []) as Record<string, unknown>[];
  const rates = codes.flatMap((code) => {
    const it = items.find((i) => String(i.title).trim().toUpperCase() === code);
    if (!it) return [];
    const change = num(it.change);
    return [{ code, nominal: num(it.quant) || 1, value: num(it.description), change: Number.isFinite(change) ? change : null }];
  });
  const date = String(items[0]?.pubDate ?? "");
  return { base: "KZT", provider: "Национальный банк РК", date, rates };
}

/** Bank of Russia rates in roubles, through the cbr-xml-daily.ru mirror. */
async function cbr(codes: string[], maxAge: number): Promise<Rates> {
  const data = (await (await get("https://www.cbr-xml-daily.ru/daily_json.js", maxAge)).json()) as {
    Date: string;
    Valute: Record<string, { Nominal: number; Value: number; Previous: number }>;
  };
  const rates = codes.flatMap((code) => {
    const v = data.Valute[code];
    return v ? [{ code, nominal: v.Nominal, value: v.Value, change: v.Value - v.Previous }] : [];
  });
  return { base: "RUB", provider: "Банк России", date: data.Date.slice(0, 10), rates };
}

/** open.er-api.com: free market rates for any base currency, updated daily. */
async function erapi(codes: string[], base: string, maxAge: number): Promise<Rates> {
  const data = (await (await get("https://open.er-api.com/v6/latest/USD", maxAge)).json()) as {
    result: string;
    time_last_update_utc: string;
    rates: Record<string, number>;
  };
  if (data.result !== "success" || !data.rates[base]) throw new Error("bad response");
  const rates = codes.filter((c) => c !== base && data.rates[c]).map((code) => ({
    code,
    nominal: 1,
    value: data.rates[base] / data.rates[code],
    change: null,
  }));
  return { base, provider: "ExchangeRate-API", date: data.time_last_update_utc.slice(5, 16), rates };
}

/**
 * `maxAge` is how old the rates may be, in seconds. A kept page is built again as often as the data in it expires,
 * so one that only mentions the rates asks for less fresh ones.
 */
export async function getRates(maxAge = 3600): Promise<Rates | null> {
  const { currencyProvider, currencies, currencyBase } = newsConfig.widgets;
  const attempts: (() => Promise<Rates>)[] = [];
  if (currencyProvider === "nbk") attempts.push(() => nbk(currencies, maxAge));
  if (currencyProvider === "cbr") attempts.push(() => cbr(currencies, maxAge));
  attempts.push(() => erapi(currencies, currencyProvider === "cbr" ? "RUB" : currencyBase, maxAge));
  for (const attempt of attempts) {
    try {
      const rates = await attempt();
      if (rates.rates.length) return rates;
    } catch {
      // try the next provider
    }
  }
  return null;
}
