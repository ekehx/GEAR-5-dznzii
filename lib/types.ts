import type { RiskResult } from "./score";

export type RecentTrade = {
  kind: "buy" | "sell";
  volumeUsd: number | null;
  timestamp: string | null;
};

export type HolderSnapshot = {
  top1Pct: number | null;
  top10Pct: number | null;
  count: number;
};

export const ATTRIBUTION = "Data by Coingecko API" as const;

export type Candle = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export type FeedCard = {
  mint: string;
  name: string;
  symbol: string;
  imageUrl: string | null;
  poolName: string;
  liquidityUsd: number | null;
  volume24hUsd: number | null;
  priceChange24hPct: number | null;
  poolAgeHours: number | null;
  score: number;
  level: RiskResult["level"];
};

export type ScanReport = {
  mint: string;
  token: {
    name: string;
    symbol: string;
    imageUrl: string | null;
    description: string | null;
    hasSocials: boolean | null;
  };
  stats: {
    priceUsd: number | null;
    liquidityUsd: number | null;
    volume24hUsd: number | null;
    fdvUsd: number | null;
    poolAgeHours: number | null;
    poolCount: number;
    priceChange24hPct: number | null;
    poolName: string | null;
    poolAddress: string | null;
  };
  ohlcv: Candle[];
  trades: RecentTrade[];
  holders: HolderSnapshot | null;
  risk: RiskResult;
  verdict: string;
  attribution: typeof ATTRIBUTION;
};

export type FeedPayload = {
  trending: FeedCard[];
  newPools: FeedCard[];
  attribution: typeof ATTRIBUTION;
};

export type MiniMint = {
  mint: string;
  name: string;
  symbol: string;
  score: number | null;
  level: RiskResult["level"] | null;
  imageUrl: string | null;
};

export type AgentStep = {
  id: string;
  tool: string;
  label: string;
  phase: "start" | "done" | "error";
  arguments?: Record<string, unknown>;
  summary?: string;
  endpoint?: string;
};
