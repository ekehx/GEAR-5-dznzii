"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { TokenAvatar } from "@/components/TokenAvatar";
import { formatUsd } from "@/lib/format";

const ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

type Suggestion = {
  name: string;
  symbol: string;
  mint: string;
  imageUrl: string | null;
  liquidityUsd: number | null;
  volume24hUsd: number | null;
};

const queryCache = new Map<string, Suggestion[]>();

export function SearchBox() {
  const router = useRouter();
  const listId = useId();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<"scan" | "wallet" | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [empty, setEmpty] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [active, setActive] = useState(-1);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const query = value.trim();
    if (ADDRESS.test(query) || query.length < 3) {
      abortRef.current?.abort();
      setOpen(false);
      setLoading(false);
      setEmpty(false);
      setSuggestions([]);
      setActive(-1);
      return;
    }
    const cached = queryCache.get(query.toLowerCase());
    if (cached) {
      setSuggestions(cached);
      setEmpty(cached.length === 0);
      setOpen(true);
      setLoading(false);
      setActive(cached.length ? 0 : -1);
      return;
    }
    const timer = window.setTimeout(() => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      setOpen(true);
      setEmpty(false);
      fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal: controller.signal })
        .then(async (response) => {
          const json = (await response.json()) as { results?: Suggestion[] };
          if (!response.ok) throw new Error("search");
          return (json.results ?? []).slice(0, 6);
        })
        .then((rows) => {
          if (controller.signal.aborted) return;
          queryCache.set(query.toLowerCase(), rows);
          setSuggestions(rows);
          setEmpty(rows.length === 0);
          setActive(rows.length ? 0 : -1);
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === "AbortError") return;
          if (controller.signal.aborted) return;
          setSuggestions([]);
          setEmpty(true);
          setActive(-1);
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 250);
    return () => {
      window.clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [value]);

  function addressOrError(): string | null {
    const next = value.trim();
    if (!ADDRESS.test(next)) {
      setError("Enter a Solana address: base58, 32 to 44 characters.");
      return null;
    }
    setError(null);
    return next;
  }

  function openMint(mint: string) {
    setOpen(false);
    router.push(`/t/${mint}`);
  }

  async function onScan(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (open && active >= 0 && suggestions[active]) {
      openMint(suggestions[active].mint);
      return;
    }
    const address = addressOrError();
    if (!address) return;
    setPending("scan");
    try {
      const response = await fetch(`/api/resolve/${encodeURIComponent(address)}`);
      const json = (await response.json()) as { kind?: string; error?: string };
      if (!response.ok || (json.kind !== "token" && json.kind !== "wallet")) {
        setError(json.error ?? "Could not tell whether that address is a token or a wallet.");
        return;
      }
      router.push(json.kind === "token" ? `/t/${address}` : `/wallet/${address}`);
    } catch {
      setError("Could not reach GEAR-5. Check that the dev server is running.");
    } finally {
      setPending(null);
    }
  }

  function onWallet() {
    const address = addressOrError();
    if (!address) return;
    setPending("wallet");
    router.push(`/wallet/${address}`);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!open) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((current) => (suggestions.length ? (current + 1) % suggestions.length : -1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current) => (suggestions.length ? (current <= 0 ? suggestions.length - 1 : current - 1) : -1));
    } else if (event.key === "Enter" && active >= 0 && suggestions[active]) {
      event.preventDefault();
      openMint(suggestions[active].mint);
    }
  }

  return (
    <form onSubmit={onScan} className="w-full">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <label className="sr-only" htmlFor="mint">
            Token or wallet address
          </label>
          <input
            id="mint"
            name="mint"
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? `${listId}-opt-${active}` : undefined}
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              if (error) setError(null);
            }}
            onKeyDown={onKeyDown}
            placeholder="Paste a Solana token or wallet address"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            disabled={pending !== null}
            className="h-16 w-full rounded-2xl border border-white/15 bg-black/55 px-5 font-mono text-base text-white outline-none transition placeholder:text-white/30 focus:border-accent/70 focus:shadow-glow focus:ring-4 focus:ring-accent/15 disabled:opacity-60"
          />
          {open ? (
            <ul
              id={listId}
              role="listbox"
              className="absolute z-30 mt-2 max-h-80 w-full overflow-auto rounded-2xl border border-white/10 bg-panel p-1 shadow-glow"
            >
              {loading ? (
                <li className="space-y-2 p-2">
                  <div className="h-12 animate-pulse rounded-xl bg-white/5" />
                  <div className="h-12 animate-pulse rounded-xl bg-white/5" />
                </li>
              ) : empty ? (
                <li className="px-3 py-4 text-sm text-muted">No Solana tokens found</li>
              ) : (
                suggestions.map((row, index) => (
                  <li
                    key={row.mint}
                    id={`${listId}-opt-${index}`}
                    role="option"
                    aria-selected={index === active}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => openMint(row.mint)}
                    onMouseEnter={() => setActive(index)}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl px-2 py-2 ${index === active ? "bg-white/10" : ""}`}
                  >
                    <TokenAvatar src={row.imageUrl} symbol={row.symbol} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-white">{row.name}</span>
                        <span className="shrink-0 text-xs text-muted">{row.symbol}</span>
                        {row.liquidityUsd != null && row.liquidityUsd < 10_000 ? (
                          <span className="shrink-0 rounded-full border border-[#FBBF24]/40 px-1.5 py-0.5 text-[10px] text-[#FBBF24]">
                            Low liquidity
                          </span>
                        ) : null}
                      </span>
                      <span className="mt-0.5 flex gap-3 font-mono text-[11px] text-white/45">
                        <span>
                          {row.mint.slice(0, 4)}…{row.mint.slice(-4)}
                        </span>
                        <span>Liq {formatUsd(row.liquidityUsd)}</span>
                      </span>
                    </span>
                  </li>
                ))
              )}
            </ul>
          ) : null}
        </div>
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={pending !== null}
            className="h-16 shrink-0 rounded-2xl bg-accent px-8 text-base font-semibold text-[#05070D] transition hover:brightness-110 disabled:opacity-60"
          >
            {pending === "scan" ? "Checking…" : "Scan"}
          </button>
          <button
            type="button"
            onClick={onWallet}
            disabled={pending !== null}
            className="h-16 shrink-0 rounded-2xl border border-white/15 px-5 text-base font-semibold text-white transition hover:border-accent/60 hover:text-accent disabled:opacity-60"
          >
            Analyze wallet
          </button>
        </div>
      </div>
      {error ? (
        <p className="mt-3 text-sm text-[#FB923C]" role="status">
          {error}
        </p>
      ) : (
        <p className="mt-3 text-sm text-white/40">
          Scan scores a token from CoinGecko. If it is not a token, GEAR-5 opens a wallet autopsy. Analyze wallet goes straight to health.
        </p>
      )}
    </form>
  );
}
