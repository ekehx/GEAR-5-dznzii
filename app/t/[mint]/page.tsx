import type { Metadata } from "next";
import { ErrorPanel } from "@/components/ErrorPanel";
import { Gauge } from "@/components/Gauge";
import { PriceChart } from "@/components/PriceChart";
import { RiskBadge } from "@/components/RiskBadge";
import { SearchBox } from "@/components/SearchBox";
import { StatCard } from "@/components/StatCard";
import { TokenAvatar } from "@/components/TokenAvatar";
import { formatAge, formatPct, formatUsd, shortMint } from "@/lib/format";
import { SEVERITY_CHIP } from "@/lib/levels";
import { presentError } from "@/lib/messages";
import { scanToken } from "@/lib/scan";
import { siteOrigin } from "@/lib/site";
import { PoweredByCoinGecko } from "@/components/PoweredByCoinGecko";
import { SharePanel } from "@/components/SharePanel";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ mint: string }> };

async function loadReport(mint: string) {
  try {
    const report = await scanToken(mint);
    return { report, problem: null as { title: string; message: string } | null };
  } catch (error) {
    return { report: null, problem: presentError(error) };
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { mint } = await params;
  const origin = await siteOrigin();
  const image = `${origin}/api/og/${encodeURIComponent(mint)}`;
  const { report } = await loadReport(mint);
  const title = report ? `${report.token.symbol} ${report.risk.score} ${report.risk.level}` : "Scan";
  const description = report?.verdict ?? "Token scan: a 0–100 risk score, flags, and a one-line verdict from CoinGecko. Not financial advice.";
  return {
    title,
    description,
    openGraph: {
      title: report ? `${report.token.name} risk · GEAR-5` : "GEAR-5",
      description,
      siteName: "GEAR-5",
      images: [{ url: image, width: 1200, height: 630, alt: "GEAR-5 risk scan" }],
    },
    twitter: {
      card: "summary_large_image",
      title: report ? `${report.token.name} · GEAR-5` : "GEAR-5",
      description,
      images: [image],
    },
  };
}

export default async function ReportPage({ params }: PageProps) {
  const { mint } = await params;
  const { report, problem } = await loadReport(mint);

  if (!report || problem) {
    return (
      <main className="mx-auto max-w-6xl px-5 py-12">
        <ErrorPanel
          title={problem?.title ?? "Scan unavailable"}
          message={problem?.message ?? "This report could not be built."}
        />
        <div className="mt-8 max-w-3xl">
          <SearchBox />
        </div>
      </main>
    );
  }

  const origin = await siteOrigin();
  const pageUrl = `${origin}/t/${report.mint}`;
  const shareText = `GEAR-5: ${report.token.symbol} scores ${report.risk.score}/100 (${report.risk.level}). ${report.verdict} Not financial advice.`;
  const change = report.stats.priceChange24hPct;

  return (
    <main className="rise mx-auto max-w-6xl px-5 py-10 sm:py-14">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-4">
          <TokenAvatar src={report.token.imageUrl} symbol={report.token.symbol} size="lg" />
          <div>
            <p className="text-sm text-white/45">{report.token.symbol}</p>
            <h1 className="font-display text-4xl tracking-tight text-white sm:text-5xl">{report.token.name}</h1>
            <p className="mt-2 font-mono text-xs text-white/40" title={report.mint}>
              {shortMint(report.mint)}
            </p>
          </div>
        </div>
      </div>
      <div className="mt-6">
        <SharePanel
          pageUrl={pageUrl}
          imagePath={`/api/og/${encodeURIComponent(report.mint)}`}
          message={shareText}
          filename={`gear-5-${report.token.symbol}.png`}
        />
      </div>

      {report.token.description ? (
        <p className="mt-6 max-w-3xl text-sm leading-relaxed text-white/55 line-clamp-3">{report.token.description}</p>
      ) : null}

      <div className="mt-8 grid gap-4 lg:grid-cols-[300px_1fr]">
        <section className="glass rounded-3xl p-6">
          <Gauge score={report.risk.score} level={report.risk.level} />
          <div className="mt-2 flex justify-center">
            <RiskBadge level={report.risk.level} />
          </div>
        </section>
        <div className="flex flex-col gap-4">
          <section className="glass rounded-3xl p-6">
            <p className="text-[11px] uppercase tracking-[0.2em] text-white/40">Verdict</p>
            <p className="mt-3 font-display text-2xl leading-snug text-white sm:text-3xl">{report.verdict}</p>
            {report.stats.poolName ? (
              <p className="mt-4 text-sm text-white/40">Primary pool · {report.stats.poolName}</p>
            ) : null}
          </section>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <StatCard
              label="Price"
              value={formatUsd(report.stats.priceUsd)}
              hint={change == null ? undefined : `${formatPct(change)} 24h`}
            />
            <StatCard label="Liquidity" value={formatUsd(report.stats.liquidityUsd)} hint="Deepest pool" />
            <StatCard label="24h volume" value={formatUsd(report.stats.volume24hUsd)} />
            <StatCard label="FDV" value={formatUsd(report.stats.fdvUsd)} />
            <StatCard label="Pool age" value={formatAge(report.stats.poolAgeHours)} hint="Primary pool" />
          </div>
        </div>
      </div>

      <section className="glass mt-4 rounded-3xl p-4 sm:p-6">
        <div className="mb-2 flex items-baseline justify-between px-2">
          <h2 className="font-display text-xl text-white">Price</h2>
          <p className="text-xs text-white/40">Hourly · 48 candles</p>
        </div>
        <PriceChart points={report.ohlcv.map((candle) => ({ time: candle.time, close: candle.close }))} />
      </section>

      <section className="mt-8">
        <h2 className="font-display text-2xl text-white">Flagged risks</h2>
        <ul className="mt-4 space-y-3">
          {report.risk.flags.map((flag) => (
            <li key={`${flag.severity}-${flag.label}`} className="glass rounded-2xl p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-medium text-white">{flag.label}</p>
                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] ring-1 ${SEVERITY_CHIP[flag.severity] ?? SEVERITY_CHIP.info}`}
                >
                  {flag.severity}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-white/60">{flag.detail}</p>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-8">
        <PoweredByCoinGecko />
      </div>
    </main>
  );
}
