"use client";

import { useState } from "react";
import { breadlinesUrl } from "@/lib/breadlines";

const ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

function copyMint(mint: string) {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(mint);
  }
  const field = document.createElement("textarea");
  field.value = mint;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.left = "-9999px";
  document.body.appendChild(field);
  field.select();
  const ok = document.execCommand("copy");
  field.remove();
  if (!ok) throw new Error("copy");
  return Promise.resolve();
}

export function BreadlinesButton({ mint }: { mint: string }) {
  const [note, setNote] = useState<string | null>(null);
  if (!ADDRESS.test(mint)) return null;

  async function onClick() {
    try {
      await copyMint(mint);
    } catch {
      setNote("Could not copy the mint. It is still open on Breadlines.");
      window.open(breadlinesUrl(mint), "_blank", "noopener,noreferrer");
      return;
    }
    window.open(breadlinesUrl(mint), "_blank", "noopener,noreferrer");
    setNote("Mint copied. Paste it in the Coin tab on Breadlines.");
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => void onClick()}
        className="inline-flex h-11 items-center gap-2 rounded-full border border-accent/60 px-4 text-sm font-semibold text-accent transition hover:bg-accent/10"
      >
        <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M7 3.5h7.5L19 8v12.5H7z" />
          <path d="M14 3.5V8h5" />
          <path d="M10 12h6M10 15.5h6" />
        </svg>
        Generate receipt on Breadlines
      </button>
      {note ? <p className="mt-2 text-sm text-white/70">{note}</p> : null}
      <p className="mt-2 text-xs text-white/40">Breadlines is an independent third-party tool.</p>
    </div>
  );
}
