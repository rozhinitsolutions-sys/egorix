/**
 * How long people work to buy a piece of technology, in Kazakhstan and in the
 * US. Wages are medians before tax in both countries. Written by hand: change
 * a figure only together with its source and the date below.
 */
export const WORK_HOURS_UPDATED = "2026-12-27";

/** Median monthly wage in Kazakhstan, Q3 2026, and the 2026 norm of a five-day, 40-hour week. */
export const KZ = { monthlyWage: 332_259, hoursPerYear: 1_976 } as const;
/** Median weekly earnings of full-time workers in the US, Q3 2026, counted as a 40-hour week. */
export const US = { weeklyWage: 1_232, hoursPerWeek: 40 } as const;

export const HOURS_PER_MONTH = KZ.hoursPerYear / 12;
export const KZ_HOURLY = KZ.monthlyWage / HOURS_PER_MONTH;
export const US_HOURLY = US.weeklyWage / US.hoursPerWeek;

export type WorkItem = {
  id: string;
  name: string;
  /** Price in Kazakhstan: tenge, or dollars when the service charges the same everywhere. */
  kzt?: number;
  /** Price in the US before sales tax. Left out when we found no reliable one. */
  usd?: number;
  monthly: boolean;
  source: { name: string; url: string };
};

export const WORK_ITEMS: WorkItem[] = [
  { id: "iphone", name: "iPhone 18 Pro, 256 GB", kzt: 849_990, usd: 1_199, monthly: false, source: { name: "Bes.media", url: "https://bes.media/news/stali-izvestny-tseny-na-iphone-18-pro-i-iphone-18-pro-max-v-kazahstane/" } },
  { id: "ps5", name: "PlayStation 5 Slim", kzt: 409_990, monthly: false, source: { name: "Sulpak", url: "https://www.sulpak.kz/g/igroviye_pristavki_sony_playstation_5_slim_cfi_2008a" } },
  { id: "starlink", name: "Starlink Residential 100 Mbps", kzt: 24_495, monthly: true, source: { name: "Raem.kz", url: "https://raem.kz/starlink-kazakhstan-price/" } },
  { id: "chatgpt-plus", name: "ChatGPT Plus", kzt: 9_990, usd: 20, monthly: true, source: { name: "A-LUX", url: "https://a-lux.kz/blog/skolko-stoit-chatgpt-v-kazahstane/" } },
  { id: "claude-pro", name: "Claude Pro", usd: 20, monthly: true, source: { name: "CostGoat", url: "https://costgoat.com/pricing/claude" } },
  { id: "chatgpt-go", name: "ChatGPT Go", kzt: 3_390, usd: 8, monthly: true, source: { name: "A-LUX", url: "https://a-lux.kz/blog/skolko-stoit-chatgpt-v-kazahstane/" } },
  { id: "youtube", name: "YouTube Premium", kzt: 2_700, monthly: true, source: { name: "Digital Business", url: "https://digitalbusiness.kz/2026-04-05/kak-smotret-youtube-bez-reklami-samie-proverennie-sposobi/" } },
];

/** What the wages and the prices in the US rest on. */
export const WORK_SOURCES = [
  { name: "Zakon.kz: 332 259 ₸", url: "https://www.zakon.kz/finansy/6541592-srednyaya-zarplata-v-kazakhstane-sostavila-463-834-tege-pri-etom-realnye-dokhody-za-god-snizilis.html" },
  { name: "Prg.kz: 1 976 h", url: "https://prg.kz/m/amp/document/36825139" },
  { name: "BLS: $1,232", url: "https://www.bls.gov/news.release/wkyeng.nr0.htm" },
  { name: "Apple: $1,199", url: "https://www.apple.com/newsroom/2026/09/apple-debuts-iphone-18-pro-and-iphone-18-pro-max/" },
  { name: "ChatGPT: $8, $20", url: "https://www.growthcab.com/ai-pricing" },
];

export type WorkRow = WorkItem & { price: number; kzHours: number; usHours: number | null };

/** Rows of the table. Without the dollar rate, services priced only in dollars are left out. */
export function workRows(rate: number | undefined): WorkRow[] {
  return WORK_ITEMS.flatMap((item) => {
    const price = item.kzt ?? (rate && item.usd ? Math.round((item.usd * rate) / 10) * 10 : undefined);
    if (!price) return [];
    return [{ ...item, price, kzHours: price / KZ_HOURLY, usHours: item.usd ? item.usd / US_HOURLY : null }];
  });
}

/** Hours for someone with this monthly pay, on the usual working month. */
export const ownHours = (price: number, monthlyPay: number) => price / (monthlyPay / HOURS_PER_MONTH);

/** 421 → hours, 0.65 → minutes: one unit that is easy to picture. */
export function workTime(hours: number): { unit: "hours" | "minutes"; value: number } {
  if (hours < 1) return { unit: "minutes", value: Math.max(1, Math.round(hours * 60)) };
  return { unit: "hours", value: hours < 10 ? Math.round(hours * 10) / 10 : Math.round(hours) };
}
