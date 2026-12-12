import "server-only";
import { assertMint, CoinGeckoError } from "./coingecko";
import { getWalletHoldings } from "./helius";

const SOL_MINT = "So11111111111111111111111111111111111111112";
const SOLSCAN = "https://pro-api.solscan.io/v2.0";

export type Holding = {
  mint: string;
  symbol: string;
  amount: number | null;
  usdValue?: number | null;
  name?: string;
  priceUsd?: number | null;
  imageUrl?: string | null;
};

export type HoldingsProvider = "helius" | "solscan";

export type HoldingsBook = {
  address: string;
  holdings: Holding[];
  truncated: boolean;
  provider: HoldingsProvider;
};

export class HoldingsError extends Error {
  readonly status: number;
  readonly code: "missing_key" | "invalid" | "upstream";

  constructor(message: string, status: number, code: HoldingsError["code"]) {
    super(message);
    this.name = "HoldingsError";
    this.status = status;
    this.code = code;
  }
}

export function isHoldingsError(error: unknown): error is HoldingsError {
  return error instanceof HoldingsError;
}

export type TokenHolder = {
  owner: string;
  rank: number | null;
  amount: number | null;
  percentage: number | null;
  usdValue: number | null;
};

export type TokenHolders = {
  mint: string;
  total: number | null;
  top: TokenHolder[];
};

function num(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function assertWallet(address: string): string {
  try {
    return assertMint(address);
  } catch (error) {
    if (error instanceof CoinGeckoError && error.code === "invalid_mint") {
      throw new HoldingsError(
        "That doesn't look like a Solana wallet address. Paste a base58 address, 32 to 44 characters.",
        400,
        "invalid",
      );
    }
    throw error;
  }
}

export function holdingsProvider(): HoldingsProvider {
  const raw = process.env.HOLDINGS_PROVIDER?.trim().toLowerCase();
  return raw === "solscan" ? "solscan" : "helius";
}

function hasKey(provider: HoldingsProvider): boolean {
  const name = provider === "solscan" ? "SOLSCAN_API_KEY" : "HELIUS_API_KEY";
  return Boolean(process.env[name]?.trim());
}

function missingKey(provider: HoldingsProvider): HoldingsError {
  const name = provider === "solscan" ? "SOLSCAN_API_KEY" : "HELIUS_API_KEY";
  return new HoldingsError(`${name} is not set. Add it to .env.local to analyze wallets.`, 503, "missing_key");
}

async function fromHelius(address: string, limit: number): Promise<HoldingsBook> {
  const wallet = await getWalletHoldings(address, limit);
  return {
    address: wallet.address,
    truncated: wallet.truncated,
    provider: "helius",
    holdings: wallet.holdings.map((holding) => ({
      mint: holding.mint,
      symbol: holding.symbol,
      amount: holding.amount,
      usdValue: holding.valueUsd,
      name: holding.name,
      priceUsd: holding.priceUsd,
      imageUrl: holding.imageUrl,
    })),
  };
}

async function solscanGet(path: string): Promise<unknown> {
  const key = process.env.SOLSCAN_API_KEY?.trim();
  if (!key) throw missingKey("solscan");
  let response: Response;
  try {
    response = await fetch(`${SOLSCAN}${path}`, {
      headers: { accept: "application/json", token: key },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new HoldingsError("Could not reach Solscan. Check the connection and try again.", 502, "upstream");
  }
  if (response.status === 401 || response.status === 403) {
    throw new HoldingsError("Solscan rejected the API key. Check SOLSCAN_API_KEY.", 502, "upstream");
  }
  if (response.status === 400 || response.status === 404) {
    throw new HoldingsError("Solscan could not read that address.", 400, "invalid");
  }
  if (!response.ok) {
    throw new HoldingsError("Solscan could not return that data. Try again in a minute.", 502, "upstream");
  }
  try {
    return await response.json();
  } catch {
    throw new HoldingsError("Solscan returned a response that could not be read.", 502, "upstream");
  }
}

async function fromSolscan(address: string, limit: number): Promise<HoldingsBook> {
  const payload = (await solscanGet(
    `/account/portfolio?address=${encodeURIComponent(address)}&exclude_low_score_tokens=false`,
  )) as {
    success?: boolean;
    data?: {
      native_balance?: {
        balance?: number;
        token_price?: number;
        token_name?: string;
        token_symbol?: string;
        token_icon?: string;
        value?: number;
      };
      tokens?: {
        token_address?: string;
        balance?: number;
        token_price?: number;
        token_name?: string;
        token_symbol?: string;
        token_icon?: string;
        value?: number;
      }[];
    };
  };
  if (payload.success === false || !payload.data) {
    throw new HoldingsError("Solscan could not return holdings for that wallet.", 502, "upstream");
  }
  const holdings: Holding[] = [];
  const native = payload.data.native_balance;
  const solAmount = num(native?.balance);
  if (solAmount && solAmount > 0) {
    holdings.push({
      mint: SOL_MINT,
      symbol: native?.token_symbol || "SOL",
      amount: solAmount,
      usdValue: num(native?.value),
      name: native?.token_name || "Solana",
      priceUsd: num(native?.token_price),
      imageUrl: native?.token_icon ?? null,
    });
  }
  for (const token of payload.data.tokens ?? []) {
    const mint = token.token_address?.trim();
    if (!mint || mint === SOL_MINT) continue;
    holdings.push({
      mint,
      symbol: token.token_symbol || mint.slice(0, 4),
      amount: num(token.balance),
      usdValue: num(token.value),
      name: token.token_name || token.token_symbol || mint.slice(0, 4),
      priceUsd: num(token.token_price),
      imageUrl: token.token_icon ?? null,
    });
  }
  holdings.sort((a, b) => (b.usdValue ?? -1) - (a.usdValue ?? -1));
  const cap = Math.max(1, Math.min(limit, 15));
  return {
    address,
    holdings: holdings.slice(0, cap),
    truncated: holdings.length > cap,
    provider: "solscan",
  };
}

function invalid(error: unknown): boolean {
  return error instanceof HoldingsError && error.code === "invalid";
}

async function run(provider: HoldingsProvider, address: string, limit: number): Promise<HoldingsBook> {
  if (!hasKey(provider)) throw missingKey(provider);
  return provider === "solscan" ? fromSolscan(address, limit) : fromHelius(address, limit);
}

export async function loadHoldings(rawAddress: string, limit = 15): Promise<HoldingsBook> {
  const address = assertWallet(rawAddress);
  const primary = holdingsProvider();
  const secondary: HoldingsProvider = primary === "helius" ? "solscan" : "helius";
  try {
    return await run(primary, address, limit);
  } catch (error) {
    if (invalid(error) || !hasKey(secondary)) throw error;
    try {
      return await run(secondary, address, limit);
    } catch (fallback) {
      if (invalid(fallback)) throw fallback;
      if (error instanceof HoldingsError && error.code === "missing_key") throw fallback;
      throw error;
    }
  }
}

export async function getHoldings(address: string, limit = 15): Promise<Holding[]> {
  const book = await loadHoldings(address, limit);
  return book.holdings;
}

export async function getTokenHolders(rawMint: string): Promise<TokenHolders> {
  if (!hasKey("solscan")) {
    throw new HoldingsError("SOLSCAN_API_KEY is not set. Add it to .env.local to read holder concentration.", 503, "missing_key");
  }
  let mint: string;
  try {
    mint = assertMint(rawMint);
  } catch (error) {
    if (error instanceof CoinGeckoError && error.code === "invalid_mint") {
      throw new HoldingsError("That doesn't look like a Solana token address.", 400, "invalid");
    }
    throw error;
  }
  const payload = (await solscanGet(
    `/token/holders?address=${encodeURIComponent(mint)}&page=1&page_size=10`,
  )) as {
    success?: boolean;
    data?: {
      total?: number;
      items?: {
        owner?: string;
        rank?: number;
        decimals?: number;
        amount?: number;
        percentage?: number;
        value?: number;
      }[];
    };
  };
  if (payload.success === false || !payload.data) {
    throw new HoldingsError("Solscan could not return holders for that token.", 502, "upstream");
  }
  const top = (payload.data.items ?? []).slice(0, 10).map((item) => {
    const decimals = num(item.decimals);
    const raw = num(item.amount);
    const amount = raw == null ? null : decimals != null ? raw / 10 ** decimals : raw;
    return {
      owner: item.owner ?? "",
      rank: num(item.rank),
      amount,
      percentage: num(item.percentage),
      usdValue: num(item.value),
    };
  });
  return { mint, total: num(payload.data.total), top };
}
