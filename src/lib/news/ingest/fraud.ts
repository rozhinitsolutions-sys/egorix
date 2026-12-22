/**
 * Rule-based signs of scam and hidden advertising in source material. The rules
 * run on every story, with or without AI.
 *
 * hard: the text itself carries something a reader could lose money through (a
 *       wallet, a referral link, a promo code). Always held for the editor.
 * soft: wording typical of scams that honest news *about* scams uses as well.
 *       The AI fact checker decides; without AI the story is held.
 */
export type FraudSigns = { hard: string[]; soft: string[] };

const HARD: [RegExp, string][] = [
  [/(?:^|[^a-z0-9])(?:0x[a-fA-F0-9]{40}|bc1[a-z0-9]{25,60}|T[1-9A-HJ-NP-Za-km-z]{33})(?![a-zA-Z0-9])/, "адрес криптокошелька"],
  [/(?:t\.me|telegram\.me)\/(?:\+|joinchat|[a-z0-9_]*bot(?![a-z0-9_]))/i, "ссылка на закрытый чат или бота Telegram"],
  [/https?:\/\/\S+[?&](?:ref|aff|partner|promo|clickid)(?:_?id)?=/i, "реферальная ссылка"],
  [/промо-?код[а-яё]*\s*[:—–-]?\s*[«"“]?[A-Z0-9]{4,}/iu, "промокод"],
  [/(?:^|\D)(?:\d{4}[ -]){3}\d{4}(?!\d)/, "номер банковской карты"],
];

const SOFT: [RegExp, string][] = [
  [/гарантированн[а-яё]*\s+(?:доход|прибыл|заработ|выигрыш)/iu, "обещание гарантированного дохода"],
  [/(?:доход|заработ[а-яё]*|зарабатыва[а-яё]*|прибыль)[^.!?]{0,40}\d[^.!?]{0,30}(?:в день|в неделю|ежедневно|за сутки)/iu, "обещание быстрого заработка"],
  [/пассивн[а-яё]+ доход|заработ[а-яё]* без вложений|инвестиционн[а-яё]+ платформ/iu, "реклама инвестиций"],
  [/казино|букмекер|фрибет|1xbet|ставк[а-яё]+ на спорт|игров[а-яё]+ автомат/iu, "азартные игры"],
  [/(?:избавит|вылечит|излечит)[^.!?]{0,40}(?:навсегда|за \d+ (?:дн|день|недел))|чудо-?средств|врачи скрывают/iu, "обещание чудо-лечения"],
  [/(?:перейдите|переходите) по ссылке|успейте|количество мест ограничено|оставьте заявку|только сегодня/iu, "призыв к срочному действию"],
  [/розыгрыш[а-яё]*[^.!?]{0,40}(?:приз|iphone|айфон|денег|автомобил)|(?:получит|начислят)[^.!?]{0,40}каждый житель/iu, "раздача денег или призов"],
  [/на правах рекламы|партн[её]рский материал|erid[:=\s]/iu, "рекламный материал"],
];

export function fraudSigns(text: string): FraudSigns {
  const find = (rules: [RegExp, string][]) => rules.filter(([re]) => re.test(text)).map(([, label]) => label);
  return { hard: find(HARD), soft: find(SOFT) };
}

function siteOf(host: string): string | null {
  if (host === "localhost" || /^[\d.:[\]]+$/.test(host)) return null;
  const labels = host.toLowerCase().split(".");
  const size = /^(?:co|com|org|gov|net)$/.test(labels[labels.length - 2] ?? "") && labels.length > 2 ? 3 : 2;
  return labels.slice(-size).join(".");
}

/**
 * True when a feed item leads to another site than the outlet's own: a sign of
 * a hacked feed or of paid links slipped into it.
 */
export function isForeignLink(itemUrl: string, feedUrl: string, extraDomains: string[] = []): boolean {
  try {
    const feed = siteOf(new URL(feedUrl).hostname);
    const item = siteOf(new URL(itemUrl).hostname);
    if (!feed) return false; // a local test feed
    return item !== feed && !extraDomains.some((d) => siteOf(d) === item);
  } catch {
    return true;
  }
}
