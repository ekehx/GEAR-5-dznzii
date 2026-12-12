import { assertMint, getTokenOhlcv, isCoinGeckoError, type OhlcvFrame } from "@/lib/coingecko";
import { ATTRIBUTION } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const FRAMES = new Set<OhlcvFrame>(["1h", "4h", "1d"]);

export async function GET(request: Request, context: { params: Promise<{ mint: string }> }) {
  const { mint: raw } = await context.params;
  const frame = new URL(request.url).searchParams.get("tf");
  if (!frame || !FRAMES.has(frame as OhlcvFrame)) {
    return Response.json({ error: "Use tf=1h, 4h, or 1d." }, { status: 400 });
  }
  try {
    const mint = assertMint(raw);
    const candles = await getTokenOhlcv(mint, frame as OhlcvFrame);
    return Response.json({ candles, attribution: ATTRIBUTION });
  } catch (error) {
    const message = isCoinGeckoError(error) ? error.message : "Price history is unavailable right now.";
    const status = isCoinGeckoError(error) ? error.status : 500;
    return Response.json({ error: message }, { status });
  }
}
