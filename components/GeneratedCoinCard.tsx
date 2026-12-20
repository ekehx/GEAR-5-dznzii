"use client";

import { useEffect, useState } from "react";
import { AskHover, coinAskPrompts } from "@/components/AskHover";
import { BreadlinesButton } from "@/components/BreadlinesButton";
import { TokenAvatar } from "@/components/TokenAvatar";
import { TokenProfile } from "@/components/TokenProfile";
import type { MiniMint, ScanReport } from "@/lib/types";

export function GeneratedCoinCard({ mint, fallback }: { mint: string; fallback?: MiniMint }) {
  const [report, setReport] = useState<ScanReport | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let dead = false;
    fetch(`/api/scan/${encodeURIComponent(mint)}`)
      .then(async (response) => {
        if (!response.ok) throw new Error("scan");
        return (await response.json()) as ScanReport;
      })
      .then((data) => {
        if (!dead) setReport(data);
      })
      .catch(() => {
        if (!dead) setFailed(true);
      });
    return () => {
      dead = true;
    };
  }, [mint]);

  if (report) {
    return (
      <div className="ask-hover">
        <TokenProfile report={report} />
        <AskHover
          kicker={`Ask GEAR-5 about ${report.token.symbol.toUpperCase()}`}
          prompts={coinAskPrompts(report.token.symbol, report.mint, report.risk.score)}
        />
        <div className="mt-3">
          <BreadlinesButton mint={mint} />
        </div>
      </div>
    );
  }

  if (!failed) {
    return <div className="glass h-64 animate-pulse rounded-[28px]" />;
  }

  return (
    <div className="glass flex items-center gap-3 rounded-[28px] p-4">
      <TokenAvatar src={fallback?.imageUrl ?? null} symbol={fallback?.symbol ?? mint} size="lg" glow />
      <div className="min-w-0">
        <p className="truncate text-2xl font-semibold text-white">${fallback?.symbol ?? mint.slice(0, 4)}</p>
        <p className="truncate text-sm text-muted">{fallback?.name ?? "Open the report for the full card."}</p>
      </div>
    </div>
  );
}
