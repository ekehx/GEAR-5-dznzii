import { PoweredByCoinGecko } from "@/components/PoweredByCoinGecko";

export function TopBar() {
  return (
    <div className="relative z-30 flex min-h-9 w-full items-center justify-center overflow-hidden bg-[#05070D]/90 px-4 pt-[env(safe-area-inset-top)] shadow-[inset_0_-1px_0_rgba(255,255,255,0.16)] backdrop-blur-md">
      <PoweredByCoinGecko size={20} className="whitespace-nowrap py-2 text-xs text-white/85 hover:text-white" />
      <span className="absolute right-5 hidden items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-white/70 md:inline-flex">
        <span className="fx-live h-1.5 w-1.5 rounded-full bg-[#34D399]" aria-hidden="true" />
        Live
      </span>
    </div>
  );
}
