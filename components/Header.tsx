"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Scanner", short: "Scan" },
  { href: "/agent", label: "Ask GEAR-5", short: "Ask" },
  { href: "/#scan", label: "Wallet", short: "Wallet" },
];

export function Header() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 bg-[#05070D]/90 shadow-[inset_0_-1px_0_rgba(255,255,255,0.14)] backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:h-16 sm:px-5">
        <Link href="/" className="flex min-w-0 items-center gap-2.5">
          <span className="btn grid h-8 w-8 shrink-0 place-items-center rounded-xl text-[10px] font-semibold text-white">
            G5
          </span>
          <span className="truncate text-base font-semibold tracking-tight text-white sm:text-lg">GEAR-5</span>
        </Link>
        <nav className="flex items-center gap-0.5 sm:gap-2" aria-label="Primary">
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
                className={`rounded-full px-2.5 py-1.5 text-[13px] font-medium transition sm:px-3 sm:text-sm ${
                  active ? "bg-white/10 text-white" : "text-white/55 hover:text-white"
                }`}
              >
                <span className="sm:hidden">{link.short}</span>
                <span className="hidden sm:inline">{link.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
