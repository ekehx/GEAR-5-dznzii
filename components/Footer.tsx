"use client";

import { usePathname } from "next/navigation";
import { EffectsToggle } from "./EffectsToggle";
import { PoweredByCoinGecko } from "./PoweredByCoinGecko";

export function Footer() {
  const pathname = usePathname();
  const compact = pathname.startsWith("/agent");

  if (compact) {
    return (
      <footer className="relative z-30 bg-[#05070D] pb-[env(safe-area-inset-bottom)] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2 pl-14 sm:px-5 sm:pl-5">
          <PoweredByCoinGecko geckoTerminal size={14} className="text-[11px]" />
          <EffectsToggle />
        </div>
      </footer>
    );
  }

  return (
    <footer className="relative z-30 mt-auto bg-[#05070D] pb-[env(safe-area-inset-bottom)] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-display text-lg text-white">GEAR-5</p>
          <p className="mt-1 text-sm text-white/50">Solana token & wallet security intelligence</p>
          <p className="mt-1 text-sm text-white/50">Not financial advice.</p>
        </div>
        <div className="flex flex-col items-start gap-3 sm:items-end">
          <PoweredByCoinGecko geckoTerminal />
          <EffectsToggle />
        </div>
      </div>
    </footer>
  );
}
