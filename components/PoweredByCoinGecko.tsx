"use client";

import Image from "next/image";
import { useState } from "react";

export function PoweredByCoinGecko({ className = "", size = 22 }: { className?: string; size?: number }) {
  const [showLogo, setShowLogo] = useState(true);

  return (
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
}
