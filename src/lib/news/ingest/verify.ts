import { newsConfig } from "../config";
import type { HoldReason, RawItem, Verification, VerificationLevel } from "../types";
import type { Story } from "./cluster";
import type { FactCheck } from "./factcheck";
import { fraudSigns } from "./fraud";

/**
 * Claims that hurt people when they turn out false: deaths, crime, panic about
 * health or money. One outlet is not enough to publish them.
 */
const HIGH_RISK =
  /погиб|умер(?!енн)|скончал|смерт|убит|убий|взрыв|теракт|заложник|стрельб|задержа(?:н|л)|арестова|обвиня|подозрева|уголовн|мошенн|взятк|коррупц|изнасил|эвакуац|эпидеми|вспышк|отравлен|дефолт|девальвац|банкрот|отставк|мобилизац/iu;

const LOW_TRUST = 1;

export function isHighRisk(text: string): boolean {
  return HIGH_RISK.test(text);
}

function shingles(text: string, size = 4): Set<string> {
  const words = text.toLowerCase().replace(/ё/g, "е").match(/[\p{L}\p{N}]+/gu) ?? [];
  const out = new Set<string>();
  for (let i = 0; i + size <= words.length; i++) out.add(words.slice(i, i + size).join(" "));
  return out;
}

/** True when one text is largely a copy of the other (the same press release or agency wire). */
export function isReprint(a: string, b: string): boolean {
  const [x, y] = [shingles(a), shingles(b)].sort((p, q) => p.size - q.size);
  if (x.size === 0) return false;
  let shared = 0;
  for (const s of x) if (y.has(s)) shared++;
  return shared / x.size >= 0.5;
}

/** How many outlets speak for themselves: reprints of one text count once. */
export function independentVoices(texts: string[]): number {
  const voices: string[] = [];
  for (const t of texts) if (!voices.some((v) => isReprint(v, t))) voices.push(t);
  return voices.length;
}

/** Outlets of one owner count once, however different their texts are. */
export function ownersCount(items: Pick<RawItem, "owner">[]): number {
  return new Set(items.map((i) => i.owner)).size;
}

/**
 * A risky or weakly sourced report that only one outlet carries is not written
 * yet: it stays in the pool so another outlet can confirm it. After
 * NEWS_WAIT_HOURS it goes to the editor instead.
 */
export function shouldWait(story: Story, now: number): boolean {
  if (ownersCount(story.items) > 1 || story.items.some((i) => i.official)) return false;
  const [item] = story.items;
  const doubtful = newsConfig.verify.requireTwoSources || item.weight <= LOW_TRUST || isHighRisk(`${item.title} ${item.summary}`);
  return doubtful && now - Date.parse(item.publishedAt) < newsConfig.verify.waitHours * 3_600_000;
}

const LABELS: Record<HoldReason, string> = {
  fraud: "признаки мошенничества или скрытой рекламы",
  foreign_link: "ссылка ведёт на чужой сайт",
  facts: "в тексте есть сведения, которых нет в источниках",
  mixed_events: "источники пишут о разных событиях",
  single_source: "серьёзное сообщение только из одного источника",
  low_trust: "единственный источник с низким доверием",
  check_failed: "проверку фактов выполнить не удалось",
  sensitive: "чувствительная тема",
  manual: "автопубликация выключена",
};

/**
 * The decision whether a story may go out by itself. Everything doubtful is held
 * for the editor; nothing is held silently, each hold comes with a reason.
 */
export function decide(input: {
  items: RawItem[];
  texts: string[];
  /** null in digest mode, "failed" when the checker gave no answer. */
  check: FactCheck | "failed" | null;
  sensitive: boolean;
}): Verification {
  const { items, texts, check, sensitive } = input;
  const ai = check && check !== "failed" ? check : null;
  const holds = new Set<HoldReason>();
  const notes: string[] = [];

  // Both counts are upper limits: the rules see copied text, the checker sees
  // outlets that quote one another in their own words.
  let independent = Math.min(independentVoices(texts), ownersCount(items));
  if (ai) independent = Math.max(1, Math.min(independent, ai.independent_sources));
  const official = items.some((i) => i.official);
  const level: VerificationLevel = independent >= 2 ? "confirmed" : official ? "official" : "single";

  const signs = fraudSigns([...items.map((i) => `${i.title}\n${i.summary}`), ...texts].join("\n"));
  const doubts = [...signs.hard, ...(ai ? [] : signs.soft)];
  if (doubts.length) {
    holds.add("fraud");
    notes.push(...doubts);
  }
  if (ai && ai.fraud_risk !== "none") {
    holds.add("fraud");
    if (ai.fraud_reason) notes.push(ai.fraud_reason);
  }
  if (items.some((i) => i.foreignLink)) holds.add("foreign_link");

  if (check === "failed") holds.add("check_failed");
  if (ai) {
    if (!ai.same_event) holds.add("mixed_events");
    if (ai.problems.length) {
      holds.add("facts");
      notes.push(...ai.problems.map((p) => `«${p.fragment}» — ${p.explanation}`));
    }
  }

  if (level === "single") {
    const risky = ai?.high_risk || isHighRisk(items.map((i) => `${i.title} ${i.summary}`).join(" "));
    if (risky || newsConfig.verify.requireTwoSources) holds.add("single_source");
    if (items.every((i) => i.weight <= LOW_TRUST)) holds.add("low_trust");
  }
  if (sensitive) holds.add("sensitive");
  if (!newsConfig.ingest.autoPublish) holds.add("manual");

  return {
    level,
    independentSources: independent,
    checkedBy: ai ? "ai" : "rules",
    holds: [...holds],
    notes: [...new Set(notes)].slice(0, 10),
    conflicts: ai?.conflicts ?? [],
  };
}

export function holdLabel(reason: HoldReason): string {
  return LABELS[reason];
}

/** Held only because nobody else had confirmed the story yet. */
export function awaitsConfirmation(v: Verification | null | undefined): boolean {
  return !!v && v.holds.length > 0 && v.holds.every((h) => h === "single_source" || h === "low_trust");
}
