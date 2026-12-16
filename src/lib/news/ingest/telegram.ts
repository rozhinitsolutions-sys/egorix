import { newsConfig } from "../config";
import type { Article } from "../types";

const READ_MORE: Record<string, string> = { ru: "Читать полностью →", kk: "Толығырақ →", en: "Read more →" };

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Posts a new article to a Telegram channel (bot must be the channel's admin). */
export async function postToTelegram(article: Article, url: string): Promise<void> {
  const { botToken, chatId } = newsConfig.telegram;
  if (!botToken || !chatId) return;
  const more = READ_MORE[article.locale] ?? READ_MORE.ru;
  const text = `<b>${escapeHtml(article.title)}</b>\n\n${escapeHtml(article.lead)}\n\n<a href="${escapeHtml(url)}">${more}</a>`;
  const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", link_preview_options: { is_disabled: false } }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Telegram HTTP ${res.status}`);
}
