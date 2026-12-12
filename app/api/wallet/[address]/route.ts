import { isCoinGeckoError } from "@/lib/coingecko";
import { isHeliusError } from "@/lib/helius";
import { isHoldingsError } from "@/lib/holdings";
import { isLlmError } from "@/lib/llm";
import { presentError } from "@/lib/messages";
import { loadWallet } from "@/lib/wallet";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

function statusOf(error: unknown): number {
  if (isCoinGeckoError(error) || isHeliusError(error) || isHoldingsError(error) || isLlmError(error)) return error.status;
  return 500;
}

export async function GET(_request: Request, context: { params: Promise<{ address: string }> }) {
  const { address } = await context.params;
  try {
    const report = await loadWallet(address);
    return Response.json(report);
  } catch (error) {
    const problem = presentError(error);
    return Response.json({ error: problem.message, title: problem.title }, { status: statusOf(error) });
  }
}
