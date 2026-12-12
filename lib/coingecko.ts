import "server-only";

const BASE = "https://pro-api.coingecko.com/api/v3";
const TTL_MS = 60_000;
const MINT_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export class CoinGeckoError extends Error {
  readonly status: number;
  readonly code: "missing_key" | "invalid_mint" | "not_found" | "upstream" | "bad_response";

  constructor(message: string, status: number, code: CoinGeckoError["code"]) {
    super(message);
    this.name = "CoinGeckoError";
    this.status = status;
    this.code = code;
  }
}

export function isCoinGeckoError(error: unknown): error is CoinGeckoError {
  return error instanceof CoinGeckoError;
}

export function assertMint(mint: string): string {
  let value = mint;
  try {
    value = decodeURIComponent(mint);
  } catch {
    value = mint;
  }
  value = value.trim();
  if (!MINT_RE.test(value)) {
    throw new CoinGeckoError(
      "That doesn't look like a Solana token address. Paste a base58 mint, 32 to 44 characters.",
      400,
      "invalid_mint",
    );
  }
  return value;
}

type CacheEntry = { expires: number; value: unknown };
const cache = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<unknown>>();

function apiKey(): string {
  const key = process.env.COINGECKO_API_KEY?.trim();
  if (!key) {
    throw new CoinGeckoError(
      "COINGECKO_API_KEY is not set. Add it to .env.local and restart the dev server.",
      503,
      "missing_key",
    );
  }
  return key;
}

async function cgGet<T>(path: string, ttl = TTL_MS): Promise<T> {
  const key = apiKey();
  const url = `${BASE}${path}`;
  const hit = cache.get(url);
  if (hit && hit.expires > Date.now()) return hit.value as T;

  const pending = inflight.get(url);
  if (pending) return pending as Promise<T>;

  const request = (async () => {
    let response: Response;
    try {
      response = await fetch(url, {
        headers: {
          accept: "application/json",
          "x-cg-pro-api-key": key,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(12_000),
      });
    } catch {
      throw new CoinGeckoError(
        "Could not reach CoinGecko. Check the connection and try again.",
        502,
        "upstream",
      );
    }

    if (response.status === 404) {
      throw new CoinGeckoError("CoinGecko has no Solana data for that address.", 404, "not_found");
    }
    if (response.status === 401 || response.status === 403) {
      throw new CoinGeckoError(
        "CoinGecko rejected the API key. Check COINGECKO_API_KEY and that the plan includes onchain access.",
        502,
        "upstream",
      );
    }
    if (!response.ok) {
      throw new CoinGeckoError(
        `CoinGecko returned an error (${response.status}). Try again in a minute.`,
        502,
        "upstream",
      );
    }

    try {
      const json = (await response.json()) as T;
      cache.set(url, { expires: Date.now() + ttl, value: json });
      return json;
    } catch {
      throw new CoinGeckoError("CoinGecko returned a response that could not be read.", 502, "bad_response");
    }
  })();

  inflight.set(url, request);
  try {
    return await request;
  } finally {
    inflight.delete(url);
  }
}

function num(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export type TokenInfo = {
  name: string;
  symbol: string;
  imageUrl: string | null;
  description: string | null;
  decimals: number | null;
  mintAuthority: string | null;
  freezeAuthority: string | null;
  honeypot: boolean | "unknown" | null;
  holders: number | null;
  top10Pct: number | null;
  nsfw: boolean;
  websites: string[];
  twitter: string | null;
  telegram: string | null;
  discord: string | null;
  categories: string[];
  hasSocials: boolean;
};

type TokenInfoResponse = {
  data?: {
    attributes?: {
      name?: string;
      symbol?: string;
      image_url?: string | null;
      description?: string | null;
      decimals?: number;
      mint_authority?: string | null;
      freeze_authority?: string | null;
      is_honeypot?: boolean | string | null;
      is_nsfw?: boolean;
      holders?: {
        count?: number;
        distribution_percentage?: { top_10?: string };
      };
      websites?: string[];
      twitter_handle?: string | null;
      telegram_handle?: string | null;
      discord_url?: string | null;
      categories?: string[];
    };
  };
};

function honeypotOf(value: boolean | string | null | undefined): boolean | "unknown" | null {
  if (value === true || value === false) return value;
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  if (normalized === "true" || normalized === "yes") return true;
  if (normalized === "false" || normalized === "no") return false;
  if (normalized === "unknown") return "unknown";
  return null;
}

export async function getTokenInfo(address: string): Promise<TokenInfo> {
  const mint = assertMint(address);
  const json = await cgGet<TokenInfoResponse>(
    `/onchain/networks/solana/tokens/${encodeURIComponent(mint)}/info`,
  );
  const attributes = json.data?.attributes;
  if (!attributes?.name && !attributes?.symbol) {
    throw new CoinGeckoError("CoinGecko has no Solana data for that address.", 404, "not_found");
  }
  const websites = (attributes.websites ?? []).filter((site) => typeof site === "string" && site.trim());
  const twitter = attributes.twitter_handle?.trim() || null;
  const telegram = attributes.telegram_handle?.trim() || null;
  const discord = attributes.discord_url?.trim() || null;
  return {
    name: attributes.name ?? "Unknown token",
    symbol: attributes.symbol ?? "—",
    imageUrl: attributes.image_url ?? null,
    description: attributes.description ?? null,
    decimals: attributes.decimals ?? null,
    mintAuthority: attributes.mint_authority ?? null,
    freezeAuthority: attributes.freeze_authority ?? null,
    honeypot: honeypotOf(attributes.is_honeypot),
    holders: attributes.holders?.count ?? null,
    top10Pct: num(attributes.holders?.distribution_percentage?.top_10),
    nsfw: attributes.is_nsfw === true,
    websites,
    twitter,
    telegram,
    discord,
    categories: (attributes.categories ?? []).filter((item) => typeof item === "string" && item.trim()),
    hasSocials: Boolean(websites.length || twitter || telegram || discord),
  };
}

export type PoolSnapshot = {
  address: string;
  name: string;
  poolCreatedAt: string | null;
  reserveUsd: number | null;
  fdvUsd: number | null;
  basePriceUsd: number | null;
  quotePriceUsd: number | null;
  priceChange24hPct: number | null;
  volume24hUsd: number | null;
  baseTokenId: string | null;
  quoteTokenId: string | null;
};

export type IncludedToken = {
  id: string;
  address: string;
  name: string;
  symbol: string;
  imageUrl: string | null;
};

export type PoolList = {
  pools: PoolSnapshot[];
  tokens: IncludedToken[];
};

type PoolResource = {
  attributes?: {
    address?: string;
    name?: string;
    pool_created_at?: string | null;
    reserve_in_usd?: string | number | null;
    fdv_usd?: string | number | null;
    base_token_price_usd?: string | number | null;
    quote_token_price_usd?: string | number | null;
    price_change_percentage?: { h24?: string | number | null };
    volume_usd?: { h24?: string | number | null };
  };
  relationships?: {
    base_token?: { data?: { id?: string } };
    quote_token?: { data?: { id?: string } };
  };
};

type IncludedResource = {
  id?: string;
  type?: string;
  attributes?: {
    address?: string;
    name?: string;
    symbol?: string;
    image_url?: string | null;
  };
};

type PoolListResponse = {
  data?: PoolResource[];
  included?: IncludedResource[];
};

function parsePoolList(json: PoolListResponse): PoolList {
  if (!Array.isArray(json.data)) {
    throw new CoinGeckoError("CoinGecko returned an unexpected pool list.", 502, "bad_response");
  }

  const pools = json.data.map((pool) => {
    const attributes = pool.attributes ?? {};
    return {
      address: attributes.address ?? "",
      name: attributes.name ?? "Unknown pool",
      poolCreatedAt: attributes.pool_created_at ?? null,
      reserveUsd: num(attributes.reserve_in_usd),
      fdvUsd: num(attributes.fdv_usd),
      basePriceUsd: num(attributes.base_token_price_usd),
      quotePriceUsd: num(attributes.quote_token_price_usd),
      priceChange24hPct: num(attributes.price_change_percentage?.h24),
      volume24hUsd: num(attributes.volume_usd?.h24),
      baseTokenId: pool.relationships?.base_token?.data?.id ?? null,
      quoteTokenId: pool.relationships?.quote_token?.data?.id ?? null,
    };
  });

  const tokens = (json.included ?? [])
    .filter((item) => item.type === "token" && item.id && item.attributes?.address)
    .map((item) => ({
      id: item.id as string,
      address: item.attributes?.address as string,
      name: item.attributes?.name ?? "Unknown token",
      symbol: item.attributes?.symbol ?? "—",
      imageUrl: item.attributes?.image_url ?? null,
    }));

  return { pools, tokens };
}

const POOL_INCLUDE = "include=base_token,quote_token,dex&page=1";

export async function getTokenPools(address: string): Promise<PoolList> {
  const mint = assertMint(address);
  const json = await cgGet<PoolListResponse>(
    `/onchain/networks/solana/tokens/${encodeURIComponent(mint)}/pools?${POOL_INCLUDE}&sort=h24_volume_usd_liquidity_desc`,
  );
  return parsePoolList(json);
}

export async function getTrendingPools(): Promise<PoolList> {
  const json = await cgGet<PoolListResponse>(
    `/onchain/networks/solana/trending_pools?duration=24h&${POOL_INCLUDE}`,
  );
  return parsePoolList(json);
}

export async function getNewPools(): Promise<PoolList> {
  const json = await cgGet<PoolListResponse>(`/onchain/networks/solana/new_pools?${POOL_INCLUDE}`);
  return parsePoolList(json);
}

export async function searchTokens(query: string): Promise<PoolList> {
  const q = query.trim();
  if (!q || q.length > 80) {
    throw new CoinGeckoError("Enter a token name or symbol to search.", 400, "bad_response");
  }
  const json = await cgGet<PoolListResponse>(
    `/onchain/search/pools?query=${encodeURIComponent(q)}&network=solana&${POOL_INCLUDE}`,
  );
  return parsePoolList(json);
}

export type Candle = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

type OhlcvResponse = {
  data?: { attributes?: { ohlcv_list?: unknown[] } };
};

export type OhlcvFrame = "1h" | "4h" | "1d";

const OHLCV_QUERY: Record<OhlcvFrame, string> = {
  "1h": "hour?aggregate=1&limit=48&currency=usd",
  "4h": "hour?aggregate=4&limit=42&currency=usd",
  "1d": "day?aggregate=1&limit=30&currency=usd",
};

export async function getTokenOhlcv(address: string, frame: OhlcvFrame = "1h"): Promise<Candle[]> {
  const mint = assertMint(address);
  const json = await cgGet<OhlcvResponse>(
    `/onchain/networks/solana/tokens/${encodeURIComponent(mint)}/ohlcv/${OHLCV_QUERY[frame]}`,
  );
  const rows = json.data?.attributes?.ohlcv_list ?? [];
  const candles: Candle[] = [];
  for (const row of rows) {
    if (!Array.isArray(row) || row.length < 6) continue;
    const [time, open, high, low, close, volume] = row.map((value) => num(value));
    if (
      time == null ||
      open == null ||
      high == null ||
      low == null ||
      close == null ||
      volume == null
    ) {
      continue;
    }
    candles.push({ time, open, high, low, close, volume });
  }
  candles.sort((a, b) => a.time - b.time);
  return candles;
}

export type RecentTrade = {
  kind: "buy" | "sell";
  volumeUsd: number | null;
  timestamp: string | null;
};

type TradeResponse = {
  data?: { attributes?: { kind?: string; volume_in_usd?: string | number | null; block_timestamp?: string | null } }[];
};

export async function getPoolTrades(poolAddress: string, limit = 8): Promise<RecentTrade[]> {
  const pool = assertMint(poolAddress);
  const json = await cgGet<TradeResponse>(`/onchain/networks/solana/pools/${encodeURIComponent(pool)}/trades`);
  const rows = Array.isArray(json.data) ? json.data : [];
  const trades: RecentTrade[] = [];
  for (const row of rows) {
    if (trades.length >= limit) break;
    const kind = row.attributes?.kind === "buy" ? "buy" : row.attributes?.kind === "sell" ? "sell" : null;
    if (!kind) continue;
    trades.push({
      kind,
      volumeUsd: num(row.attributes?.volume_in_usd),
      timestamp: row.attributes?.block_timestamp ?? null,
    });
  }
  return trades;
}

export type HolderSnapshot = {
  top1Pct: number | null;
  top10Pct: number | null;
  count: number;
};

type HoldersResponse = {
  data?: { attributes?: { holders?: { percentage?: string | number | null }[] } };
};

export async function getTopHolders(address: string): Promise<HolderSnapshot> {
  const mint = assertMint(address);
  const json = await cgGet<HoldersResponse>(
    `/onchain/networks/solana/tokens/${encodeURIComponent(mint)}/top_holders?holders=10`,
  );
  const holders = json.data?.attributes?.holders ?? [];
  const shares = holders.map((holder) => num(holder.percentage)).filter((value): value is number => value != null);
  const top10 = shares.reduce((sum, value) => sum + value, 0);
  return {
    top1Pct: shares[0] ?? null,
    top10Pct: shares.length ? top10 : null,
    count: holders.length,
  };
}

export type SpotPrice = {
  priceUsd: number | null;
  change24hPct: number | null;
  marketCapUsd: number | null;
  volume24hUsd: number | null;
};

type SpotResponse = {
  data?: {
    attributes?: {
      token_prices?: Record<string, string | number | null>;
      market_cap_usd?: Record<string, string | number | null>;
      h24_volume_usd?: Record<string, string | number | null>;
      h24_price_change_percentage?: Record<string, string | number | null>;
    };
  };
};

export async function getSimpleTokenPrice(address: string): Promise<SpotPrice> {
  const mint = assertMint(address);
  const json = await cgGet<SpotResponse>(
    `/onchain/simple/networks/solana/token_price/${encodeURIComponent(mint)}?include_market_cap=true&include_24hr_vol=true&include_24hr_price_change=true`,
    8_000,
  );
  const attributes = json.data?.attributes;
  return {
    priceUsd: num(attributes?.token_prices?.[mint]),
    change24hPct: num(attributes?.h24_price_change_percentage?.[mint]),
    marketCapUsd: num(attributes?.market_cap_usd?.[mint]),
    volume24hUsd: num(attributes?.h24_volume_usd?.[mint]),
  };
}
