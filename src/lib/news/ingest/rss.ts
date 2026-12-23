import { XMLParser } from "fast-xml-parser";
import { fetchText } from "../http";
import { canonicalUrl, collapseWhitespace, decodeEntities, stripHtml } from "../text";
import { isForeignLink } from "./fraud";
import type { FeedSource, RawItem } from "../types";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  // Keep every value a string: a headline like "2026" must not become a number.
  parseTagValue: false,
  parseAttributeValue: false,
  trimValues: true,
  processEntities: true,
  htmlEntities: true,
  isArray: (name) => ["item", "entry", "link", "enclosure", "media:content", "media:thumbnail", "category"].includes(name),
});

type Node = Record<string, unknown> | string | undefined;

function text(node: unknown): string {
  if (node === undefined || node === null) return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return text(node[0]);
  if (typeof node === "object") {
    const obj = node as Record<string, unknown>;
    if ("#text" in obj) return text(obj["#text"]);
    if ("@_href" in obj) return text(obj["@_href"]);
  }
  return "";
}

function attr(node: unknown, name: string): string {
  if (!node || typeof node !== "object") return "";
  return text((node as Record<string, unknown>)[`@_${name}`]);
}

function firstImage(item: Record<string, unknown>, html: string): string | null {
  const candidates: unknown[] = [
    ...((item["enclosure"] as unknown[]) ?? []).filter((e) => attr(e, "type").startsWith("image") || /\.(jpe?g|png|webp)/i.test(attr(e, "url"))),
    ...((item["media:content"] as unknown[]) ?? []),
    ...((item["media:thumbnail"] as unknown[]) ?? []),
  ];
  for (const c of candidates) {
    const url = attr(c, "url");
    if (url.startsWith("http")) return url;
  }
  const inHtml = html.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1];
  return inHtml?.startsWith("http") ? inHtml : null;
}

function toIso(value: string): string {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

/** Parses an RSS 2.0, RSS 1.0 (RDF) or Atom document into raw items. */
export function parseFeed(xml: string, source: FeedSource): RawItem[] {
  const doc = parser.parse(xml) as Record<string, Record<string, unknown>>;
  const channel = (doc.rss?.channel ?? doc["rdf:RDF"]) as Record<string, unknown> | undefined;
  const rssItems = (channel?.item ?? doc["rdf:RDF"]?.item ?? []) as Record<string, unknown>[];
  const atomEntries = (doc.feed?.entry ?? []) as Record<string, unknown>[];
  const base = {
    sourceId: source.id,
    sourceName: source.name,
    defaultCategory: source.defaultCategory,
    weight: source.weight ?? 1,
    outlet: source.outlet ?? source.id,
    owner: source.owner ?? source.outlet ?? source.id,
    official: source.official ?? false,
    foreignLink: false,
  };

  const items: RawItem[] = [];

  for (const it of rssItems) {
    const contentHtml = text(it["yandex:full-text"]) || text(it["content:encoded"]);
    const descriptionHtml = text(it.description);
    const link = text(it.link) || (attr(it.guid, "isPermaLink") !== "false" ? text(it.guid) : "");
    items.push({
      ...base,
      url: canonicalUrl(link),
      title: collapseWhitespace(decodeEntities(stripHtml(text(it.title)))),
      summary: stripHtml(descriptionHtml),
      content: stripHtml(contentHtml),
      imageUrl: firstImage(it, contentHtml || descriptionHtml),
      publishedAt: toIso(text(it.pubDate) || text(it["dc:date"])),
    });
  }

  for (const e of atomEntries) {
    const links = (e.link as Node[]) ?? [];
    const alternate = links.find((l) => attr(l, "rel") === "" || attr(l, "rel") === "alternate") ?? links[0];
    const contentHtml = text(e.content);
    items.push({
      ...base,
      url: canonicalUrl(attr(alternate, "href") || text(alternate)),
      title: collapseWhitespace(stripHtml(text(e.title))),
      summary: stripHtml(text(e.summary)),
      content: stripHtml(contentHtml),
      imageUrl: firstImage(e, contentHtml),
      publishedAt: toIso(text(e.published) || text(e.updated)),
    });
  }

  return items
    .filter((i) => i.url.startsWith("http") && i.title.length > 0)
    .map((i) => ({ ...i, foreignLink: isForeignLink(i.url, source.url, source.domains) }));
}

export async function fetchFeed(source: FeedSource): Promise<RawItem[]> {
  let failure: unknown;
  for (const url of [source.url, ...(source.alternates ?? [])]) {
    try {
      const items = parseFeed(await fetchText(url, 15_000), source);
      if (items.length > 0) return items;
      failure ??= new Error("no items in the feed");
    } catch (err) {
      failure ??= err;
    }
  }
  throw failure;
}
