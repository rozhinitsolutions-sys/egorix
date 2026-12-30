export type Figure = { value: string; unit: string };

const NUMBER = "[−-]?\\d+(?:[\\s\\u00a0]\\d{3})*(?:[.,]\\d+)?";
const MONTHS = "января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря|қаңтар|ақпан|наурыз|сәуір|мамыр|маусым|шілде|тамыз|қыркүйек|қазан|қараша|желтоқсан";
const SCALE = "(?:трлн|триллион|млрд|миллиард|млн|миллион|тыс|тысяч|мың|trillion|billion|million)[\\p{L}.]*";
const MONEY = "(?:\\s(?:тенге|теңге|доллар\\p{L}*|евро|рубл\\p{L}*))?";

// What says most comes first: amounts, then shares and measures, then dates.
const PATTERNS = [
  new RegExp(`(?<![\\p{L}\\d-])([$€₸]?${NUMBER})\\s?(${SCALE}${MONEY})`, "iu"),
  new RegExp(`(?<![\\p{L}\\d-])(${NUMBER})\\s?(%|процент\\p{L}*|тенге|теңге|доллар\\p{L}*|евро|рубл\\p{L}*|градус\\p{L}*|°C?|км(?:/ч)?|га|гб|мвт|гвт|кг)(?!\\p{L})`, "iu"),
  new RegExp(`(?<![\\p{L}\\d-])(\\d{1,2})\\s(${MONTHS})(?!\\p{L})`, "iu"),
];

/** The number a headline is about, to set large in place of a missing photo. */
export function figureOf(title: string): Figure | null {
  for (const re of PATTERNS) {
    const m = re.exec(title);
    if (m) return { value: m[1].trim(), unit: m[2] };
  }
  return null;
}
