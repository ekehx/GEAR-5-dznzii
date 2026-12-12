"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useEffects } from "@/components/effects";
import { PoweredByCoinGecko } from "@/components/PoweredByCoinGecko";
import { BreadlinesButton } from "@/components/BreadlinesButton";
import { SharePanel } from "@/components/SharePanel";
import { RiskBadge } from "@/components/RiskBadge";
import { TokenAvatar } from "@/components/TokenAvatar";
import type { AgentStep, MiniMint } from "@/lib/types";
import type { RiskLevel } from "@/lib/score";

const PROMPTS = [
  "What can you do?",
  "What is trending, and how risky is it?",
  "Autopsy this wallet",
];

const MINT_RE = /[1-9A-HJ-NP-Za-km-z]{32,44}/;
let bootstrappedQuery = "";

type AgentVerdict = {
  level: RiskLevel;
  summary: string;
  subject: { type: "token" | "wallet"; id: string };
};

type AnswerMeta = {
  kind: "chat" | "analysis";
  verdict?: AgentVerdict;
  mints: MiniMint[];
};

type ChatMessage = { role: "user" | "assistant"; content: string; meta?: AnswerMeta };

function shareFor(verdict: AgentVerdict) {
  const id = encodeURIComponent(verdict.subject.id);
  const origin = window.location.origin;
  if (verdict.subject.type === "wallet") {
    return {
      pageUrl: `${origin}/wallet/${id}`,
      imagePath: `/api/og/wallet/${id}`,
      filename: "gear-5-wallet.png",
    };
  }
  return {
    pageUrl: `${origin}/t/${id}`,
    imagePath: `/api/og/${id}`,
    filename: "gear-5-token.png",
  };
}

function AnswerBody({ text, cards, streaming }: { text: string; cards: MiniMint[]; streaming?: boolean }) {
  const known = useMemo(() => new Map(cards.map((card) => [card.mint, card])), [cards]);
  const parts = text.split(new RegExp(`(${MINT_RE.source})`, "g"));
  const mentioned = [...new Set(text.match(new RegExp(MINT_RE.source, "g")) ?? [])];

  return (
    <div>
      <div className="whitespace-pre-wrap text-base leading-relaxed text-white/85">
        {parts.map((part, index) => {
          if (index % 2 === 0) return <span key={index}>{part}</span>;
          return (
            <Link key={`${part}-${index}`} href={`/t/${part}`} className="font-mono text-accent underline-offset-4 hover:underline">
              {part.slice(0, 4)}…{part.slice(-4)}
            </Link>
          );
        })}
        {streaming ? <span className="fx-caret" aria-hidden /> : null}
      </div>
      {mentioned.length ? (
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {mentioned.map((mint) => {
            const card = known.get(mint);
            return (
              <li key={mint} className="glass rounded-2xl p-3">
                <Link href={`/t/${mint}`} className="flex items-center gap-3 transition hover:opacity-90">
                  <TokenAvatar src="/card.png" symbol={card?.symbol ?? mint} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-white">{card?.name ?? "Open report"}</span>
                    <span className="block truncate font-mono text-xs text-white/40">
                      {card?.symbol ?? mint.slice(0, 4)} · {mint.slice(0, 4)}…{mint.slice(-4)}
                    </span>
                  </span>
                  {card?.level ? <RiskBadge level={card.level} score={card.score ?? undefined} /> : null}
                </Link>
                <div className="mt-3">
                  <BreadlinesButton mint={mint} />
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

export function AgentChat() {
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [steps, setSteps] = useState<AgentStep[]>([]);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const { active } = useEffects();
  const askRef = useRef<(text: string) => Promise<void>>(async () => {});

  async function ask(text: string) {
    const content = text.trim();
    if (!content || pending) return;
    const nextMessages = [...messages, { role: "user" as const, content }];
    setMessages(nextMessages);
    setDraft("");
    setSteps([]);
    setAnswer("");
    setError(null);
    setPending(true);
    let meta: AnswerMeta = { kind: "chat", mints: [] };
    try {
      const response = await fetch("/api/agent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: nextMessages }),
      });
      if (!response.ok || !response.body) {
        const json = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(json?.error ?? "GEAR-5 could not answer that. Try again in a minute.");
        return;
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let built = "";
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        buffer += decoder.decode(chunk.value, { stream: true });
        const blocks = buffer.split("\n\n");
        buffer = blocks.pop() ?? "";
        for (const block of blocks) {
          const event = block.match(/^event: (.+)$/m)?.[1];
          const dataLine = block.match(/^data: (.+)$/m)?.[1];
          if (!event || !dataLine) continue;
          const data = JSON.parse(dataLine) as {
            text?: string;
            message?: string;
            kind?: "chat" | "analysis";
            verdict?: AgentVerdict | null;
            mints?: MiniMint[];
          } & AgentStep;
          if (event === "step") {
            setSteps((current) => [...current.filter((step) => step.id !== data.id), data]);
          } else if (event === "token" && data.text) {
            built += data.text;
            setAnswer(built);
          } else if (event === "done") {
            const verdict = data.kind === "analysis" ? data.verdict ?? undefined : undefined;
            meta = {
              kind: verdict ? "analysis" : "chat",
              verdict,
              mints: verdict ? data.mints ?? [] : [],
            };
          } else if (event === "error") {
            setError(data.message ?? "GEAR-5 could not finish that answer.");
          }
        }
      }
      if (built) {
        setMessages((current) => [...current, { role: "assistant", content: built, meta }]);
        setAnswer("");
      }
    } catch {
      setError("The connection dropped before GEAR-5 finished. Try again.");
    } finally {
      setPending(false);
    }
  }

  askRef.current = ask;

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q")?.trim() ?? "";
    if (!q || bootstrappedQuery === q) return;
    bootstrappedQuery = q;
    setDraft(q);
    void askRef.current(q);
  }, []);

  return (
    <div className="mx-auto max-w-3xl">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void ask(draft);
        }}
      >
        <label className="sr-only" htmlFor="question">
          Ask GEAR-5
        </label>
        <textarea
          id="question"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void ask(draft);
            }
          }}
          rows={4}
          placeholder="Ask about a token, a wallet, or what is trending"
          className="w-full resize-none rounded-3xl border border-white/15 bg-panel px-5 py-4 text-lg text-text outline-none transition placeholder:text-muted focus:border-ai/70 focus:shadow-glow-ai focus:ring-4 focus:ring-ai/20"
        />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => {
                setDraft(prompt);
                void ask(prompt);
              }}
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-left text-xs text-white/70 transition hover:border-ai/50 hover:text-white"
            >
              {prompt}
            </button>
          ))}
          <button
            type="submit"
            disabled={pending || !draft.trim()}
            className="ml-auto h-11 rounded-full bg-ai px-6 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
          >
            {pending ? "Working…" : "Ask"}
          </button>
        </div>
      </form>

      {messages.length ? (
        <div className="mt-8 space-y-3">
          {messages.map((message, index) =>
            message.role === "user" ? (
              <p key={`${message.role}-${index}`} className="ml-auto max-w-[90%] rounded-2xl bg-ai/15 px-4 py-3 text-sm leading-relaxed text-white">
                {message.content}
              </p>
            ) : (
              <div key={`${message.role}-${index}`} className={message.meta?.kind === "analysis" ? "glass rounded-3xl p-6" : "max-w-[90%] rounded-2xl bg-white/5 px-4 py-3"}>
                {message.meta?.kind === "analysis" && message.meta.verdict ? (
                  <div className="mb-4 flex items-center gap-3">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-ai">Answer</p>
                    <RiskBadge level={message.meta.verdict.level} />
                  </div>
                ) : null}
                <AnswerBody text={message.content} cards={message.meta?.mints ?? []} />
                {message.meta?.kind === "analysis" && message.meta.verdict ? (
                  <div className="mt-6">
                    <SharePanel
                      pageUrl={shareFor(message.meta.verdict).pageUrl}
                      imagePath={shareFor(message.meta.verdict).imagePath}
                      message={`GEAR-5: ${message.meta.verdict.level}. ${message.meta.verdict.summary}`}
                      filename={shareFor(message.meta.verdict).filename}
                    />
                  </div>
                ) : null}
                <div className={message.meta?.kind === "analysis" ? "mt-6" : "mt-4"}>
                  <PoweredByCoinGecko />
                </div>
              </div>
            ),
          )}
        </div>
      ) : null}

      {steps.length ? (
        <ol className="glass mt-6 space-y-3 rounded-3xl p-5" aria-live="polite">
          {steps.map((step) => (
            <motion.li
              key={step.id}
              className="flex gap-3"
              initial={active ? { opacity: 0, x: -12 } : false}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
            >
              {step.phase === "start" ? (
                <span className="mt-0.5 h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-white/20 border-t-ai" />
              ) : (
                <span
                  className={`fx-pop mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full text-[10px] ${
                    step.phase === "error" ? "bg-[#FB923C]/20 text-[#FB923C]" : "bg-[#34D399]/20 text-[#34D399]"
                  }`}
                >
                  {step.phase === "error" ? "!" : "✓"}
                </span>
              )}
              <div>
                <p className="text-sm text-white">{step.label}</p>
                {step.summary ? <p className="mt-0.5 text-xs text-white/45">{step.summary}</p> : null}
              </div>
            </motion.li>
          ))}
        </ol>
      ) : null}

      {error ? (
        <div className="glass mt-6 rounded-3xl border-[#FB923C]/30 p-5" role="alert">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#FB923C]">Attention</p>
          <p className="mt-2 text-base text-white/80">{error}</p>
        </div>
      ) : null}

      {answer ? (
        <section className="mt-6 max-w-[90%] rounded-2xl bg-white/5 px-4 py-3">
          <AnswerBody text={answer} cards={[]} streaming={pending} />
        </section>
      ) : null}
    </div>
  );
}
