"use client";

import { useState } from "react";

export function TokenAvatar({
  src,
  symbol,
  size = "md",
  glow = false,
}: {
  src: string | null;
  symbol: string;
  size?: "md" | "lg";
  glow?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const box = size === "lg" ? "h-16 w-16 text-lg" : "h-10 w-10 text-xs";
  const face =
    !src || failed ? (
      <span className={`grid shrink-0 place-items-center rounded-full bg-white/10 font-semibold text-white ${box}`}>
        {symbol.slice(0, 2).toUpperCase()}
      </span>
    ) : (
      <img
        src={src}
        alt=""
        className={`shrink-0 rounded-full object-cover ${box}`}
        onError={() => setFailed(true)}
      />
    );

  if (!glow) return face;
  return (
    <span className="grid h-[4.6rem] w-[4.6rem] shrink-0 place-items-center rounded-full shadow-[0_0_28px_rgba(52,211,153,0.45)] ring-2 ring-[#34D399]">
      {face}
    </span>
  );
}
