import "server-only";
import { assertMint, CoinGeckoError } from "./coingecko";

const SOL_MINT = "So11111111111111111111111111111111111111112";

export class HeliusError extends Error {
  readonly status: number;
  readonly code: "missing_key" | "invalid" | "upstream";

  constructor(message: string, status: number, code: HeliusError["code"]) {
    super(message);
    this.name = "HeliusError";
    this.status = status;
    this.code = code;
  }
}

export function isHeliusError(error: unknown): error is HeliusError {
  return error instanceof HeliusError;
}

export type WalletHolding = {
  mint: string;
  symbol: string;
  name: string;
  amount: number | null;
  valueUsd: number | null;
  priceUsd: number | null;
  imageUrl: string | null;
};

export type WalletHoldings = {
  address: string;
  holdings: WalletHolding[];
  truncated: boolean;
};

type Asset = {
  id?: string;
  interface?: string;
  content?: {
    metadata?: { name?: string; symbol?: string };
    links?: { image?: string };
  };
  token_info?: {
    balance?: number;
    decimals?: number;
    symbol?: string;
    price_info?: { price_per_token?: number; total_price?: number };
  };
};

function num(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function assertWallet(address: string): string {
  try {
    return assertMint(address);
  } catch (error) {
    if (error instanceof CoinGeckoError && error.code === "invalid_mint") {
      throw new HeliusError(
        "That doesn't look like a Solana wallet address. Paste a base58 address, 32 to 44 characters.",
        400,
        "invalid",
      );
    }
    throw error;
  }
}

function isFungible(asset: Asset): boolean {
  if (asset.interface === "FungibleToken" || asset.interface === "FungibleAsset") return true;
  const decimals = asset.token_info?.decimals;
  return typeof decimals === "number" && decimals > 0 && Boolean(asset.token_info?.price_info);
}

function fromAsset(asset: Asset): WalletHolding | null {
  const mint = asset.id?.trim();
  if (!mint) return null;
  const decimals = asset.token_info?.decimals;
  const raw = num(asset.token_info?.balance);
  const amount = raw == null ? null : typeof decimals === "number" ? raw / 10 ** decimals : raw;
  const symbol = asset.token_info?.symbol || asset.content?.metadata?.symbol || mint.slice(0, 4);
  const name = asset.content?.metadata?.name || symbol;
  return {
    mint,
    symbol,
    name,
    amount,
    valueUsd: num(asset.token_info?.price_info?.total_price),
    priceUsd: num(asset.token_info?.price_info?.price_per_token),
    imageUrl: asset.content?.links?.image ?? null,
  };
}

export async function getWalletHoldings(rawAddress: string, limit = 15): Promise<WalletHoldings> {
  const address = assertWallet(rawAddress);
  const key = process.env.HELIUS_API_KEY?.trim();
  if (!key) {
    throw new HeliusError("HELIUS_API_KEY is not set. Add it to .env.local to analyze wallets.", 503, "missing_key");
  }

  let response: Response;
  try {
    response = await fetch(`https://mainnet.helius-rpc.com/?api-key=${encodeURIComponent(key)}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: "gear-5",
        method: "getAssetsByOwner",
        params: {
          ownerAddress: address,
          page: 1,
          limit: 1000,
          displayOptions: { showFungible: true, showNativeBalance: true },
        },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new HeliusError("Could not reach Helius. Check the connection and try again.", 502, "upstream");
  }

  if (response.status === 401 || response.status === 403) {
    throw new HeliusError("Helius rejected the API key. Check HELIUS_API_KEY.", 502, "upstream");
  }
  if (!response.ok) {
    throw new HeliusError("Helius could not return holdings. Try again in a minute.", 502, "upstream");
  }

  let payload: {
    error?: { message?: string };
    result?: { items?: Asset[]; nativeBalance?: { lamports?: number; price_per_sol?: number; total_price?: number } };
  };
  try {
    payload = (await response.json()) as typeof payload;
  } catch {
    throw new HeliusError("Helius returned a response that could not be read.", 502, "upstream");
  }

  if (payload.error) {
    const message = payload.error.message ?? "";
    if (/api key/i.test(message)) {
      throw new HeliusError("Helius rejected the API key. Check HELIUS_API_KEY.", 502, "upstream");
    }
    throw new HeliusError("Helius could not read that wallet address.", 400, "invalid");
  }

  const items = payload.result?.items ?? [];
  const holdings: WalletHolding[] = [];
  const native = payload.result?.nativeBalance;
  const lamports = num(native?.lamports);
  if (lamports && lamports > 0) {
    holdings.push({
      mint: SOL_MINT,
      symbol: "SOL",
      name: "Solana",
      amount: lamports / 1_000_000_000,
      valueUsd: num(native?.total_price),
      priceUsd: num(native?.price_per_sol),
      imageUrl: null,
    });
  }

  for (const asset of items) {
    if (!isFungible(asset)) continue;
    const holding = fromAsset(asset);
    if (!holding || holding.mint === SOL_MINT) continue;
    holdings.push(holding);
  }

  holdings.sort((a, b) => (b.valueUsd ?? -1) - (a.valueUsd ?? -1));
  const cap = Math.max(1, Math.min(limit, 15));
  return {
    address,
    holdings: holdings.slice(0, cap),
    truncated: holdings.length > cap,
  };
}
