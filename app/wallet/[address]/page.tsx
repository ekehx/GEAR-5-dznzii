import type { Metadata } from "next";
import Link from "next/link";
import { ErrorPanel } from "@/components/ErrorPanel";
import { Gauge } from "@/components/Gauge";
import { RiskBadge } from "@/components/RiskBadge";
import { SearchBox } from "@/components/SearchBox";
import { StatCard } from "@/components/StatCard";
import { TokenAvatar } from "@/components/TokenAvatar";
import { formatUsd, shortMint } from "@/lib/format";
import { presentError } from "@/lib/messages";
import { siteOrigin } from "@/lib/site";
import { PoweredByCoinGecko } from "@/components/PoweredByCoinGecko";
import { SharePanel } from "@/components/SharePanel";
import { loadWallet } from "@/lib/wallet";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ address: string }> };

async function load(address: string) {
  try {
    const report = await loadWallet(address);
    return { report, problem: null as { title: string; message: string } | null };
  } catch (error) {
    return { report: null, problem: presentError(error) };
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { address } = await params;
  const origin = await siteOrigin();
  const image = `${origin}/api/og/wallet/${encodeURIComponent(address)}`;
  const { report } = await load(address);
  const ready = report && !report.empty && report.health != null;
  const title = ready ? `Wallet health ${report.health}` : report?.empty ? "No token holdings found" : "Wallet";
  const description = report?.summary ?? "Wallet autopsy: health, concentration, and the sharpest holdings. Not financial advice.";
  const images = report ? [{ url: image, width: 1200, height: 630, alt: "GEAR-5 wallet autopsy" }] : undefined;
  return {
    title,
    description,
    openGraph: {
      title: ready ? `Wallet ${report.health} ${report.level} · GEAR-5` : report?.empty ? "No token holdings found · GEAR-5" : "GEAR-5",
      description,
      siteName: "GEAR-5",
      images,
    },
    twitter: {
      card: report ? "summary_large_image" : "summary",
      title: ready ? `Wallet health ${report.health} · GEAR-5` : report?.empty ? "No token holdings found · GEAR-5" : "GEAR-5",
      description,
      images: report ? [image] : undefined,
    },
  };
}

export default async function WalletPage({ params }: PageProps) {
  const { address } = await params;
  const { report, problem } = await load(address);

  if (!report || problem) {
    return (
      <main className="mx-auto max-w-6xl px-5 py-12">
        <ErrorPanel title={problem?.title ?? "Wallet unavailable"} message={problem?.message ?? "This autopsy could not be built."} />
        <div className="mt-8 max-w-3xl">
          <SearchBox />
        </div>
        <div className="mt-8">
          <PoweredByCoinGecko />
        </div>
      </main>
    );
  }

  const priced = report.holdings.reduce((sum, holding) => sum + (holding.valueUsd ?? 0), 0);
  const pageUrl = `${await siteOrigin()}/wallet/${report.address}`;

  if (report.empty || report.health == null || report.level === "NEUTRAL") {
    return (
      <main className="rise mx-auto max-w-6xl px-5 py-10 sm:py-14">
        <p className="text-[11px] uppercase tracking-[0.28em] text-accent">Wallet autopsy</p>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-4xl tracking-tight text-white sm:text-5xl">Wallet health</h1>
            <p className="mt-2 font-mono text-xs text-white/40" title={report.address}>
              {shortMint(report.address)}
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-2 self-start rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70 ring-1 ring-white/15">
            <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
            Neutral
          </span>
        </div>
        <p className="mt-8 font-display text-3xl text-white">No token holdings found</p>
        <div className="mt-8">
          <PoweredByCoinGecko />
        </div>
      </main>
    );
  }

  return (
    <main className="rise mx-auto max-w-6xl px-5 py-10 sm:py-14">
      <p className="text-[11px] uppercase tracking-[0.28em] text-accent">Wallet autopsy</p>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-4xl tracking-tight text-white sm:text-5xl">Wallet health</h1>
          <p className="mt-2 font-mono text-xs text-white/40" title={report.address}>
            {shortMint(report.address)}
          </p>
        </div>
        <RiskBadge level={report.level} />
      </div>
      <div className="mt-6">
        <SharePanel
          pageUrl={pageUrl}
          imagePath={`/api/og/wallet/${encodeURIComponent(report.address)}`}
          message={`GEAR-5 wallet health ${report.health}/100 (${report.level}). ${report.summary}`}
          filename="gear-5-wallet.png"
        />
      </div>

      {report.aiNote ? (
        <div className="mt-6">
          <ErrorPanel title="Written autopsy limited" message={report.aiNote} />
        </div>
      ) : null}

      <div className="mt-8 grid gap-4 lg:grid-cols-[300px_1fr]">
        <section className="glass rounded-3xl p-6">
          <Gauge score={report.health} level={report.level} label="Health" />
          <p className="mt-2 text-center text-xs text-white/40">Higher is healthier. Holdings come from Helius or Solscan. Not financial advice.</p>
        </section>
        <div className="flex flex-col gap-4">
          <section className="glass rounded-3xl p-6">
            <p className="text-[11px] uppercase tracking-[0.2em] text-white/40">Summary</p>
            <p className="mt-3 font-display text-2xl leading-snug text-white sm:text-3xl">{report.summary}</p>
          </section>
          <div className="grid gap-3 sm:grid-cols-2">
            <StatCard label="Priced value" value={formatUsd(priced)} hint={report.truncated ? "Top 15 holdings" : "Holdings on this pass"} />
            <StatCard label="Concentration" value={report.holdings[0]?.symbol ?? "—"} hint={report.concentration} />
          </div>
        </div>
      </div>

      <section className="glass mt-4 rounded-3xl p-4 sm:p-5">
        <div className="mb-4 px-1">
          <p className="text-[11px] uppercase tracking-[0.2em] text-accent">Book</p>
          <h2 className="mt-1 font-display text-2xl text-white">Holdings</h2>
        </div>
        {report.holdings.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-white/10 px-4 py-10 text-center text-sm text-white/45">
            No token holdings found
          </p>
        ) : (
          <ul className="space-y-2">
            {report.holdings.map((holding) => (
              <li key={holding.mint}>
                <Link
                  href={`/t/${holding.mint}`}
                  className="flex items-center gap-3 rounded-2xl px-3 py-3 transition hover:bg-white/5"
                >
                  <TokenAvatar src="/card.png" symbol={holding.symbol} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-white">{holding.symbol}</span>
                    <span className="block truncate text-xs text-white/40">{holding.name}</span>
                  </span>
                  <span className="font-mono text-sm text-white/80">{formatUsd(holding.valueUsd)}</span>
                  {holding.level && holding.score != null ? (
                    <RiskBadge level={holding.level} score={holding.score} />
                  ) : (
                    <span className="text-xs text-white/40">Unscored</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-4">
        <p className="mb-3 px-1 text-[11px] uppercase tracking-[0.2em] text-white/40">Most dangerous</p>
        {report.dangerous.length === 0 ? (
          <p className="glass rounded-3xl px-5 py-8 text-sm text-white/50">No scored holding stood out as dangerous.</p>
        ) : (
          <ul className="space-y-3">
            {report.dangerous.map((holding) => (
              <li key={holding.mint} className="glass rounded-3xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Link href={`/t/${holding.mint}`} className="font-display text-xl text-white hover:text-accent">
                    {holding.symbol}
                  </Link>
                  {holding.level && holding.score != null ? <RiskBadge level={holding.level} score={holding.score} /> : null}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-white/70">{holding.reason}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-8">
        <PoweredByCoinGecko />
      </div>
    </main>
  );
}
