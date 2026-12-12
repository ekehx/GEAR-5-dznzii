import { formatUsd } from "./format";

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "EXTREME";

export type FlagSeverity = "info" | "low" | "medium" | "high" | "critical";

export type RiskFlag = {
  label: string;
  severity: FlagSeverity;
  detail: string;
};

export type RiskResult = {
  score: number;
  level: RiskLevel;
  flags: RiskFlag[];
};

export type RiskSecurity = {
  mintAuthority: string | null;
  freezeAuthority: string | null;
  honeypot: boolean | "unknown" | null;
  top10Pct: number | null;
  nsfw: boolean;
};

export type RiskInput = {
  liquidityUsd: number | null;
  volume24hUsd: number | null;
  fdvUsd: number | null;
  poolAgeHours: number | null;
  poolCount: number | null;
  totalLiquidityUsd?: number | null;
  totalVolume24hUsd?: number | null;
  priceChange24hPct: number | null;
  ohlcv: { high: number; low: number; close: number }[];
  security: RiskSecurity | null;
};

const SEVERITY_RANK: Record<FlagSeverity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  info: 4,
};

function levelFor(score: number): RiskLevel {
  if (score >= 75) return "EXTREME";
  if (score >= 50) return "HIGH";
  if (score >= 25) return "MEDIUM";
  return "LOW";
}

function authorityOn(value: string | null): boolean {
  if (!value) return false;
  const normalized = value.trim().toLowerCase();
  return !["no", "none", "null", "disabled", "false"].includes(normalized);
}

function money(value: number): string {
  return formatUsd(value);
}

export function computeRisk(input: RiskInput): RiskResult {
  const flags: RiskFlag[] = [];
  let score = 0;

  const add = (points: number, flag?: RiskFlag) => {
    score += points;
    if (flag) flags.push(flag);
  };

  const useTotals = input.totalLiquidityUsd != null && input.totalVolume24hUsd != null;
  const liquidity = useTotals ? (input.totalLiquidityUsd as number) : input.liquidityUsd;
  if (liquidity == null) {
    add(18, {
      label: "Liquidity unknown",
      severity: "high",
      detail: "CoinGecko did not return a pool reserve, so exit depth is unclear.",
    });
  } else if (liquidity < 5_000) {
    add(28, {
      label: "Very thin liquidity",
      severity: "critical",
      detail: `The deepest pool holds about ${money(liquidity)}. A modest sell can move the price hard.`,
    });
  } else if (liquidity < 25_000) {
    add(18, {
      label: "Thin liquidity",
      severity: "high",
      detail: `The deepest relevant pool holds about ${money(liquidity)}.`,
    });
  } else if (liquidity < 100_000) {
    add(10, {
      label: "Modest liquidity",
      severity: "medium",
      detail: `The deepest relevant pool holds about ${money(liquidity)}.`,
    });
  } else if (liquidity < 500_000) {
    add(4, {
      label: "Limited depth",
      severity: "low",
      detail: `Pool liquidity is about ${money(liquidity)}. Size still matters.`,
    });
  }

  const volume = useTotals ? (input.totalVolume24hUsd as number) : input.volume24hUsd;
  if (volume == null) {
    add(8, {
      label: "24h volume unknown",
      severity: "medium",
      detail: "No 24-hour volume was returned for the primary pool.",
    });
  } else if (volume < 1_000) {
    add(12, {
      label: "Almost no 24h volume",
      severity: "high",
      detail: `About ${money(volume)} traded in the last 24 hours.`,
    });
  }

  if (liquidity != null && liquidity > 0 && volume != null) {
    const ratio = volume / liquidity;
    if (ratio > 20) {
      add(18, {
        label: "Volume dwarfs liquidity",
        severity: "critical",
        detail: `24h volume is ${ratio.toFixed(1)}× pool liquidity. That can mean wash flow, or a pool too thin for the tape.`,
      });
    } else if (ratio > 8) {
      add(12, {
        label: "High volume versus liquidity",
        severity: "high",
        detail: `24h volume is ${ratio.toFixed(1)}× pool liquidity.`,
      });
    } else if (ratio > 3) {
      add(6, {
        label: "Elevated turnover",
        severity: "medium",
        detail: `24h volume is ${ratio.toFixed(1)}× pool liquidity.`,
      });
    } else if (ratio < 0.02 && volume < 5_000) {
      add(6, {
        label: "Dormant market",
        severity: "medium",
        detail: "Very little trading relative to the pool.",
      });
    }
  }

  if (input.fdvUsd != null && liquidity != null && liquidity > 0) {
    const ratio = input.fdvUsd / liquidity;
    if (liquidity < 250_000) {
      if (ratio > 500) {
        add(20, {
          label: "FDV far above liquidity",
          severity: "critical",
          detail: `Fully diluted value is about ${ratio.toFixed(0)}× the pool. The valuation is not supported by depth.`,
        });
      } else if (ratio > 100) {
        add(14, {
          label: "FDV high versus liquidity",
          severity: "high",
          detail: `Fully diluted value is about ${ratio.toFixed(0)}× pool liquidity.`,
        });
      } else if (ratio > 30) {
        add(8, {
          label: "Stretched FDV",
          severity: "medium",
          detail: `Fully diluted value is about ${ratio.toFixed(0)}× pool liquidity.`,
        });
      }
    } else if (liquidity < 2_000_000 && ratio > 1_000) {
      add(8, {
        label: "FDV large versus this pool",
        severity: "medium",
        detail: `Fully diluted value is about ${ratio.toFixed(0)}× this pool, though depth is above $250k.`,
      });
    }
  } else if (input.fdvUsd == null && liquidity != null) {
    flags.push({
      label: "FDV unavailable",
      severity: "info",
      detail: "CoinGecko did not return a fully diluted value for this side of the pool.",
    });
  }

  if (input.poolAgeHours != null) {
    if (input.poolAgeHours < 1) {
      add(16, {
        label: "Pool is under an hour old",
        severity: "critical",
        detail: "Brand-new pools are where most rug windows sit.",
      });
    } else if (input.poolAgeHours < 24) {
      add(12, {
        label: "Pool is less than a day old",
        severity: "high",
        detail: `Primary pool age is about ${input.poolAgeHours.toFixed(1)} hours.`,
      });
    } else if (input.poolAgeHours < 24 * 7) {
      add(6, {
        label: "Young pool",
        severity: "medium",
        detail: `Primary pool is about ${(input.poolAgeHours / 24).toFixed(1)} days old.`,
      });
    }
  }

  if (input.poolCount != null) {
    if (input.poolCount <= 0) {
      add(20, {
        label: "No pools found",
        severity: "critical",
        detail: "CoinGecko returned no Solana pools for this mint.",
      });
    } else if (input.poolCount === 1) {
      add(8, {
        label: "Single pool",
        severity: "medium",
        detail: "All indexed liquidity sits in one pool.",
      });
    }
  }

  let volatility = 0;
  const change = input.priceChange24hPct;
  if (change != null && Math.abs(change) >= 80) {
    volatility += 14;
    flags.push({
      label: "Violent 24h move",
      severity: "high",
      detail: `Price changed ${change.toFixed(1)}% in 24 hours.`,
    });
  } else if (change != null && Math.abs(change) >= 40) {
    volatility += 9;
    flags.push({
      label: "Large 24h swing",
      severity: "medium",
      detail: `Price changed ${change.toFixed(1)}% in 24 hours.`,
    });
  } else if (change != null && Math.abs(change) >= 20) {
    volatility += 4;
    flags.push({
      label: "Notable 24h swing",
      severity: "low",
      detail: `Price changed ${change.toFixed(1)}% in 24 hours.`,
    });
  }

  const closes = input.ohlcv.map((candle) => candle.close).filter((close) => close > 0);
  if (input.ohlcv.length >= 4 && closes.length > 0) {
    const high = Math.max(...input.ohlcv.map((candle) => candle.high));
    const low = Math.min(...input.ohlcv.map((candle) => candle.low));
    const average = closes.reduce((sum, close) => sum + close, 0) / closes.length;
    if (average > 0) {
      const range = (high - low) / average;
      if (range > 1.5) {
        volatility += 10;
        flags.push({
          label: "Wide candle range",
          severity: "high",
          detail: `Recent highs and lows span about ${(range * 100).toFixed(0)}% of the average price.`,
        });
      } else if (range > 0.8) {
        volatility += 6;
        flags.push({
          label: "Choppy price range",
          severity: "medium",
          detail: `Recent range is about ${(range * 100).toFixed(0)}% of the average price.`,
        });
      }
    }
  }
  score += Math.min(volatility, 22);

  const security = input.security;
  if (security) {
    if (security.honeypot === true) {
      add(28, {
        label: "Marked as a honeypot",
        severity: "critical",
        detail: "CoinGecko reports this token as a honeypot. Assume sells may fail.",
      });
    }
    if (authorityOn(security.mintAuthority)) {
      add(10, {
        label: "Mint authority is active",
        severity: "high",
        detail: "Someone can still mint more supply.",
      });
    }
    if (authorityOn(security.freezeAuthority)) {
      add(10, {
        label: "Freeze authority is active",
        severity: "high",
        detail: "A freeze authority can lock holder accounts.",
      });
    }
    if (security.top10Pct != null && security.top10Pct >= 80) {
      add(12, {
        label: "Supply is highly concentrated",
        severity: "high",
        detail: `The top 10 holders control about ${security.top10Pct.toFixed(1)}% of supply.`,
      });
    } else if (security.top10Pct != null && security.top10Pct >= 55) {
      add(6, {
        label: "Concentrated holders",
        severity: "medium",
        detail: `The top 10 holders control about ${security.top10Pct.toFixed(1)}% of supply.`,
      });
    }
    if (security.nsfw) {
      flags.push({
        label: "Flagged NSFW",
        severity: "info",
        detail: "The name or symbol matches GeckoTerminal's NSFW list.",
      });
    }
  }

  if (!flags.some((flag) => flag.severity !== "info")) {
    flags.push({
      label: "No hard flags",
      severity: "info",
      detail: "Liquidity, volume, FDV, pool age, and volatility stayed inside calm bounds on this pass.",
    });
  }

  flags.sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);

  return finalize(flags, score);
}

export type FlowInput = {
  top1Pct: number | null;
  top10Pct: number | null;
  socialsMissing: boolean;
  buyUsd: number;
  sellUsd: number;
};

export function applyFlowFlags(base: RiskResult, flow: FlowInput): RiskResult {
  const flags = [...base.flags];
  let score = base.score;

  const add = (points: number, flag: RiskFlag) => {
    score += points;
    flags.push(flag);
  };

  const hasTop10 = flags.some(
    (flag) => flag.label === "Supply is highly concentrated" || flag.label === "Concentrated holders",
  );
  if (!hasTop10 && flow.top10Pct != null && flow.top10Pct >= 80) {
    add(12, {
      label: "Supply is highly concentrated",
      severity: "high",
      detail: `The top 10 holders control about ${flow.top10Pct.toFixed(1)}% of supply.`,
    });
  } else if (!hasTop10 && flow.top10Pct != null && flow.top10Pct >= 55) {
    add(6, {
      label: "Concentrated holders",
      severity: "medium",
      detail: `The top 10 holders control about ${flow.top10Pct.toFixed(1)}% of supply.`,
    });
  }

  const topHeavy = flags.some((flag) => flag.label === "Supply is highly concentrated");
  if (!topHeavy && flow.top1Pct != null && flow.top1Pct >= 25) {
    add(flow.top1Pct >= 40 ? 8 : 5, {
      label: "Largest holder is concentrated",
      severity: flow.top1Pct >= 40 ? "high" : "medium",
      detail: `The largest holder controls about ${flow.top1Pct.toFixed(1)}% of supply.`,
    });
  }

  if (flow.socialsMissing) {
    add(4, {
      label: "No public socials",
      severity: "info",
      detail: "CoinGecko lists no website, X, Telegram, or Discord for this token.",
    });
  }

  const tape = flow.buyUsd + flow.sellUsd;
  if (tape >= 500) {
    if (flow.sellUsd / tape >= 0.75) {
      add(6, {
        label: "Sell-heavy tape",
        severity: "medium",
        detail: "Recent pool trades are mostly sells.",
      });
    } else if (flow.buyUsd / tape >= 0.75) {
      add(6, {
        label: "Buy-heavy tape",
        severity: "medium",
        detail: "Recent pool trades are mostly buys.",
      });
    }
  }

  if (flags.some((flag) => flag.severity !== "info")) {
    const calm = flags.findIndex((flag) => flag.label === "No hard flags");
    if (calm >= 0) flags.splice(calm, 1);
  }

  flags.sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);
  return finalize(flags, score);
}

function finalize(flags: RiskFlag[], score: number): RiskResult {
  const critical = flags.filter((flag) => flag.severity === "critical").length;
  const high = flags.filter((flag) => flag.severity === "high").length;
  let floor = 0;
  if (critical >= 2) floor = 50;
  else if (critical === 1 || high >= 3) floor = 25;
  const rounded = Math.max(floor, Math.max(0, Math.min(100, Math.round(score))));
  flags.sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);
  return { score: rounded, level: levelFor(rounded), flags };
}
