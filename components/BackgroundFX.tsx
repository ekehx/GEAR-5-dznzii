"use client";

import { useEffect, useState } from "react";
import { useEffects } from "./effects";

const BITS = ["0", "1", "A", "F", "7", "C", "E", "4"];

export function BackgroundFX() {
  const { active } = useEffects();
  const [count, setCount] = useState(15);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const apply = () => setCount(media.matches ? 15 : 40);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

  return (
    <div className="fx-bg" aria-hidden>
      <div className="fx-blob fx-blob-a" />
      <div className="fx-blob fx-blob-b" />
      <div className="fx-grid" />
      {active
        ? Array.from({ length: count }, (_, index) => {
            const bit = index % 5 === 0;
            return (
              <span
                key={index}
                className={bit ? "fx-bit" : "fx-particle"}
                style={{
                  left: `${(index * 37) % 100}%`,
                  animationDelay: `${(index % 12) * -1.4}s`,
                  animationDuration: `${10 + (index % 8)}s`,
                }}
              >
                {bit ? BITS[index % BITS.length] : ""}
              </span>
            );
          })
        : null}
      {active ? <div className="fx-scan" /> : null}
    </div>
  );
}
