import { Backdrop } from "@/components/Backdrop";
import { ErrorPanel } from "@/components/ErrorPanel";
import { FeedTable } from "@/components/FeedTable";
import { GlitchTitle } from "@/components/GlitchTitle";
import { HowItWorks } from "@/components/HowItWorks";
import { SearchBox } from "@/components/SearchBox";
import { MISSING_KEY, presentError } from "@/lib/messages";
import { getFeed } from "@/lib/scan";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let trending: Awaited<ReturnType<typeof getFeed>>["trending"] = [];
  let newPools: Awaited<ReturnType<typeof getFeed>>["newPools"] = [];
  let problem: { title: string; message: string } | null = null;

  if (!process.env.COINGECKO_API_KEY?.trim()) {
    problem = MISSING_KEY;
  } else {
    try {
      const feed = await getFeed();
      trending = feed.trending;
      newPools = feed.newPools;
    } catch (error) {
      problem = presentError(error);
    }
  }

  return (
    <main className="relative">
      <Backdrop />
      <section id="scan" className="relative mx-auto max-w-6xl scroll-mt-24 px-5 pb-6 pt-16 sm:pt-24">
        <p className="text-[11px] uppercase tracking-[0.28em] text-accent">Solana token & wallet security intelligence</p>
        <h1 className="rise mt-4 font-display text-6xl leading-[0.9] tracking-tight text-white sm:text-8xl" aria-label="GEAR-5">
          <GlitchTitle variant="hero" />
        </h1>
        <p className="rise mt-5 max-w-xl text-lg text-white/75 sm:text-xl">
          Solana token & wallet security intelligence
        </p>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/45 sm:text-base">
          Paste a token for a 0–100 risk score, or a wallet for a health read. Ask GEAR-5 in plain English. Share the card when you are done. Not financial advice.
        </p>
        <div className="mt-8 max-w-3xl">
          <SearchBox />
        </div>
      </section>

      <section className="relative mx-auto max-w-6xl px-5 py-10">
        {problem ? (
          <ErrorPanel title={problem.title} message={problem.message} />
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            <FeedTable eyebrow="Live" title="Trending pools" rows={trending} />
            <FeedTable eyebrow="Fresh" title="New pools" rows={newPools} />
          </div>
        )}
      </section>

      <HowItWorks />
    </main>
  );
}
