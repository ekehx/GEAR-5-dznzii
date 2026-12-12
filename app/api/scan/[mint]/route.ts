import { NextResponse } from "next/server";
import { isCoinGeckoError } from "@/lib/coingecko";
import { scanToken } from "@/lib/scan";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ mint: string }> }) {
  const { mint } = await context.params;
  try {
    const report = await scanToken(mint);
    return NextResponse.json(report);
  } catch (error) {
    if (isCoinGeckoError(error)) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error(error instanceof Error ? error.message : "scan failed");
    return NextResponse.json(
      { error: "The scan failed unexpectedly. Try again in a minute." },
      { status: 500 },
    );
  }
}
