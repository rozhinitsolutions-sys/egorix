import { newsConfig } from "../config";

export type Coin = { id: string; symbol: string; usd: number; change24h: number | null };

const SYMBOLS: Record<string, string> = { bitcoin: "BTC", ethereum: "ETH", "the-open-network": "TON", tether: "USDT", solana: "SOL" };

/** Prices from CoinGecko's free public API. */
export async function getCrypto(): Promise<Coin[]> {
  const ids = newsConfig.widgets.crypto;
  if (ids.length === 0) return [];
  try {
    const res = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?ids=${ids.join(",")}&vs_currencies=usd&include_24hr_change=true`,
      { next: { revalidate: 900 }, signal: AbortSignal.timeout(8000) },
    );
    if (!res.ok) return [];
    const data = (await res.json()) as Record<string, { usd?: number; usd_24h_change?: number }>;
    return ids.flatMap((id) => {
      const d = data[id];
      return d?.usd ? [{ id, symbol: SYMBOLS[id] ?? id.toUpperCase(), usd: d.usd, change24h: d.usd_24h_change ?? null }] : [];
    });
  } catch {
    return [];
  }
}
