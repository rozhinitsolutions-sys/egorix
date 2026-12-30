import type { Article } from "./types";

/** The subjects a reader can follow. An article belongs to one by the words of its tags and title. */
const word = (list: string) => new RegExp(`(?<![\\p{L}\\d])(?:${list})`, "iu");

const TOPICS = {
  ai: word("ии(?!\\p{L})|искусственн\\p{L}* интеллект|нейросет|чат-?бот|chatgpt|openai|anthropic|gemini|deepseek|жасанды интеллект|нейрожел|ai(?!\\p{L})|artificial intelligence|chatbot"),
  robots: word("робот|дрон|беспилотн|автопилот|robot|drone|self-driving"),
  space: word("космос|космическ|косми[чк]|ракет\\p{L}* (?:falcon|starship|союз)|spacex|nasa(?!\\p{L})|наса(?!\\p{L})|спутник|орбит|астроном|марс(?!\\p{L}{3})|ғарыш|space(?!\\p{L})|orbit|satellite|starship"),
  chips: word("чип(?:ы|ов|ами|ах|а)?(?!\\p{L})|полупроводник|процессор|nvidia|tsmc|intel(?!\\p{L})|квантов|chips?(?!\\p{L})|semiconductor|quantum"),
  gadgets: word("смартфон|телефон|гаджет|ноутбук|iphone|samsung|xiaomi|apple(?!\\p{L})|android|наушник|smartphone|laptop"),
  security: word("кибер|хакер|утечк\\p{L}* данн|взлом|приватност|персональн\\p{L}* данн|мошенни|алаяқ|cyber|hacker|privacy|data breach|scam"),
  energy: word("энергетик|электроэнерг|аэс(?!\\p{L})|атомн|солнечн\\p{L}* (?:пан|электр|станц)|аккумулятор|батаре[йяи]|электромобил|электрокар|водород|энергия|nuclear|solar|battery|electric vehicle"),
  science: word("наук|учены|учёны|исследовател|медицин|вакцин|ген(?:ом|етик|н)|биолог|археолог|физик|ғылым|ғалым|science|scientist|vaccine|gene(?!ral)"),
  money: word("банк|нацбанк|тенге|теңге|инфляц|курс\\p{L}* (?:валют|доллар)|ипотек|кредит|налог|пенси|зейнет|салық|биткоин|криптовалют|финтех|bank(?!\\p{L})|inflation|bitcoin|crypto|tax"),
} as const;

export type TopicId = keyof typeof TOPICS;
export const TOPIC_IDS = Object.keys(TOPICS) as TopicId[];
export const isTopic = (id: string): id is TopicId => Object.hasOwn(TOPICS, id);

export function topicsOf(a: Pick<Article, "tags" | "title">): TopicId[] {
  const text = [a.title, ...a.tags].join(" | ");
  return TOPIC_IDS.filter((id) => TOPICS[id].test(text));
}

/** Whether an article belongs to the field of the site. Money alone does not make it one. */
export const isTech = (a: Pick<Article, "tags" | "title" | "category">) => a.category === "tech" || topicsOf(a).some((id) => id !== "money");

/** Articles closest to this one: shared tags first, then shared topics. The rest keep their order. */
export function relatedTo(article: Article, candidates: Article[], limit: number): Article[] {
  const topics = topicsOf(article);
  const score = (a: Article) => a.tags.filter((t) => article.tags.includes(t)).length * 3 + topicsOf(a).filter((t) => topics.includes(t)).length * 2 + (a.category === article.category ? 1 : 0);
  return candidates
    .filter((a) => a.id !== article.id)
    .map((a) => ({ a, s: score(a) }))
    .filter(({ s }) => s > 0)
    .sort((x, y) => y.s - x.s)
    .slice(0, limit)
    .map(({ a }) => a);
}

/** Whole minutes at a calm 180 words a minute. */
export function readingMinutes(a: Pick<Article, "lead" | "body">): number {
  return Math.max(1, Math.round([a.lead, ...a.body].join(" ").split(/\s+/).length / 180));
}
