import { ImageResponse } from "next/og";
import { LEVEL_META } from "@/lib/levels";
import { presentError } from "@/lib/messages";
import { GearOgCard, ogDimensions, ogSize } from "@/lib/og-card";
import { loadWallet } from "@/lib/wallet";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ address: string }> }) {
  const { address } = await context.params;
  const size = ogSize(request);
  let score: string | null = null;
  let level: string | null = null;
  let summary = "Wallet autopsy. Not financial advice.";
  let color = "#FF4DDE";
  let short = address.slice(0, 4);

  try {
    const report = await loadWallet(address);
    short = `${report.address.slice(0, 4)}…${report.address.slice(-4)}`;
    if (report.empty || report.health == null || report.level === "NEUTRAL") {
      level = "NEUTRAL";
      summary = "No token holdings found";
      color = "#8B93A7";
    } else {
      score = String(report.health);
      level = report.level;
      summary = report.summary.slice(0, 180);
      color = LEVEL_META[report.level].hex;
    }
  } catch (error) {
    summary = presentError(error).message;
    score = null;
    level = null;
    color = "#8B93A7";
  }

  const { width, height } = ogDimensions(size);
  return new ImageResponse(
    <GearOgCard eyebrow={`Wallet ${short}`} title="Wallet health" score={score} level={level} body={summary} color={color} size={size} />,
    { width, height },
  );
}
