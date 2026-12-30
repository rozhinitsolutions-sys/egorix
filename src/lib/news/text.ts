const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  laquo: "«",
  raquo: "»",
  mdash: "—",
  ndash: "–",
  hellip: "…",
  bdquo: "„",
  ldquo: "“",
  rdquo: "”",
  lsquo: "‘",
  rsquo: "’",
};

export function decodeEntities(input: string): string {
  return input.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? Number.parseInt(code.slice(2), 16) : Number.parseInt(code.slice(1), 10);
      // Out-of-range codes make fromCodePoint throw, which would lose the whole feed.
      return n <= 0x10ffff ? String.fromCodePoint(n) : match;
    }
    return ENTITIES[code.toLowerCase()] ?? match;
  });
}

const LOOKALIKES: Record<string, string> = { a: "а", c: "с", e: "е", i: "і", k: "к", m: "м", o: "о", p: "р", x: "х", y: "у", A: "А", B: "В", C: "С", E: "Е", H: "Н", I: "І", K: "К", M: "М", O: "О", P: "Р", T: "Т", X: "Х" };

/** Models sometimes put a Latin letter into a Russian word ("mогла"). Names such as "iPhone" stay. */
export function oneScript(text: string): string {
  return text.replace(/\p{L}+/gu, (word) => {
    const latin = word.match(/[a-z]/gi)?.length ?? 0;
    const cyrillic = word.match(/\p{Script=Cyrillic}/gu)?.length ?? 0;
    if (latin === 0 || latin >= cyrillic) return word;
    const fixed = word.replace(/[a-z]/gi, (c) => LOOKALIKES[c] ?? c);
    return /[a-z]/i.test(fixed) ? word : fixed;
  });
}

/** HTML to plain text: drops scripts and tags, keeps paragraph breaks. */
export function stripHtml(html: string): string {
  const text = html
    .replace(/<(script|style|noscript|iframe)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|blockquote)>/gi, "\n\n")
    .replace(/<[^>]+>/g, " ");
  return decodeEntities(text)
    .replace(/[ \t\f\v\u00a0]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function collapseWhitespace(input: string): string {
  return input.replace(/\s+/g, " ").trim();
}

/** Cuts text to at most `max` characters, at a sentence or word boundary. */
export function truncate(input: string, max: number): string {
  const text = collapseWhitespace(input);
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const sentenceEnd = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  if (sentenceEnd > max * 0.5) return cut.slice(0, sentenceEnd + 1);
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > 0 ? space : max).replace(/[,;:—–-]$/, "")}…`;
}

const TRANSLIT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y",
  к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f",
  х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
  // Kazakh letters
  ә: "a", ғ: "g", қ: "q", ң: "n", ө: "o", ұ: "u", ү: "u", һ: "h", і: "i",
};

export function slugify(input: string, maxLength = 80): string {
  const latin = input
    .toLowerCase()
    .split("")
    .map((ch) => TRANSLIT[ch] ?? ch)
    .join("")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "");
  let slug = latin.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  if (slug.length > maxLength) {
    slug = slug.slice(0, maxLength);
    const lastHyphen = slug.lastIndexOf("-");
    if (lastHyphen > maxLength / 2) slug = slug.slice(0, lastHyphen);
  }
  return slug || "news";
}

export function shortId(): string {
  return Math.random().toString(36).slice(2, 8);
}

const STOPWORDS = new Set(
  (
    "и в во не что он на я с со как а то все она так его но да ты к у же вы за бы по только ее мне было вот от меня еще нет о из ему " +
    "теперь когда даже ну вдруг ли если уже или ни быть был него до вас нибудь опять уж вам ведь там потом себя ничего ей может они " +
    "тут где есть надо ней для мы тебя их чем была сам чтоб без будто чего раз тоже себе под будет ж тогда кто этот того потому этого " +
    "какой совсем ним здесь этом один почти мой тем чтобы нее сейчас были куда зачем всех никогда можно при наконец два об другой хоть " +
    "после над больше тот через эти нас про всего них какая много разве три эту моя впрочем хорошо свою этой перед иногда лучше чуть " +
    "том нельзя такой им более всегда конечно всю между это также года году лет заявил заявила стало стал новости новость сообщил " +
    "the a an of to in on for and or is are was were be by with at from as that this it its after over new says said"
  ).split(" "),
);

/**
 * Title "fingerprint": lowercase words without stopwords, cut to a crude stem
 * so that different Russian word endings still match.
 */
export function titleTokens(title: string): string[] {
  const words = title
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/[\s-]+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
  const stems = words.map((w) => (/^\d+$/.test(w) ? w : w.slice(0, 6)));
  return Array.from(new Set(stems));
}

export function similarity(a: string[], b: string[]): { shared: number; jaccard: number } {
  if (a.length === 0 || b.length === 0) return { shared: 0, jaccard: 0 };
  const setB = new Set(b);
  const shared = a.filter((t) => setB.has(t)).length;
  const union = new Set([...a, ...b]).size;
  return { shared, jaccard: shared / union };
}

/** True when two titles most likely describe the same news story. */
export function isSameStory(a: string[], b: string[]): boolean {
  const { shared, jaccard } = similarity(a, b);
  return (shared >= 3 && jaccard >= 0.3) || (shared >= 2 && jaccard >= 0.6);
}

export function canonicalUrl(url: string): string {
  try {
    const u = new URL(url.trim());
    u.hash = "";
    for (const key of [...u.searchParams.keys()]) {
      if (/^(utm_.*|yclid|gclid|fbclid|from|ref)$/i.test(key)) u.searchParams.delete(key);
    }
    return u.toString().replace(/\/$/, "");
  } catch {
    return url.trim();
  }
}
