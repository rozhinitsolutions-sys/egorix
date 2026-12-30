import { newsConfig } from "../config";
import type { Article } from "../types";

const READ_MORE: Record<string, string> = { ru: "Читать полностью →", kk: "Толығырақ →", en: "Read more →" };

export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** What to look at when Telegram refuses a post. */
export type TelegramProblem = "token" | "chat" | "rights" | "failed";

export class TelegramError extends Error {
  readonly problem: TelegramProblem;
  constructor(status: number, description = "") {
    super(`Telegram HTTP ${status}${description ? `: ${description}` : ""}`);
    this.problem =
      status === 401 || status === 404 ? "token"
      : status === 403 || /administrator|rights/i.test(description) ? "rights"
      : /chat not found/i.test(description) ? "chat"
      : "failed";
  }
}

/** Posts to the Telegram channel (the bot must be its admin). Returns false when no channel is set up. */
export async function sendToChannel(html: string, preview: object = {}): Promise<boolean> {
  const { botToken, chatId } = newsConfig.telegram;
  if (!botToken || !chatId) return false;
  const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text: html, parse_mode: "HTML", link_preview_options: { is_disabled: false, ...preview } }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new TelegramError(res.status, ((await res.json().catch(() => null)) as { description?: string } | null)?.description);
  return true;
}

/** Posts a new article to the channel. */
export async function postToTelegram(article: Article, url: string): Promise<void> {
  const more = READ_MORE[article.locale] ?? READ_MORE.ru;
  await sendToChannel(`<b>${escapeHtml(article.title)}</b>\n\n${escapeHtml(article.lead)}\n\n<a href="${escapeHtml(url)}">${more}</a>`);
}
