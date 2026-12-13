"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FeedTable } from "@/components/FeedTable";
import { PoweredByCoinGecko } from "@/components/PoweredByCoinGecko";
import { RiskBadge } from "@/components/RiskBadge";
import { SearchBox } from "@/components/SearchBox";
import { ThinkDemo } from "@/components/ThinkDemo";
import type { FeedCard, FeedPayload } from "@/lib/types";
import type { RiskLevel } from "@/lib/score";

const LORE_CHIP = "What's the lore behind this coin?";
const LORE_STEM = "What's the lore behind ";
const CHIPS = [LORE_CHIP, "Is BONK safe?", "Autopsy this wallet"];

function loreNeedsCoin(value: string) {
  return /^what'?s the lore behind(?:\s+this coin)?\s*\??$/i.test(value.trim());
}
const LEVELS: RiskLevel[] = ["LOW", "MEDIUM", "HIGH", "EXTREME"];

function ask(router: ReturnType<typeof useRouter>, question: string) {
  const q = question.trim();
  if (!q) return;
  router.push(`/agent?q=${encodeURIComponent(q)}`);
}

export function Landing() {
  const router = useRouter();
  const askBox = useRef<HTMLTextAreaElement>(null);
  const [question, setQuestion] = useState("");
  const [coinHint, setCoinHint] = useState<string | null>(null);
  const [feed, setFeed] = useState<FeedPayload | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let dead = false;
    fetch("/api/feed")
      .then(async (response) => {
        if (!response.ok) throw new Error("feed");
        return (await response.json()) as FeedPayload;
      })
      .then((data) => {
        if (!dead) setFeed(data);
      })
      .catch(() => {
        if (!dead) setFailed(true);
      })
      .finally(() => {
        if (!dead) setLoading(false);
      });
    return () => {
      dead = true;
    };
  }, []);

  const rows = [...(feed?.trending ?? []), ...(feed?.newPools ?? [])];
  const counts = { LOW: 0, MEDIUM: 0, HIGH: 0, EXTREME: 0 };
  for (const row of rows) counts[row.level] += 1;
  const hottest = rows.reduce<FeedCard | null>((best, row) => (!best || row.score > best.score ? row : best), null);
  const calmest = rows.reduce<FeedCard | null>((best, row) => (!best || row.score < best.score ? row : best), null);

  return (
    <main className="relative">
      <section className="mx-auto max-w-6xl px-4 pb-4 pt-10 sm:px-5 sm:pt-16">
        <p className="text-sm font-medium text-white/50">AI security analyst for Solana</p>
        <h1 className="mt-3 text-[1.85rem] font-semibold leading-tight tracking-tight text-white sm:text-5xl">Ask GEAR-5 before you ape.</h1>
        <p className="mt-4 max-w-2xl text-base text-white/70 sm:text-lg">
          An AI agent investigates any Solana token or wallet with live CoinGecko data and shows its work.
        </p>
        <form
          className="mt-8 max-w-3xl"
          onSubmit={(event) => {
            event.preventDefault();
            if (loreNeedsCoin(question)) {
              setQuestion(LORE_STEM);
              setCoinHint("Add which coin, then ask.");
              askBox.current?.focus();
              return;
            }
            ask(router, question);
          }}
        >
          <label className="sr-only" htmlFor="ask-gear">
            Ask GEAR-5
          </label>
          <textarea
            id="ask-gear"
            ref={askBox}
            value={question}
            onChange={(event) => {
              setQuestion(event.target.value);
              if (coinHint) setCoinHint(null);
            }}
            rows={3}
            placeholder="Ask about a token or a wallet"
            className="field w-full resize-none rounded-3xl px-4 py-4 text-base text-text placeholder:text-muted sm:px-5 sm:text-lg"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  if (chip === LORE_CHIP) {
                    setQuestion(LORE_STEM);
                    setCoinHint("Add which coin, then ask.");
                    requestAnimationFrame(() => {
                      const box = askBox.current;
                      if (!box) return;
                      box.focus();
                      box.setSelectionRange(LORE_STEM.length, LORE_STEM.length);
                    });
                    return;
                  }
                  ask(router, chip);
                }}
                className="rounded-full bg-white/5 px-3 py-1.5 text-left text-xs text-white/75 transition hover:bg-white/10 hover:text-white"
              >
                {chip}
              </button>
            ))}
            <button type="submit" className="btn h-11 w-full rounded-full px-6 text-sm sm:ml-auto sm:w-auto">
              Ask
            </button>
          </div>
          {coinHint ? <p className="mt-3 text-sm text-white/70">{coinHint}</p> : null}
        </form>
        <div id="scan" className="mt-8 max-w-3xl scroll-mt-24">
          <SearchBox />
        </div>
      </section>

      <ThinkDemo />

      <section className="mx-auto max-w-6xl px-4 py-6 sm:px-5">
        {loading ? (
          <div className="grid gap-3 md:grid-cols-3">
            <div className="h-28 animate-pulse rounded-3xl bg-white/5" />
            <div className="h-28 animate-pulse rounded-3xl bg-white/5" />
            <div className="h-28 animate-pulse rounded-3xl bg-white/5" />
          </div>
        ) : failed || !feed ? (
          <p className="rounded-2xl border border-white/10 px-4 py-6 text-sm text-muted">The live feed is quiet right now.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            <div className="glass rounded-3xl p-5">
              <p className="text-[11px] uppercase tracking-[0.18em] text-accent">Scanned</p>
              <p className="mt-2 font-display text-3xl text-white">{feed.trending.length + feed.newPools.length}</p>
              <p className="mt-1 text-sm text-muted">
                {feed.trending.length} trending · {feed.newPools.length} new
              </p>
              <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-white/10">
                {LEVELS.map((level) => (
                  <span
                    key={level}
                    className="h-full"
                    style={{
                      width: rows.length ? `${(counts[level] / rows.length) * 100}%` : "0%",
                      background: level === "LOW" ? "#34D399" : level === "MEDIUM" ? "#FBBF24" : level === "HIGH" ? "#FB923C" : "#F43F5E",
                    }}
                  />
                ))}
              </div>
            </div>
            <PickCard title="Highest risk right now" row={hottest} />
            <PickCard title="Calmest right now" row={calmest} />
          </div>
        )}
        <div className="mt-4">
          <PoweredByCoinGecko />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-6 sm:px-5">
        {feed ? (
          <div className="grid gap-4 xl:grid-cols-2">
            <FeedTable eyebrow="Live" title="Trending pools" rows={feed.trending} />
            <FeedTable eyebrow="Fresh" title="New pools" rows={feed.newPools} />
          </div>
        ) : null}
      </section>

      <section className="mx-auto grid max-w-6xl gap-3 px-4 py-10 sm:px-5 md:grid-cols-3">
        <Feature href="/#scan" kicker="Scan" tone="accent" body="Paste a mint for a 0–100 score, flags, and a one-line verdict." />
        <Feature href="/agent" kicker="Ask the agent" tone="ai" body="Ask in plain English. GEAR-5 shows each lookup, then a verdict." />
        <Feature href="/#scan" kicker="Autopsy a wallet" tone="accent" body="Paste a wallet for health, concentration, and the sharpest holdings." />
      </section>
    </main>
  );
}

function PickCard({ title, row }: { title: string; row: FeedCard | null }) {
  if (!row) return null;
  return (
    <a href={`/t/${row.mint}`} className="glass block rounded-3xl p-5 transition hover:brightness-110">
      <p className="text-[11px] uppercase tracking-[0.18em] text-muted">{title}</p>
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="truncate font-display text-2xl text-white">{row.symbol}</p>
        <RiskBadge level={row.level} score={row.score} />
      </div>
      <p className="mt-1 truncate text-sm text-muted">{row.name}</p>
    </a>
  );
}

function Feature({ href, kicker, body, tone }: { href: string; kicker: string; body: string; tone: "accent" | "ai" }) {
  return (
    <a href={href} className="glass rounded-3xl p-5 transition hover:border-white/20">
      <p className={`text-[11px] uppercase tracking-[0.18em] ${tone === "ai" ? "text-ai" : "text-accent"}`}>{kicker}</p>
      <p className="mt-3 text-sm leading-relaxed text-white/75">{body}</p>
    </a>
  );
}
