"use client";

import { useState } from "react";

export function TokenAvatar({
  src,
  symbol,
  size = "md",
}: {
  src: string | null;
  symbol: string;
  size?: "md" | "lg";
}) {
  const [failed, setFailed] = useState(false);
  const box = size === "lg" ? "h-14 w-14 rounded-2xl text-lg" : "h-10 w-10 rounded-xl text-xs";
  if (!src || failed) {
    return (
      <span className={`grid shrink-0 place-items-center bg-white/5 font-display text-white/80 ring-1 ring-white/10 ${box}`}>
        {symbol.slice(0, 2).toUpperCase()}
      </span>
    );
  }
  return (
    <img
      src={src}
      alt=""
      className={`shrink-0 object-cover ring-1 ring-white/10 ${box}`}
      onError={() => setFailed(true)}
    />
  );
}
