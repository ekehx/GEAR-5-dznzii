import { PoweredByCoinGecko } from "@/components/PoweredByCoinGecko";
import { RiskBadge } from "@/components/RiskBadge";
import { TokenAvatar } from "@/components/TokenAvatar";
import { formatAge, formatPct, formatUsd, shortMint } from "@/lib/format";
import type { ScanReport } from "@/lib/types";

export function TokenProfile({ report }: { report: ScanReport }) {
  const change = report.stats.priceChange24hPct;
  const up = change != null && change >= 0;

  return (
    <section className="relative z-20 overflow-hidden rounded-[28px] border border-white/10 bg-[#0c121c] p-5 shadow-[0_0_80px_rgba(52,211,153,0.07)] sm:p-7">
      <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-72 rounded-full bg-[#14532d]/50 blur-3xl" />
      <div className="relative flex items-center gap-4">
        <TokenAvatar src={report.token.imageUrl} symbol={report.token.symbol} size="lg" glow />
        <div className="min-w-0">
          <h1 className="truncate text-4xl font-semibold tracking-tight text-white sm:text-5xl">${report.token.symbol}</h1>
          <p className="mt-1 truncate text-base text-muted">
            {report.token.name}
            <span className="px-1.5 text-white/25">·</span>
            Solana
          </p>
        </div>
      </div>

      <div className="relative mt-4 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-white/80">
          <svg viewBox="0 0 16 16" aria-hidden className="h-3.5 w-3.5" fill="none">
            <path d="M3 4.2h10L11.2 6.4H3.8L3 4.2Zm.8 2.7h7.4L9.4 9.3H2.6l1.2-2.4Zm.8 2.7h7.4L10.2 12H3.4l1.2-2.4Z" fill="currentColor" />
          </svg>
          Solana
        </span>
        <RiskBadge level={report.risk.level} score={report.risk.score} />
        <span className="font-mono text-xs text-white/35" title={report.mint}>
          {shortMint(report.mint)}
        </span>
      </div>

      <div className="relative mt-5 grid grid-cols-2 overflow-hidden rounded-2xl border border-white/10 bg-black/30">
        <div className="p-4 sm:p-5">
          <p className="text-[11px] font-medium tracking-[0.14em] text-muted">PRICE</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">{formatUsd(report.stats.priceUsd)}</p>
          {change != null ? (
            <p className={`mt-1 text-sm font-medium ${up ? "text-[#34D399]" : "text-[#F43F5E]"}`}>
              {up ? "▲" : "▼"} {formatPct(change)}
            </p>
          ) : null}
        </div>
        <div className="border-l border-white/10 p-4 sm:p-5">
          <p className="text-[11px] font-medium tracking-[0.14em] text-muted">FDV</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">{formatUsd(report.stats.fdvUsd)}</p>
          <p className="mt-1 text-sm text-muted">24h Vol: {formatUsd(report.stats.volume24hUsd)}</p>
        </div>
      </div>

      <div className="relative mt-3 grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
          <p className="text-[11px] font-medium tracking-[0.14em] text-muted">LIQUIDITY</p>
          <p className="mt-1 text-lg font-semibold text-white">{formatUsd(report.stats.liquidityUsd)}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
          <p className="text-[11px] font-medium tracking-[0.14em] text-muted">POOL AGE</p>
          <p className="mt-1 text-lg font-semibold text-white">{formatAge(report.stats.poolAgeHours)}</p>
        </div>
      </div>

      {report.token.description ? (
        <div className="relative mt-5">
          <p className="flex items-center gap-2 text-[11px] font-medium tracking-[0.16em] text-muted">
            <svg viewBox="0 0 16 16" aria-hidden className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4">
              <rect x="2.5" y="2.5" width="11" height="11" rx="1.5" />
              <path d="M5 6h6M5 8.5h6M5 11h3.5" />
            </svg>
            ABOUT
          </p>
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-white/65">{report.token.description}</p>
        </div>
      ) : null}

      <div className="relative mt-5 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/25 px-3 py-2.5">
        <PoweredByCoinGecko />
        <a
          href="https://www.coingecko.com/en/api"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open CoinGecko"
          className="text-white/45 transition hover:text-white"
        >
          <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M14 5h5v5" />
            <path d="M19 5 10 14" />
            <path d="M17 13.5V18a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4.5" />
          </svg>
        </a>
      </div>
    </section>
  );
}
