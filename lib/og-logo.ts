import "server-only";
import { readFileSync } from "fs";
import path from "path";

export function loadCoinGeckoLogo(file = path.join(process.cwd(), "public", "coingecko-logo.png")): string | null {
  try {
    const bytes = readFileSync(file);
    if (!bytes.length) return null;
    return `data:image/png;base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}

export const COINGECKO_LOGO = loadCoinGeckoLogo();
