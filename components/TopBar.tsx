import { PoweredByCoinGecko } from "@/components/PoweredByCoinGecko";

export function TopBar() {
  return (
    <div className="relative z-30 flex h-9 w-full items-center justify-center overflow-hidden border-b border-accent/70 bg-[#05060a]/80 px-4 backdrop-blur-md">
      <PoweredByCoinGecko
        size={20}
        className="whitespace-nowrap text-xs text-white/85 hover:text-white hover:drop-shadow-[0_0_10px_rgba(255,77,222,0.75)]"
      />
      <span className="absolute right-5 hidden items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-white/70 md:inline-flex">
        <span className="fx-live h-1.5 w-1.5 rounded-full bg-[#3DDC97]" aria-hidden="true" />
        Live
      </span>
    </div>
  );
}
