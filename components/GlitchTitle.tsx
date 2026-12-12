"use client";

import { useEffect, useRef, useState } from "react";
import { useEffects } from "@/components/effects";

const TEXT = "GEAR-5";
const GLYPHS = ["#", "/", "%", "5", "0", "1", "_", "▓"];

type Variant = "hero" | "wordmark";

function scramble(indices: number[]) {
  const chars = TEXT.split("");
  for (const index of indices) {
    chars[index] = GLYPHS[Math.floor(Math.random() * GLYPHS.length)] ?? chars[index];
  }
  return chars.join("");
}

function pickIndices(count: number) {
  const pool = [0, 1, 2, 3, 4, 5];
  const chosen: number[] = [];
  while (chosen.length < count && pool.length) {
    const index = Math.floor(Math.random() * pool.length);
    chosen.push(pool.splice(index, 1)[0]!);
  }
  return chosen;
}

function Glyphs({ value }: { value: string }) {
  return value.split("").map((char, index) => (
    <span key={index} className={index === 5 ? "glitch-five" : undefined}>
      {char}
    </span>
  ));
}

export function GlitchTitle({ variant = "hero", className = "" }: { variant?: Variant; className?: string }) {
  const { active } = useEffects();
  const [burst, setBurst] = useState<"off" | "on" | "hard">("off");
  const [shown, setShown] = useState(TEXT);
  const [burstMs, setBurstMs] = useState(280);
  const runBurst = useRef<(hard: boolean) => void>(() => {});

  useEffect(() => {
    if (!active) {
      setBurst("off");
      setShown(TEXT);
      runBurst.current = () => {};
      return;
    }

    let stopped = false;
    let waitTimer = 0;
    let endTimer = 0;
    let scrambleTimer = 0;

    const clearTimers = () => {
      window.clearTimeout(waitTimer);
      window.clearTimeout(endTimer);
      window.clearTimeout(scrambleTimer);
    };

    const schedule = () => {
      window.clearTimeout(waitTimer);
      const wait = 2000 + Math.random() * 3000;
      waitTimer = window.setTimeout(() => {
        if (stopped || document.hidden) return;
        start(false);
      }, wait);
    };

    const start = (hard: boolean) => {
      if (stopped || document.hidden) return;
      clearTimers();
      const duration = Math.min(400, hard ? 380 : variant === "wordmark" ? 150 + Math.random() * 120 : 150 + Math.random() * 230);
      setBurstMs(duration);
      const indices = pickIndices(hard ? 2 : 1 + (Math.random() > 0.55 ? 1 : 0));
      setBurst(hard ? "hard" : "on");

      let ticks = 0;
      const tick = () => {
        if (stopped) return;
        ticks += 1;
        if (ticks >= 4) {
          setShown(TEXT);
          return;
        }
        setShown(scramble(indices));
        scrambleTimer = window.setTimeout(tick, 60);
      };
      tick();

      endTimer = window.setTimeout(() => {
        if (stopped) return;
        window.clearTimeout(scrambleTimer);
        setBurst("off");
        setShown(TEXT);
        schedule();
      }, duration);
    };

    runBurst.current = start;

    const onVisibility = () => {
      if (document.hidden) {
        clearTimers();
        setBurst("off");
        setShown(TEXT);
        return;
      }
      schedule();
    };

    document.addEventListener("visibilitychange", onVisibility);
    schedule();

    return () => {
      stopped = true;
      clearTimers();
      runBurst.current = () => {};
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [active, variant]);

  const trigger = () => {
    if (active) runBurst.current(true);
  };

  return (
    <span
      className={`glitch ${active ? "" : "is-static"} ${burst === "on" ? "is-burst" : ""} ${burst === "hard" ? "is-burst is-hard" : ""} ${className}`}
      style={{ ["--glitch-ms" as string]: `${burstMs}ms` }}
      data-variant={variant}
      aria-label="GEAR-5"
      onPointerEnter={trigger}
      onPointerDown={trigger}
    >
      <span className="sr-only">GEAR-5</span>
      <span className="glitch-sizer" aria-hidden="true">
        {TEXT}
      </span>
      <span className="glitch-layer glitch-base" aria-hidden="true">
        <Glyphs value={shown} />
      </span>
      <span className="glitch-layer glitch-pink" aria-hidden="true">
        <Glyphs value={shown} />
      </span>
      <span className="glitch-layer glitch-cyan" aria-hidden="true">
        <Glyphs value={shown} />
      </span>
      <span className="glitch-scan" aria-hidden="true" />
    </span>
  );
}
