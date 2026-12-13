"use client";

import { useEffect, useState } from "react";
import { useEffects } from "@/components/effects";
import { PoweredByCoinGecko } from "@/components/PoweredByCoinGecko";
import { RiskBadge } from "@/components/RiskBadge";

const QUESTION = "Is BONK safe?";
const STEPS = ["Reading token info", "Pulling pools", "Scoring risk"];
const REASONS = [
  "Mint and freeze authority are both revoked.",
  "Over 1 million holders; the top 10 hold about 40% of supply.",
  "Fully diluted value sits far above pool liquidity, which keeps it at MEDIUM.",
];

export function ThinkDemo() {
  const { active } = useEffects();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!active) return;
    let timer = 0;
    const start = () => {
      window.clearInterval(timer);
      timer = window.setInterval(() => {
        if (document.hidden) return;
        setTick((current) => (current + 1) % 12);
      }, 1000);
    };
    start();
    const onVis = () => {
      if (document.hidden) window.clearInterval(timer);
      else start();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [active]);

  const typed = active ? QUESTION.slice(0, Math.min(QUESTION.length, tick * 5 + 1)) : QUESTION;
  const shownSteps = active ? Math.max(0, Math.min(STEPS.length, tick - 2)) : STEPS.length;
  const verdict = !active || tick >= 7;

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-5 sm:py-10">
      <p className="text-[11px] uppercase tracking-[0.22em] text-ai">Watch GEAR-5 think</p>
      <h2 className="mt-2 font-display text-3xl text-white">Recorded example, 12 Dec 2026</h2>
      <p className="mt-2 text-sm text-white/60">Replayed from a real run. Live scores change with market data.</p>
      <div className="glass mt-5 rounded-3xl p-5 sm:p-6">
        <p className="font-mono text-sm text-white/80">
          {typed}
          {active && typed.length < QUESTION.length ? <span className="fx-caret" aria-hidden /> : null}
        </p>
        <ol className="mt-4 space-y-2">
          {STEPS.slice(0, shownSteps).map((label, index) => {
            const done = index < shownSteps - 1 || verdict;
            return (
              <li key={label} className="flex items-center gap-3 text-sm text-white/80">
                {done ? (
                  <span className="grid h-4 w-4 place-items-center rounded-full bg-[#34D399]/20 text-[10px] text-[#34D399]">✓</span>
                ) : (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-ai" />
                )}
                {label}
              </li>
            );
          })}
        </ol>
        {verdict ? (
          <div className="mt-5 rounded-2xl bg-white/[0.04] p-4">
            <div className="flex items-center gap-3">
              <p className="text-[11px] uppercase tracking-[0.18em] text-ai">Verdict</p>
              <RiskBadge level="MEDIUM" />
            </div>
            <ul className="mt-3 space-y-1 text-sm text-white/75">
              {REASONS.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="mt-5">
          <PoweredByCoinGecko />
        </div>
      </div>
    </section>
  );
}
