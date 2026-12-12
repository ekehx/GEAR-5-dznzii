import { searchTokens, isCoinGeckoError } from "@/lib/coingecko";
import { ATTRIBUTION } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const QUOTES = new Set([
  "So11111111111111111111111111111111111111112",
  "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB",
]);

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  try {
    const list = await searchTokens(query);
    const seen = new Set<string>();
    const results: { mint: string; name: string; symbol: string; imageUrl: string | null }[] = [];
    for (const token of list.tokens) {
      if (!token.address || QUOTES.has(token.address) || seen.has(token.address)) continue;
      seen.add(token.address);
      results.push({
        mint: token.address,
        name: token.name,
        symbol: token.symbol,
        imageUrl: token.imageUrl,
      });
      if (results.length >= 5) break;
    }
    return Response.json({ results, attribution: ATTRIBUTION });
  } catch (error) {
    const message = isCoinGeckoError(error) ? error.message : "Search is unavailable right now.";
    const status = isCoinGeckoError(error) ? error.status : 500;
    return Response.json({ error: message }, { status });
  }
}
