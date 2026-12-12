"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GlitchTitle } from "@/components/GlitchTitle";

const LINKS = [
  { href: "/", label: "Scanner" },
  { href: "/agent", label: "Ask GEAR-5" },
  { href: "/#scan", label: "Wallet" },
];

export function Header() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#05060a]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
        <Link href="/" className="flex items-center gap-3">
          <span className="fx-logo grid h-9 w-9 place-items-center rounded-xl bg-accent/10 text-[11px] font-semibold tracking-[0.14em] text-accent ring-1 ring-accent/40 shadow-glow">
            G5
          </span>
          <GlitchTitle variant="wordmark" className="font-display text-lg tracking-tight text-white" />
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Primary">
          {LINKS.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : link.href === "/#scan"
                  ? pathname.startsWith("/wallet")
                  : pathname.startsWith(link.href);
            return (
              <Link
                key={link.label}
                href={link.href}
                className={`rounded-full px-3 py-1.5 text-xs font-medium tracking-wide transition sm:text-sm ${
                  active ? "bg-white/10 text-white" : "text-white/55 hover:text-white"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
