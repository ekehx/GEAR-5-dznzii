"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function SearchBox() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<"scan" | "wallet" | null>(null);

  function addressOrError(): string | null {
    const next = value.trim();
    if (!ADDRESS.test(next)) {
      setError("Enter a Solana address: base58, 32 to 44 characters.");
      return null;
    }
    setError(null);
    return next;
  }

  async function onScan(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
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

  return (
    <form onSubmit={onScan} className="w-full">
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="sr-only" htmlFor="mint">
          Token or wallet address
        </label>
        <input
          id="mint"
          name="mint"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            if (error) setError(null);
          }}
          placeholder="Paste a Solana token or wallet address"
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          disabled={pending !== null}
          className="h-16 w-full rounded-2xl border border-white/15 bg-black/55 px-5 font-mono text-base text-white outline-none transition placeholder:text-white/30 focus:border-accent/70 focus:shadow-glow focus:ring-4 focus:ring-accent/15 disabled:opacity-60"
        />
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={pending !== null}
            className="h-16 shrink-0 rounded-2xl bg-accent px-8 text-base font-semibold text-[#14030C] transition hover:brightness-110 disabled:opacity-60"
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
        <p className="mt-3 text-sm text-[#FF8A3D]" role="status">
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
