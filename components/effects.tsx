"use client";

import { createContext, useContext, useEffect, useState } from "react";

const KEY = "gear5-effects";

type EffectsValue = {
  enabled: boolean;
  reduce: boolean;
  active: boolean;
  setEnabled: (value: boolean) => void;
};

const EffectsContext = createContext<EffectsValue>({
  enabled: true,
  reduce: false,
  active: true,
  setEnabled: () => {},
});

export function useEffects() {
  return useContext(EffectsContext);
}

export function EffectsProvider({ children }: { children: React.ReactNode }) {
  const [enabled, setEnabledState] = useState(true);
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(KEY) === "off") setEnabledState(false);
    } catch {
      /* storage unavailable */
    }
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduce(media.matches);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

  const active = enabled && !reduce;

  useEffect(() => {
    document.body.classList.toggle("effects-on", active);
    document.body.classList.toggle("effects-off", !active);
    return () => {
      document.body.classList.remove("effects-on", "effects-off");
    };
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const onDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const button = target.closest("button");
      if (!button || button.dataset.fxRipple === "off") return;
      const rect = button.getBoundingClientRect();
      const dot = document.createElement("span");
      dot.className = "fx-ripple";
      dot.style.left = `${event.clientX - rect.left}px`;
      dot.style.top = `${event.clientY - rect.top}px`;
      button.appendChild(dot);
      dot.addEventListener("animationend", () => dot.remove(), { once: true });
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [active]);

  const setEnabled = (value: boolean) => {
    setEnabledState(value);
    try {
      window.localStorage.setItem(KEY, value ? "on" : "off");
    } catch {
      /* storage unavailable */
    }
  };

  return <EffectsContext.Provider value={{ enabled, reduce, active, setEnabled }}>{children}</EffectsContext.Provider>;
}
