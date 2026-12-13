"use client";

import Image from "next/image";
import { useState } from "react";

export function PoweredByCoinGecko({
  className = "",
  size = 22,
  geckoTerminal = false,
}: {
  className?: string;
  size?: number;
  geckoTerminal?: boolean;
}) {
  const [showLogo, setShowLogo] = useState(true);

  const main = (
    <a
      href="https://www.coingecko.com/en/api"
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-2 text-sm tracking-wide text-white/75 transition hover:text-white ${className}`}
    >
      {showLogo ? (
        <Image
          src="/coingecko-logo.png"
          width={size}
          height={size}
          alt="CoinGecko"
          className="rounded-full"
          style={{ width: size, height: size }}
          onError={() => setShowLogo(false)}
        />
      ) : null}
      Data by <span className="font-semibold text-[#4ade80]">Coingecko</span> API
    </a>
  );

  if (!geckoTerminal) return main;

  return (
    <span className="inline-flex flex-wrap items-center gap-x-4 gap-y-2">
      {main}
      <a
        href="https://www.geckoterminal.com"
        target="_blank"
        rel="noopener noreferrer"
        className="text-sm tracking-wide text-white/60 transition hover:text-white"
      >
        On-chain data provided by <span className="font-semibold text-white/80">GeckoTerminal</span>
      </a>
    </span>
  );
}
