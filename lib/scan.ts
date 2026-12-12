import "server-only";
import {
  CoinGeckoError,
  getNewPools,
  getTokenInfo,
  getTokenOhlcv,
  getTokenPools,
  getTrendingPools,
  isCoinGeckoError,
  assertMint,
  type IncludedToken,
  type PoolList,
  type PoolSnapshot,
  type TokenInfo,
} from "./coingecko";
import { getPoolTrades, getTopHolders } from "./coingecko";
import { applyFlowFlags, computeRisk } from "./score";
import { ATTRIBUTION, type FeedCard, type FeedPayload, type ScanReport } from "./types";
import { buildVerdict } from "./verdict";

const QUOTE_MINTS = new Set([
  "So11111111111111111111111111111111111111112",
  "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB",
]);

function tokenById(tokens: IncludedToken[], id: string | null): IncludedToken | null {
  if (!id) return null;
  return tokens.find((token) => token.id === id) ?? null;
}

function addressFromId(id: string | null): string | null {
  if (!id) return null;
  const split = id.indexOf("_");
  if (split === -1 || split === id.length - 1) return null;
  return id.slice(split + 1);
}

function resolveToken(tokens: IncludedToken[], id: string | null, poolName: string, side: "base" | "quote"): IncludedToken | null {
  const included = tokenById(tokens, id);
  if (included) return included;
  const address = addressFromId(id);
  if (!address) return null;
  const parts = poolName.split("/").map((part) => part.trim());
  const symbol = (side === "base" ? parts[0] : parts[1]) || address.slice(0, 4);
  return { id: id ?? address, address, name: symbol, symbol, imageUrl: null };
}

function ageHours(iso: string | null): number | null {
  if (!iso) return null;
  const timestamp = Date.parse(iso);
  if (!Number.isFinite(timestamp)) return null;
  return Math.max(0, (Date.now() - timestamp) / 3_600_000);
}

function sideOf(pool: PoolSnapshot, tokens: IncludedToken[], mint: string): "base" | "quote" | null {
  const base = resolveToken(tokens, pool.baseTokenId, pool.name, "base");
  const quote = resolveToken(tokens, pool.quoteTokenId, pool.name, "quote");
  if (base?.address === mint) return "base";
  if (quote?.address === mint) return "quote";
  return null;
}

function pickPrimary(list: PoolList, mint: string): { pool: PoolSnapshot | null; side: "base" | "quote" | null } {
  const ranked = [...list.pools].sort((a, b) => (b.reserveUsd ?? -1) - (a.reserveUsd ?? -1));
  const asBase = ranked.find((pool) => sideOf(pool, list.tokens, mint) === "base");
  if (asBase) return { pool: asBase, side: "base" };
  const asQuote = ranked.find((pool) => sideOf(pool, list.tokens, mint) === "quote");
  if (asQuote) return { pool: asQuote, side: "quote" };
  return { pool: ranked[0] ?? null, side: null };
}

function rethrowIfConfigured(results: PromiseSettledResult<unknown>[]) {
  for (const result of results) {
    if (result.status === "rejected" && isCoinGeckoError(result.reason) && result.reason.code === "missing_key") {
      throw result.reason;
    }
  }
}

export async function assessMint(rawMint: string): Promise<Omit<ScanReport, "verdict" | "attribution">> {
  const mint = assertMint(rawMint);
  const [infoResult, poolsResult, ohlcvResult] = await Promise.allSettled([
    getTokenInfo(mint),
    getTokenPools(mint),
    getTokenOhlcv(mint),
  ]);
  rethrowIfConfigured([infoResult, poolsResult, ohlcvResult]);

  const info: TokenInfo | null = infoResult.status === "fulfilled" ? infoResult.value : null;
  const pools: PoolList = poolsResult.status === "fulfilled" ? poolsResult.value : { pools: [], tokens: [] };
  const ohlcv = ohlcvResult.status === "fulfilled" ? ohlcvResult.value : [];

  if (!info && pools.pools.length === 0) {
    const reason = [infoResult, poolsResult].find((result) => result.status === "rejected");
    if (reason && reason.status === "rejected") {
      if (isCoinGeckoError(reason.reason)) throw reason.reason;
      throw new CoinGeckoError("The scan failed unexpectedly. Try again in a minute.", 500, "upstream");
    }
    throw new CoinGeckoError("CoinGecko has no Solana data for that address.", 404, "not_found");
  }

  const { pool, side } = pickPrimary(pools, mint);
  const included = pools.tokens.find((token) => token.address === mint) ?? null;
  const name = info?.name || included?.name || "Unknown token";
  const symbol = info?.symbol || included?.symbol || mint.slice(0, 4);
  const imageUrl = info?.imageUrl || included?.imageUrl || null;
  const priceUsd = side === "quote" ? pool?.quotePriceUsd ?? null : pool?.basePriceUsd ?? null;
  const fdvUsd = side === "quote" ? null : pool?.fdvUsd ?? null;
  const liquidityUsd = pool?.reserveUsd ?? null;
  const volume24hUsd = pool?.volume24hUsd ?? null;
  const poolAge = ageHours(pool?.poolCreatedAt ?? null);
  const priceChange24hPct = pool?.priceChange24hPct ?? null;

  const risk = computeRisk({
    liquidityUsd,
    volume24hUsd,
    fdvUsd,
    poolAgeHours: poolAge,
    poolCount: poolsResult.status === "fulfilled" ? pools.pools.length : null,
    priceChange24hPct,
    ohlcv,
    security: info
      ? {
          mintAuthority: info.mintAuthority,
          freezeAuthority: info.freezeAuthority,
          honeypot: info.honeypot,
          top10Pct: info.top10Pct,
          nsfw: info.nsfw,
        }
      : null,
  });

  return {
    mint,
    token: {
      name,
      symbol,
      imageUrl,
      description: info?.description ?? null,
      hasSocials: info ? info.hasSocials : null,
    },
    stats: {
      priceUsd,
      liquidityUsd,
      volume24hUsd,
      fdvUsd,
      poolAgeHours: poolAge,
      poolCount: pools.pools.length,
      priceChange24hPct,
      poolName: pool?.name ?? null,
      poolAddress: pool?.address || null,
    },
    ohlcv,
    trades: [],
    holders: null,
    risk,
  };
}

export async function scanToken(rawMint: string): Promise<ScanReport> {
  const assessed = await assessMint(rawMint);
  const [tradesResult, holdersResult] = await Promise.allSettled([
    assessed.stats.poolAddress ? getPoolTrades(assessed.stats.poolAddress) : Promise.resolve([]),
    getTopHolders(assessed.mint),
  ]);
  const trades = tradesResult.status === "fulfilled" ? tradesResult.value : [];
  const holders = holdersResult.status === "fulfilled" ? holdersResult.value : null;
  let buyUsd = 0;
  let sellUsd = 0;
  for (const trade of trades) {
    if (trade.volumeUsd == null) continue;
    if (trade.kind === "buy") buyUsd += trade.volumeUsd;
    else sellUsd += trade.volumeUsd;
  }
  const risk = applyFlowFlags(assessed.risk, {
    top1Pct: holders?.top1Pct ?? null,
    top10Pct: assessed.risk.flags.some(
      (flag) => flag.label === "Supply is highly concentrated" || flag.label === "Concentrated holders",
    )
      ? null
      : holders?.top10Pct ?? null,
    socialsMissing: assessed.token.hasSocials === false,
    buyUsd,
    sellUsd,
  });
  const verdict = await buildVerdict({
    name: assessed.token.name,
    symbol: assessed.token.symbol,
    score: risk.score,
    level: risk.level,
    flags: risk.flags,
  });
  return { ...assessed, trades, holders, risk, verdict, attribution: ATTRIBUTION };
}

function subjectToken(pool: PoolSnapshot, tokens: IncludedToken[]): IncludedToken | null {
  const base = resolveToken(tokens, pool.baseTokenId, pool.name, "base");
  const quote = resolveToken(tokens, pool.quoteTokenId, pool.name, "quote");
  if (base && !QUOTE_MINTS.has(base.address)) return base;
  if (quote && !QUOTE_MINTS.has(quote.address)) return quote;
  return base ?? quote;
}

function toCard(pool: PoolSnapshot, tokens: IncludedToken[]): FeedCard | null {
  const token = subjectToken(pool, tokens);
  if (!token?.address || !assertMintSafe(token.address)) return null;
  const isBase = resolveToken(tokens, pool.baseTokenId, pool.name, "base")?.address === token.address;
  const poolAgeHours = ageHours(pool.poolCreatedAt);
  const risk = computeRisk({
    liquidityUsd: pool.reserveUsd,
    volume24hUsd: pool.volume24hUsd,
    fdvUsd: isBase ? pool.fdvUsd : null,
    poolAgeHours,
    poolCount: null,
    priceChange24hPct: pool.priceChange24hPct,
    ohlcv: [],
    security: null,
  });
  return {
    mint: token.address,
    name: token.name,
    symbol: token.symbol,
    imageUrl: token.imageUrl,
    poolName: pool.name,
    liquidityUsd: pool.reserveUsd,
    volume24hUsd: pool.volume24hUsd,
    priceChange24hPct: pool.priceChange24hPct,
    poolAgeHours,
    score: risk.score,
    level: risk.level,
  };
}

function assertMintSafe(value: string): boolean {
  try {
    assertMint(value);
    return true;
  } catch {
    return false;
  }
}

function uniqueCards(cards: Array<FeedCard | null>, limit = 10): FeedCard[] {
  const seen = new Set<string>();
  const out: FeedCard[] = [];
  for (const card of cards) {
    if (!card || seen.has(card.mint)) continue;
    seen.add(card.mint);
    out.push(card);
    if (out.length === limit) break;
  }
  return out;
}

export function scoreListedPools(list: PoolList, limit = 8): FeedCard[] {
  return uniqueCards(
    list.pools.map((pool) => toCard(pool, list.tokens)),
    limit,
  );
}

export async function getFeed(): Promise<FeedPayload> {
  const [trending, newest] = await Promise.all([getTrendingPools(), getNewPools()]);
  return {
    trending: uniqueCards(trending.pools.map((pool) => toCard(pool, trending.tokens))),
    newPools: uniqueCards(newest.pools.map((pool) => toCard(pool, newest.tokens))),
    attribution: ATTRIBUTION,
  };
}
