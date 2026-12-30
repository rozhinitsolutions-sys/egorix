const BLANK = /\[([^\]]+)\]/g;

/** What the reader has to fill in: the texts in square brackets, each once. */
export const promptBlanks = (prompt: string): string[] => [...new Set([...prompt.matchAll(BLANK)].map((m) => m[1]))];

/** Puts the answers in; blanks left empty stay as they were. */
export const fillPrompt = (prompt: string, answers: Record<string, string>): string =>
  prompt.replace(BLANK, (whole, name: string) => answers[name]?.trim() || whole);
