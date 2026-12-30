import { newsConfig } from "@/lib/news/config";
import { wordmarkParts } from "@/lib/news/wordmark";

export default function Wordmark() {
  return wordmarkParts(newsConfig.siteName).map((p) => (
    <span key={p.text} className={p.accent ? "text-red-800" : undefined}>
      {p.text}
    </span>
  ));
}
