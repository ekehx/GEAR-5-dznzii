import { searchTokens, isCoinGeckoError } from "@/lib/coingecko";
import { ATTRIBUTION } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const QUOTES = new Set([
  "So11111111111111111111111111111111111111112",
  "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB",
]);

type Suggestion = {
  name: string;
  symbol: string;
  mint: string;
  imageUrl: string | null;
  liquidityUsd: number | null;
  volume24hUsd: number | null;
};

const cache = new Map<string, { expires: number; results: Suggestion[] }>();

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 2 || query.length > 60) {
    return Response.json({ error: "Enter between 2 and 60 characters." }, { status: 400 });
  }
  const hit = cache.get(query);
  if (hit && hit.expires > Date.now()) {
    return Response.json({ results: hit.results, attribution: ATTRIBUTION });
  }
  try {
    const list = await searchTokens(query);
    const byId = new Map(list.tokens.map((token) => [token.id, token]));
    const best = new Map<string, Suggestion>();
    for (const pool of list.pools) {
      const base = pool.baseTokenId ? byId.get(pool.baseTokenId) : undefined;
      const quote = pool.quoteTokenId ? byId.get(pool.quoteTokenId) : undefined;
      const token = base && !QUOTES.has(base.address) ? base : quote && !QUOTES.has(quote.address) ? quote : null;
      if (!token?.address) continue;
      const liquidityUsd = pool.reserveUsd;
      const prev = best.get(token.address);
      const prevLiq = prev?.liquidityUsd ?? -1;
      const nextLiq = liquidityUsd ?? -1;
      if (prev && nextLiq <= prevLiq) continue;
      best.set(token.address, {
        name: token.name,
        symbol: token.symbol,
        mint: token.address,
        imageUrl: token.imageUrl,
        liquidityUsd,
        volume24hUsd: pool.volume24hUsd,
      });
    }
    const results = [...best.values()]
      .sort((a, b) => (b.liquidityUsd ?? -1) - (a.liquidityUsd ?? -1))
      .slice(0, 8);
    cache.set(query, { expires: Date.now() + 60_000, results });
    return Response.json({ results, attribution: ATTRIBUTION });
  } catch (error) {
    const message = isCoinGeckoError(error) ? error.message : "Search is unavailable right now.";
    const status = isCoinGeckoError(error) ? error.status : 500;
    return Response.json({ error: message }, { status });
  }
}
