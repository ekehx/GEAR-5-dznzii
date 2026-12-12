"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatAge, formatPct, formatUsd } from "@/lib/format";
import type { FeedCard } from "@/lib/types";
import { RiskBadge } from "./RiskBadge";
import { TokenAvatar } from "./TokenAvatar";

export function FeedTable({
  title,
  eyebrow,
  rows,
}: {
  title: string;
  eyebrow: string;
  rows: FeedCard[];
}) {
  const seen = useRef(new Map<string, string>());
  const [flash, setFlash] = useState<Set<string>>(new Set());

  useEffect(() => {
    const next = new Set<string>();
    for (const row of rows) {
      const id = `${row.mint}-${row.poolName}`;
      const sig = `${row.liquidityUsd}|${row.volume24hUsd}|${row.priceChange24hPct}`;
      const previous = seen.current.get(id);
      if (previous != null && previous !== sig) next.add(id);
      seen.current.set(id, sig);
    }
    if (!next.size) return;
    setFlash(next);
    const timer = window.setTimeout(() => setFlash(new Set()), 700);
    return () => window.clearTimeout(timer);
  }, [rows]);

  return (
    <section className="glass rounded-3xl p-4 sm:p-5">
      <div className="mb-4 flex items-end justify-between gap-3 px-1">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-accent">{eyebrow}</p>
          <h2 className="mt-1 font-display text-2xl text-white">{title}</h2>
        </div>
        <p className="text-xs text-white/40">{rows.length} pools</p>
      </div>
      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/10 px-4 py-10 text-center text-sm text-white/45">
          CoinGecko returned no pools for this list.
        </p>
      ) : (
        <ul className="space-y-2">
          {rows.map((row, index) => (
            <motion.li
              key={`${row.mint}-${row.poolName}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: index * 0.04 }}
            >
              <Link
                href={`/t/${row.mint}`}
                className={`group flex items-center gap-3 rounded-2xl border border-transparent px-2 py-3 transition hover:border-white/10 hover:bg-white/[0.04] sm:px-3 ${
                  flash.has(`${row.mint}-${row.poolName}`) ? "fx-flash" : ""
                }`}
              >
                <TokenAvatar src={row.imageUrl} symbol={row.symbol} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <p className="truncate font-medium text-white">{row.symbol}</p>
                    <p className="truncate text-sm text-white/40">{row.name}</p>
                  </div>
                  <p className="mt-1 truncate text-xs text-white/45">
                    {formatUsd(row.liquidityUsd)} liq
                    <span className="px-1.5 text-white/20">·</span>
                    {formatUsd(row.volume24hUsd)} vol
                    <span className="px-1.5 text-white/20">·</span>
                    {formatAge(row.poolAgeHours)}
                    <span className="px-1.5 text-white/20">·</span>
                    <span className={row.priceChange24hPct != null && row.priceChange24hPct < 0 ? "text-[#FF4D6A]" : "text-[#3DDC97]"}>
                      {formatPct(row.priceChange24hPct)}
                    </span>
                  </p>
                </div>
                <RiskBadge level={row.level} score={row.score} />
              </Link>
            </motion.li>
          ))}
        </ul>
      )}
    </section>
  );
}
