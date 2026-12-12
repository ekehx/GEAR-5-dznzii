"use client";

import { useEffects } from "./effects";

export function EffectsToggle() {
  const { enabled, setEnabled } = useEffects();
  return (
    <button
      type="button"
      data-fx-ripple="off"
      onClick={() => setEnabled(!enabled)}
      className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-white/70 transition hover:text-white"
      aria-pressed={enabled}
    >
      Effects: {enabled ? "on" : "off"}
    </button>
  );
}