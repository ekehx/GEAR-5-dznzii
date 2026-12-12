import "server-only";
import { isCoinGeckoError } from "./coingecko";
import { isHoldingsError } from "./holdings";
import { isHeliusError } from "./helius";
import { isLlmError } from "./llm";

export const HOLDINGS_UNAVAILABLE = "Holdings unavailable: add HELIUS_API_KEY or SOLSCAN_API_KEY";

function holdingsFetchFailed(error: unknown): boolean {
  if (isHoldingsError(error) || isHeliusError(error)) return error.code !== "invalid";
  return false;
}

export function presentError(error: unknown): { title: string; message: string } {
  if (holdingsFetchFailed(error)) {
    return { title: "Holdings unavailable", message: HOLDINGS_UNAVAILABLE };
  }
  if (isHoldingsError(error) || isHeliusError(error)) {
    return { title: "Invalid address", message: error.message };
  }
  if (isLlmError(error)) {
    if (error.code === "missing_key") return { title: "Model API key required", message: error.message };
    if (error.code === "config") return { title: "Model not configured", message: error.message };
    return { title: "Model unavailable", message: error.message };
  }
  if (isCoinGeckoError(error)) {
    if (error.code === "missing_key") {
      return { title: "CoinGecko API key required", message: error.message };
    }
    if (error.code === "invalid_mint") {
      return { title: "Invalid address", message: error.message };
    }
    if (error.code === "not_found") {
      return { title: "Nothing to scan", message: error.message };
    }
    return { title: "Scan unavailable", message: error.message };
  }
  return {
    title: "Scan unavailable",
    message: "GEAR-5 could not finish this read. Try again in a minute.",
  };
}

export const MISSING_KEY = {
  title: "CoinGecko API key required",
  message: "COINGECKO_API_KEY is not set. Add it to .env.local and restart the dev server.",
};
