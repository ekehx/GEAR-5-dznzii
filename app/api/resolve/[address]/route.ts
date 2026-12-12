import { assertMint, getTokenInfo, getTokenPools, isCoinGeckoError } from "@/lib/coingecko";
import { presentError } from "@/lib/messages";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ address: string }> }) {
  const { address } = await context.params;
  try {
    const mint = assertMint(address);
    const [info, pools] = await Promise.allSettled([getTokenInfo(mint), getTokenPools(mint)]);
    for (const result of [info, pools]) {
      if (result.status !== "rejected" || !isCoinGeckoError(result.reason)) continue;
      if (result.reason.code === "missing_key" || result.reason.code === "invalid_mint") throw result.reason;
    }
    const foundInfo = info.status === "fulfilled";
    const foundPools = pools.status === "fulfilled" && pools.value.pools.length > 0;
    if (foundInfo || foundPools) {
      return Response.json({ kind: "token", address: mint });
    }
    const upstream = [info, pools].find(
      (result) => result.status === "rejected" && !(isCoinGeckoError(result.reason) && result.reason.code === "not_found"),
    );
    if (upstream && upstream.status === "rejected") throw upstream.reason;
    return Response.json({ kind: "wallet", address: mint });
  } catch (error) {
    const problem = presentError(error);
    const status = isCoinGeckoError(error) ? error.status : 500;
    return Response.json({ error: problem.message, title: problem.title }, { status });
  }
}
