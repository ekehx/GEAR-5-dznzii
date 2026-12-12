import "server-only";
import { assertMint, getNewPools, getTokenInfo, getTrendingPools, isCoinGeckoError, searchTokens } from "./coingecko";
import { isHeliusError } from "./helius";
import { getTokenHolders, isHoldingsError, loadHoldings } from "./holdings";
import type { ToolDef } from "./llm";
import { assessMint, scoreListedPools } from "./scan";
import type { FeedCard, MiniMint } from "./types";

const LABELS: Record<string, string> = {
  search_token: "Searching token",
  get_token_info: "Reading token info",
  get_token_pools: "Pulling pools",
  get_ohlcv: "Reading price history",
  get_trending_pools: "Checking trending pools",
  get_new_pools: "Checking new pools",
  risk_score: "Scoring risk",
  get_wallet_holdings: "Reading wallet",
  token_holders: "Reading holders",
};

export function toolLabel(name: string): string {
  return LABELS[name] ?? "Looking something up";
}

export const TOOL_DEFS: ToolDef[] = [
  {
    name: "search_token",
    description: "Search Solana tokens by name or symbol. Returns a short list of matching mints.",
    parameters: {
      type: "object",
      properties: { query: { type: "string", description: "Token name or symbol." } },
      required: ["query"],
      additionalProperties: false,
    },
  },
  {
    name: "get_token_info",
    description: "Token metadata for a Solana mint: name, symbol, holders, mint and freeze authority, honeypot flag.",
    parameters: {
      type: "object",
      properties: { mint: { type: "string", description: "Solana token mint address." } },
      required: ["mint"],
      additionalProperties: false,
    },
  },
  {
    name: "get_token_pools",
    description: "Top Solana pools for a mint: liquidity, 24h volume, FDV, pool age, and 24h price change.",
    parameters: {
      type: "object",
      properties: { mint: { type: "string", description: "Solana token mint address." } },
      required: ["mint"],
      additionalProperties: false,
    },
  },
  {
    name: "get_ohlcv",
    description: "Recent hourly price candles for a Solana mint, plus the high, low, and last close.",
    parameters: {
      type: "object",
      properties: { mint: { type: "string", description: "Solana token mint address." } },
      required: ["mint"],
      additionalProperties: false,
    },
  },
  {
    name: "get_trending_pools",
    description: "Trending Solana pools right now, each with a GEAR-5 risk score.",
    parameters: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "get_new_pools",
    description: "Newly created Solana pools, each with a GEAR-5 risk score.",
    parameters: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "risk_score",
    description: "GEAR-5 risk score for a Solana mint. Higher means riskier. Level is LOW, MEDIUM, HIGH, or EXTREME.",
    parameters: {
      type: "object",
      properties: { mint: { type: "string", description: "Solana token mint address." } },
      required: ["mint"],
      additionalProperties: false,
    },
  },
  {
    name: "get_wallet_holdings",
    description: "Top fungible holdings of a Solana wallet by USD value. Max 15. Each row has mint, symbol, amount, and usdValue.",
    parameters: {
      type: "object",
      properties: { address: { type: "string", description: "Solana wallet address." } },
      required: ["address"],
      additionalProperties: false,
    },
  },
  {
    name: "token_holders",
    description:
      "Top holders of a Solana token and how concentrated they are. Use this when SOLSCAN_API_KEY is configured. Returns total holders and the top 10 by size.",
    parameters: {
      type: "object",
      properties: { mint: { type: "string", description: "Solana token mint address." } },
      required: ["mint"],
      additionalProperties: false,
    },
  },
];

export function activeToolDefs(): ToolDef[] {
  if (!process.env.SOLSCAN_API_KEY?.trim()) {
    return TOOL_DEFS.filter((tool) => tool.name !== "token_holders");
  }
  return TOOL_DEFS;
}

function str(args: Record<string, unknown>, key: string): string {
  const value = args[key];
  return typeof value === "string" ? value.trim() : "";
}

function card(row: FeedCard) {
  return {
    mint: row.mint,
    name: row.name,
    symbol: row.symbol,
    imageUrl: row.imageUrl,
    liquidityUsd: row.liquidityUsd,
    volume24hUsd: row.volume24hUsd,
    priceChange24hPct: row.priceChange24hPct,
    score: row.score,
    level: row.level,
  };
}

function failure(error: unknown): { error: string } {
  if (isCoinGeckoError(error) || isHeliusError(error) || isHoldingsError(error)) return { error: error.message };
  return { error: "That lookup failed. Try again in a minute." };
}

export async function executeTool(name: string, args: Record<string, unknown>): Promise<unknown> {
  try {
    switch (name) {
      case "search_token": {
        const query = str(args, "query");
        if (!query) return { error: "A search query is required." };
        const list = await searchTokens(query);
        return { query, results: scoreListedPools(list, 6).map(card) };
      }
      case "get_token_info": {
        const mint = assertMint(str(args, "mint"));
        const info = await getTokenInfo(mint);
        return {
          mint,
          name: info.name,
          symbol: info.symbol,
          imageUrl: info.imageUrl,
          holders: info.holders,
          top10Pct: info.top10Pct,
          mintAuthority: info.mintAuthority,
          freezeAuthority: info.freezeAuthority,
          honeypot: info.honeypot,
        };
      }
      case "get_token_pools": {
        const assessed = await assessMint(str(args, "mint"));
        return {
          mint: assessed.mint,
          symbol: assessed.token.symbol,
          poolCount: assessed.stats.poolCount,
          poolName: assessed.stats.poolName,
          liquidityUsd: assessed.stats.liquidityUsd,
          volume24hUsd: assessed.stats.volume24hUsd,
          fdvUsd: assessed.stats.fdvUsd,
          poolAgeHours: assessed.stats.poolAgeHours,
          priceChange24hPct: assessed.stats.priceChange24hPct,
          priceUsd: assessed.stats.priceUsd,
        };
      }
      case "get_ohlcv": {
        const assessed = await assessMint(str(args, "mint"));
        const candles = assessed.ohlcv;
        const closes = candles.map((candle) => candle.close);
        return {
          mint: assessed.mint,
          symbol: assessed.token.symbol,
          points: candles.length,
          high: candles.length ? Math.max(...candles.map((candle) => candle.high)) : null,
          low: candles.length ? Math.min(...candles.map((candle) => candle.low)) : null,
          lastClose: closes.at(-1) ?? null,
          recent: candles.slice(-8).map((candle) => ({ t: candle.time, c: candle.close })),
        };
      }
      case "get_trending_pools": {
        const list = await getTrendingPools();
        return { pools: scoreListedPools(list, 8).map(card) };
      }
      case "get_new_pools": {
        const list = await getNewPools();
        return { pools: scoreListedPools(list, 8).map(card) };
      }
      case "risk_score": {
        const assessed = await assessMint(str(args, "mint"));
        return {
          mint: assessed.mint,
          name: assessed.token.name,
          symbol: assessed.token.symbol,
          imageUrl: assessed.token.imageUrl,
          score: assessed.risk.score,
          level: assessed.risk.level,
          priceUsd: assessed.stats.priceUsd,
          liquidityUsd: assessed.stats.liquidityUsd,
          volume24hUsd: assessed.stats.volume24hUsd,
          fdvUsd: assessed.stats.fdvUsd,
          poolAgeHours: assessed.stats.poolAgeHours,
          poolCount: assessed.stats.poolCount,
          flags: assessed.risk.flags.slice(0, 6).map((flag) => ({
            label: flag.label,
            severity: flag.severity,
          })),
        };
      }
      case "get_wallet_holdings": {
        const wallet = await loadHoldings(str(args, "address"), 15);
        return {
          address: wallet.address,
          provider: wallet.provider,
          truncated: wallet.truncated,
          holdings: wallet.holdings.map((holding) => ({
            mint: holding.mint,
            name: holding.name ?? holding.symbol,
            symbol: holding.symbol,
            imageUrl: holding.imageUrl ?? null,
            amount: holding.amount,
            usdValue: holding.usdValue ?? null,
            priceUsd: holding.priceUsd ?? null,
          })),
        };
      }
      case "token_holders": {
        const holders = await getTokenHolders(str(args, "mint"));
        const topShare = holders.top.reduce((sum, row) => sum + (row.percentage ?? 0), 0);
        return {
          mint: holders.mint,
          total: holders.total,
          top10Pct: Math.round(topShare * 10) / 10,
          holders: holders.top,
        };
      }
      default:
        return { error: "That tool is not available." };
    }
  } catch (error) {
    return failure(error);
  }
}

export function summarizeTool(name: string, payload: unknown): string {
  const record = payload && typeof payload === "object" ? (payload as Record<string, unknown>) : {};
  if (typeof record.error === "string") return record.error.slice(0, 180);
  if (name === "search_token") {
    const count = Array.isArray(record.results) ? record.results.length : 0;
    return count ? `Found ${count} match${count === 1 ? "" : "es"}.` : "No matching tokens.";
  }
  if (name === "get_trending_pools" || name === "get_new_pools") {
    const count = Array.isArray(record.pools) ? record.pools.length : 0;
    return count ? `Returned ${count} pools.` : "No pools returned.";
  }
  if (name === "get_wallet_holdings") {
    const count = Array.isArray(record.holdings) ? record.holdings.length : 0;
    return count ? `Read ${count} holdings.` : "No fungible holdings returned.";
  }
  if (name === "token_holders") {
    const total = typeof record.total === "number" ? record.total : null;
    const share = typeof record.top10Pct === "number" ? record.top10Pct : null;
    if (total != null && share != null) return `${total.toLocaleString("en-US")} holders. Top 10 hold ${share}%.`;
    return "Loaded holder concentration.";
  }
  if (name === "risk_score" && typeof record.level === "string" && typeof record.score === "number") {
    const symbol = typeof record.symbol === "string" ? record.symbol : "Token";
    return `${symbol} scores ${record.score} ${record.level}.`;
  }
  if (typeof record.symbol === "string") return `Loaded ${record.symbol}.`;
  return "Done.";
}

const LEVELS = new Set(["LOW", "MEDIUM", "HIGH", "EXTREME"]);

export function collectMints(payload: unknown, into: Map<string, MiniMint>, depth = 0) {
  if (!payload || typeof payload !== "object" || depth > 5) return;
  if (Array.isArray(payload)) {
    for (const item of payload) collectMints(item, into, depth + 1);
    return;
  }
  const row = payload as Record<string, unknown>;
  if (typeof row.mint === "string" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(row.mint)) {
    const previous = into.get(row.mint);
    const level = typeof row.level === "string" && LEVELS.has(row.level) ? row.level : previous?.level ?? null;
    into.set(row.mint, {
      mint: row.mint,
      name: typeof row.name === "string" ? row.name : previous?.name ?? row.mint.slice(0, 4),
      symbol: typeof row.symbol === "string" ? row.symbol : previous?.symbol ?? "—",
      score: typeof row.score === "number" ? row.score : previous?.score ?? null,
      level: level as MiniMint["level"],
      imageUrl: typeof row.imageUrl === "string" ? row.imageUrl : previous?.imageUrl ?? null,
    });
  }
  for (const value of Object.values(row)) collectMints(value, into, depth + 1);
}
