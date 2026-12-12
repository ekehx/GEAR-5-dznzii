"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useEffects } from "@/components/effects";
import { LEVEL_META } from "@/lib/levels";
import type { RiskLevel } from "@/lib/score";

const RADIUS = 80;
const ARC = Math.PI * RADIUS;

export function Gauge({
  score,
  level,
  label = "Risk score",
}: {
  score: number;
  level: RiskLevel;
  label?: string;
}) {
  const { active } = useEffects();
  const meta = LEVEL_META[level];
  const clamped = Math.max(0, Math.min(100, score));
  const visible = (clamped / 100) * ARC;
  const [shown, setShown] = useState(active ? 0 : clamped);

  useEffect(() => {
    if (!active) {
      setShown(clamped);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 900);
      const eased = 1 - (1 - t) ** 3;
      setShown(Math.round(clamped * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, clamped]);

  return (
    <div className="relative mx-auto w-full max-w-[280px]">
      <svg viewBox="0 0 200 124" className="w-full overflow-visible" role="img" aria-label={`Risk score ${clamped}, ${level}`}>
        <path
          d="M 20 108 A 80 80 0 0 1 180 108"
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <motion.path
          d="M 20 108 A 80 80 0 0 1 180 108"
          fill="none"
          stroke={meta.hex}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${ARC} ${ARC}`}
          initial={{ strokeDashoffset: active ? ARC : ARC - visible }}
          animate={{ strokeDashoffset: ARC - visible }}
          transition={{ duration: active ? 1.05 : 0, ease: [0.22, 1, 0.36, 1] }}
          style={{ filter: `drop-shadow(0 0 10px ${meta.hex})` }}
        />
      </svg>
      <div className="absolute inset-x-0 bottom-1 text-center">
        <motion.p
          className="font-display text-6xl leading-none tracking-tight text-white"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
        >
          {shown}
        </motion.p>
        <p className="mt-1 text-[11px] uppercase tracking-[0.22em] text-white/45">{label}</p>
      </div>
    </div>
  );
}
