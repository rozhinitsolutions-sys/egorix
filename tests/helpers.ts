import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";

export type Handler = (req: IncomingMessage, res: ServerResponse, body: string) => void;

export async function startServer(handler: Handler): Promise<{ url: string; server: Server }> {
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => handler(req, res, body));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  return { url: `http://127.0.0.1:${port}`, server };
}

/** Minimal windows-1251 encoder for test fixtures (Cyrillic + ASCII). */
export function encodeCp1251(text: string): Buffer {
  const bytes: number[] = [];
  for (const ch of text) {
    const code = ch.codePointAt(0)!;
    if (code < 0x80) bytes.push(code);
    else if (code >= 0x410 && code <= 0x44f) bytes.push(code - 0x410 + 0xc0);
    else if (ch === "Ё") bytes.push(0xa8);
    else if (ch === "ё") bytes.push(0xb8);
    else if (ch === "«") bytes.push(0xab);
    else if (ch === "»") bytes.push(0xbb);
    else if (ch === "—") bytes.push(0x97);
    else bytes.push(0x3f);
  }
  return Buffer.from(bytes);
}

export function hoursAgo(h: number): string {
  return new Date(Date.now() - h * 3_600_000).toUTCString();
}

export function rss(items: { title: string; link: string; description: string; pubDate: string; content?: string }[], encoding = "UTF-8"): string {
  return `<?xml version="1.0" encoding="${encoding}"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
<channel><title>Test</title>
${items
  .map(
    (i) => `<item><title>${i.title}</title><link>${i.link}</link><description><![CDATA[${i.description}]]></description><pubDate>${i.pubDate}</pubDate>${
      i.content ? `<content:encoded><![CDATA[${i.content}]]></content:encoded>` : ""
    }</item>`,
  )
  .join("\n")}
</channel></rss>`;
}

export function atom(entries: { title: string; link: string; summary: string; updated: string }[]): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom"><title>Atom test</title>
${entries
  .map((e) => `<entry><title>${e.title}</title><link rel="alternate" href="${e.link}"/><summary>${e.summary}</summary><updated>${e.updated}</updated></entry>`)
  .join("\n")}
</feed>`;
}

const CHECK_OK = { problems: [], same_event: true, independent_sources: 1, conflicts: [], high_risk: false, fraud_risk: "none", fraud_reason: "" };
/** The editor-in-chief's answer: every candidate runs. */
export function deskAnswer(prompt: string, over: Record<number, object> = {}) {
  const ids = [...prompt.matchAll(/<candidate id=\\?"(\d+)/g)].map((m) => Number(m[1]));
  return { stories: ids.map((id) => ({ id, score: 70, category: "society", same_event_as: null, reason: "важно", ...over[id] })) };
}
export const checkAnswer = (over: object = {}) => ({ ...CHECK_OK, ...over });
/** Which of the three editors a request is meant for. */
export function roleOf(body: { system?: unknown }): "desk" | "pairs" | "check" | "write" {
  const system = String(body.system);
  return system.includes("editor-in-chief") ? "desk" : system.includes("compare pairs") ? "pairs" : system.includes("fact checker of") ? "check" : "write";
}
/** Answers for every supposed duplicate. */
export function pairsAnswer(prompt: string, same = true) {
  return { pairs: [...prompt.matchAll(/<pair id=\\?"(\d+)/g)].map((m) => ({ id: Number(m[1]), same })) };
}
