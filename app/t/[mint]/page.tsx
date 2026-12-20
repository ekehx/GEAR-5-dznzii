import type { Metadata } from "next";
import { ErrorPanel } from "@/components/ErrorPanel";
import { Gauge } from "@/components/Gauge";
import { PriceChart } from "@/components/PriceChart";
import { RiskBadge } from "@/components/RiskBadge";
import { SearchBox } from "@/components/SearchBox";
import { AskHover, coinAskPrompts } from "@/components/AskHover";
import { TokenProfile } from "@/components/TokenProfile";
import { SEVERITY_CHIP } from "@/lib/levels";
import { presentError } from "@/lib/messages";
import { scanToken } from "@/lib/scan";
import { siteOrigin } from "@/lib/site";
import { PoweredByCoinGecko } from "@/components/PoweredByCoinGecko";
import { BreadlinesButton } from "@/components/BreadlinesButton";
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
  return (
    <main className="rise mx-auto max-w-6xl px-4 py-8 sm:px-5 sm:py-14">
      <div className="ask-hover">
        <TokenProfile report={report} />
        <AskHover
          kicker={`Ask GEAR-5 about ${report.token.symbol.toUpperCase()}`}
          prompts={coinAskPrompts(report.token.symbol, report.mint, report.risk.score)}
        />
      </div>
      <div className="mt-6 flex flex-col items-start gap-4 lg:flex-row lg:items-start lg:justify-between">
        <SharePanel
          pageUrl={pageUrl}
          imagePath={`/api/og/${encodeURIComponent(report.mint)}`}
          message={shareText}
          filename={`gear-5-${report.token.symbol}.png`}
        />
        <BreadlinesButton mint={report.mint} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[280px_1fr]">
        <section className="glass rounded-3xl p-6">
          <Gauge score={report.risk.score} level={report.risk.level} />
          <div className="mt-2 flex justify-center">
            <RiskBadge level={report.risk.level} />
          </div>
        </section>
        <div className="flex flex-col gap-4">
          <section className="glass rounded-3xl p-6">
            <p className="text-xs font-medium tracking-[0.14em] text-muted">VERDICT</p>
            <p className="mt-3 text-2xl font-semibold leading-snug text-white sm:text-3xl">{report.verdict}</p>
            {report.stats.poolName ? (
              <p className="mt-4 text-sm text-muted">Primary pool · {report.stats.poolName}</p>
            ) : null}
          </section>
        </div>
      </div>

      <section className="glass mt-4 rounded-3xl p-4 sm:p-6">
        <div className="mb-2 flex items-baseline justify-between px-2">
          <h2 className="text-lg font-semibold text-white">Price</h2>
          <p className="text-xs text-white/40">Hourly · 48 candles</p>
        </div>
        <PriceChart points={report.ohlcv.map((candle) => ({ time: candle.time, close: candle.close }))} />
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold text-white">Flagged risks</h2>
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
