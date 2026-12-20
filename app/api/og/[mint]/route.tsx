import { ImageResponse } from "next/og";
import { isCoinGeckoError } from "@/lib/coingecko";
import { formatPct, formatUsd } from "@/lib/format";
import { LEVEL_META } from "@/lib/levels";
import { GearOgCard, ogDimensions, ogSize, type OgTokenInfo } from "@/lib/og-card";
import { scanToken } from "@/lib/scan";

async function imageDataUri(url: string | null): Promise<string | null> {
  if (!url || !/^https:\/\//i.test(url)) return null;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!response.ok) return null;
    const type = response.headers.get("content-type") ?? "image/png";
    if (!type.startsWith("image/")) return null;
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length === 0 || bytes.length > 400_000) return null;
    return `data:${type};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}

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
  let token: OgTokenInfo | undefined;

  try {
    const report = await scanToken(mint);
    name = report.token.name.slice(0, 42);
    symbol = report.token.symbol.slice(0, 16);
    score = String(report.risk.score);
    level = report.risk.level;
    verdict = report.verdict.slice(0, 180);
    color = LEVEL_META[report.risk.level].hex;
    const change = report.stats.priceChange24hPct;
    token = {
      imageUrl: await imageDataUri(report.token.imageUrl),
      price: formatUsd(report.stats.priceUsd),
      change: change == null ? null : formatPct(change),
      changeUp: (change ?? 0) >= 0,
      fdv: formatUsd(report.stats.fdvUsd),
      volume: formatUsd(report.stats.volume24hUsd),
      about: (report.token.description ?? "").replace(/\s+/g, " ").trim().slice(0, 420),
    };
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
    <GearOgCard eyebrow={symbol} title={name} score={score} level={level} body={verdict} color={color} size={size} token={token} />,
    { width, height },
  );
}
