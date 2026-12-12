import { ImageResponse } from "next/og";
import { isCoinGeckoError } from "@/lib/coingecko";
import { LEVEL_META } from "@/lib/levels";
import { GearOgCard, ogDimensions, ogSize } from "@/lib/og-card";
import { scanToken } from "@/lib/scan";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ mint: string }> }) {
  const { mint } = await context.params;
  const size = ogSize(request);
  let name = "GEAR-5";
  let symbol = "Scan";
  let score: string | null = "—";
  let level: string | null = "STANDBY";
  let verdict = "Solana token & wallet security intelligence. Not financial advice.";
  let color = "#FF4DDE";

  try {
    const report = await scanToken(mint);
    name = report.token.name.slice(0, 42);
    symbol = report.token.symbol.slice(0, 16);
    score = String(report.risk.score);
    level = report.risk.level;
    verdict = report.verdict.slice(0, 180);
    color = LEVEL_META[report.risk.level].hex;
  } catch (error) {
    if (isCoinGeckoError(error) && error.code === "invalid_mint") {
      verdict = "That address is not a Solana mint.";
      level = "INVALID";
    } else if (isCoinGeckoError(error) && error.code === "not_found") {
      verdict = "No CoinGecko data for this mint.";
      level = "EMPTY";
    } else {
      verdict = "Scan unavailable right now.";
      level = "OFFLINE";
    }
  }

  const { width, height } = ogDimensions(size);
  return new ImageResponse(
    <GearOgCard eyebrow={symbol} title={name} score={score} level={level} body={verdict} color={color} size={size} />,
    { width, height },
  );
}
