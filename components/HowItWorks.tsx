"use client";

import { motion } from "framer-motion";

const STEPS = [
  {
    n: "01",
    title: "Scan",
    body: "Paste a Solana token. GEAR-5 scores it 0–100 from CoinGecko liquidity, volume, FDV, pool age, and price volatility, then flags risks and writes a one-line verdict.",
  },
  {
    n: "02",
    title: "Ask the agent",
    body: "Ask in plain English. GEAR-5 calls CoinGecko itself and shows each step, from search to pools to price history, before the verdict.",
  },
  {
    n: "03",
    title: "Autopsy a wallet",
    body: "Paste a wallet. Holdings come from Helius or Solscan. You get a health score, the sharpest holdings, concentration, and a short summary.",
  },
  {
    n: "04",
    title: "Share",
    body: "Every token, wallet, and agent verdict makes a card. Download it, copy it, or share it to X, Telegram, WhatsApp, Reddit, Farcaster, Bluesky, LinkedIn, or Facebook.",
  },
];

export function HowItWorks() {
  return (
    <section className="mx-auto max-w-6xl px-5 pb-20">
      <p className="text-[11px] uppercase tracking-[0.22em] text-accent">How it works</p>
      <h2 className="mt-2 font-display text-3xl text-white sm:text-4xl">Scan. Ask. Autopsy. Share.</h2>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <motion.article
            key={step.n}
            className="glass rounded-3xl p-6"
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.45, delay: index * 0.08 }}
          >
            <p className="font-mono text-sm text-accent">{step.n}</p>
            <h3 className="mt-4 font-display text-2xl text-white">{step.title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-white/60">{step.body}</p>
          </motion.article>
        ))}
      </div>
      <p className="mt-6 max-w-2xl text-sm text-white/40">
        Scores are a read of public market data. They are not a promise of safety. Not financial advice.
      </p>
    </section>
  );
}
