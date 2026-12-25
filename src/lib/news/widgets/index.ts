import { routing } from "@/i18n/routing";
import { formatToday } from "../format";
import { getCrypto, type Coin } from "./crypto";
import { getRates, type Rates } from "./currency";
import { getWeather, type CityWeather } from "./weather";

/** What /api/widgets answers. `today` is the date in words for each language of the menu. */
export type WidgetData = { today: Record<string, string>; weather: CityWeather[]; rates: Rates | null; crypto: Coin[] };

export async function getWidgets(): Promise<WidgetData> {
  const [weather, rates, crypto] = await Promise.all([getWeather(), getRates(), getCrypto()]);
  return { today: Object.fromEntries(routing.locales.map((l) => [l, formatToday(l)])), weather, rates, crypto };
}
