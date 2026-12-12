import { NextResponse } from "next/server";
import { isCoinGeckoError } from "@/lib/coingecko";
import { MISSING_KEY } from "@/lib/messages";
import { getFeed } from "@/lib/scan";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!process.env.COINGECKO_API_KEY?.trim()) {
    return NextResponse.json({ error: MISSING_KEY.message }, { status: 503 });
  }
  try {
    const feed = await getFeed();
    return NextResponse.json(feed);
  } catch (error) {
    if (isCoinGeckoError(error)) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error(error instanceof Error ? error.message : "feed failed");
    return NextResponse.json(
      { error: "The feed failed unexpectedly. Try again in a minute." },
      { status: 500 },
    );
  }
}
