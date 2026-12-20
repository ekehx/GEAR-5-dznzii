"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useEffects } from "@/components/effects";
import { PoweredByCoinGecko } from "@/components/PoweredByCoinGecko";
import { GeneratedCoinCard } from "@/components/GeneratedCoinCard";
import { SharePanel } from "@/components/SharePanel";
import { RiskBadge } from "@/components/RiskBadge";
import {
  chatTitle,
  loadActiveChatId,
  loadChats,
  newChatId,
  saveActiveChatId,
  saveChats,
  type AgentVerdict,
  type AnswerMeta,
  type ChatMessage,
  type StoredChat,
} from "@/lib/chat-history";
import type { AgentStep, MiniMint } from "@/lib/types";

const LORE_PROMPT = "What's the lore behind this coin?";
const LORE_STEM = "What's the lore behind ";
const PROMPTS = [LORE_PROMPT, "What can you do?", "Autopsy this wallet"];

function loreNeedsCoin(value: string) {
  return /^what'?s the lore behind(?:\s+this coin)?\s*\??$/i.test(value.trim());
}

const MINT_RE = /[1-9A-HJ-NP-Za-km-z]{32,44}/;
let bootstrappedQuery = "";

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
  const mentioned = [
    ...new Set([
      ...cards.map((card) => card.mint),
      ...(text.match(new RegExp(MINT_RE.source, "g")) ?? []),
    ]),
  ];

  return (
    <div>
      <div className="whitespace-pre-wrap text-[15px] leading-7 text-white/90">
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
        <ul className="mt-5 grid gap-4">
          {mentioned.map((mint) => (
            <li key={mint}>
              <GeneratedCoinCard mint={mint} fallback={known.get(mint)} />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function upsertChat(chats: StoredChat[], chat: StoredChat) {
  return saveChats([chat, ...chats.filter((item) => item.id !== chat.id)]);
}

export function AgentChat() {
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [steps, setSteps] = useState<AgentStep[]>([]);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [coinHint, setCoinHint] = useState<string | null>(null);
  const [chats, setChats] = useState<StoredChat[]>([]);
  const [chatId, setChatId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const questionRef = useRef<HTMLTextAreaElement>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  const { active } = useEffects();
  const askRef = useRef<(text: string) => Promise<void>>(async () => {});
  const chatIdRef = useRef<string | null>(null);
  const chatsRef = useRef<StoredChat[]>([]);
  const messagesRef = useRef<ChatMessage[]>([]);

  chatIdRef.current = chatId;
  chatsRef.current = chats;
  messagesRef.current = messages;

  function remember(nextMessages: ChatMessage[], id = chatIdRef.current) {
    if (!id || nextMessages.length === 0) return;
    const chat: StoredChat = {
      id,
      title: chatTitle(nextMessages),
      updatedAt: Date.now(),
      messages: nextMessages,
    };
    const next = upsertChat(chatsRef.current, chat);
    chatsRef.current = next;
    setChats(next);
    saveActiveChatId(id);
  }

  function startChat() {
    const id = newChatId();
    setChatId(id);
    chatIdRef.current = id;
    setMessages([]);
    messagesRef.current = [];
    setSteps([]);
    setAnswer("");
    setError(null);
    setDraft("");
    setCoinHint(null);
    setHistoryOpen(false);
    saveActiveChatId(id);
    requestAnimationFrame(() => questionRef.current?.focus());
    return id;
  }

  function openChat(chat: StoredChat) {
    if (pending) return;
    setChatId(chat.id);
    chatIdRef.current = chat.id;
    setMessages(chat.messages);
    messagesRef.current = chat.messages;
    setSteps([]);
    setAnswer("");
    setError(null);
    setDraft("");
    setCoinHint(null);
    setHistoryOpen(false);
    saveActiveChatId(chat.id);
    stickToBottom.current = true;
  }

  function removeChat(id: string) {
    const next = saveChats(chatsRef.current.filter((chat) => chat.id !== id));
    chatsRef.current = next;
    setChats(next);
    if (chatIdRef.current === id) startChat();
  }

  async function ask(text: string) {
    const content = text.trim();
    if (!content || pending) return;
    if (loreNeedsCoin(content)) {
      setDraft(LORE_STEM);
      setCoinHint("Add which coin, then ask.");
      requestAnimationFrame(() => {
        const box = questionRef.current;
        if (!box) return;
        box.focus();
        box.setSelectionRange(LORE_STEM.length, LORE_STEM.length);
      });
      return;
    }
    const id = chatIdRef.current ?? startChat();
    setCoinHint(null);
    const nextMessages = [...messagesRef.current, { role: "user" as const, content }];
    setMessages(nextMessages);
    messagesRef.current = nextMessages;
    remember(nextMessages, id);
    setDraft("");
    setSteps([]);
    setAnswer("");
    setError(null);
    setPending(true);
    stickToBottom.current = true;
    let meta: AnswerMeta = { kind: "chat", mints: [] };
    try {
      const response = await fetch("/api/agent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: nextMessages }),
      });
      if (!response.ok || !response.body) {
        const json = (await response.json().catch(() => null)) as { error?: string } | null;
        if (chatIdRef.current === id) setError(json?.error ?? "GEAR-5 could not answer that. Try again in a minute.");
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
          const viewing = chatIdRef.current === id;
          if (event === "step" && viewing) {
            setSteps((current) => [...current.filter((step) => step.id !== data.id), data]);
          } else if (event === "token" && data.text) {
            built += data.text;
            if (viewing) setAnswer(built);
          } else if (event === "done") {
            const verdict = data.kind === "analysis" ? data.verdict ?? undefined : undefined;
            meta = {
              kind: verdict ? "analysis" : "chat",
              verdict,
              mints: verdict ? data.mints ?? [] : [],
            };
          } else if (event === "error" && viewing) {
            setError(data.message ?? "GEAR-5 could not finish that answer.");
          }
        }
      }
      if (built) {
        const base = chatIdRef.current === id ? messagesRef.current : nextMessages;
        const finished = [...base, { role: "assistant" as const, content: built, meta }];
        remember(finished, id);
        if (chatIdRef.current === id) {
          setMessages(finished);
          messagesRef.current = finished;
          setAnswer("");
        }
      }
    } catch {
      if (chatIdRef.current === id) setError("The connection dropped before GEAR-5 finished. Try again.");
    } finally {
      if (chatIdRef.current === id) setPending(false);
    }
  }

  askRef.current = ask;

  useEffect(() => {
    const stored = loadChats();
    setChats(stored);
    chatsRef.current = stored;
    const q = new URLSearchParams(window.location.search).get("q")?.trim() ?? "";
    if (q && bootstrappedQuery !== q) {
      bootstrappedQuery = q;
      const id = newChatId();
      setChatId(id);
      chatIdRef.current = id;
      saveActiveChatId(id);
      setReady(true);
      if (loreNeedsCoin(q)) {
        setDraft(LORE_STEM);
        setCoinHint("Add which coin, then ask.");
        return;
      }
      setDraft(q);
      void askRef.current(q);
      return;
    }
    const activeId = loadActiveChatId();
    const activeChat = stored.find((chat) => chat.id === activeId) ?? null;
    if (activeChat) {
      setChatId(activeChat.id);
      chatIdRef.current = activeChat.id;
      setMessages(activeChat.messages);
      messagesRef.current = activeChat.messages;
    } else {
      const id = newChatId();
      setChatId(id);
      chatIdRef.current = id;
      saveActiveChatId(id);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    const thread = threadRef.current;
    if (!thread || !stickToBottom.current) return;
    thread.scrollTop = thread.scrollHeight;
  }, [messages, steps, answer, error, pending]);

  const empty = ready && messages.length === 0 && !pending && !answer;

  return (
    <div className="flex h-full min-h-0">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-white/10 bg-black/20 md:flex">
        <div className="p-3">
          <button type="button" onClick={startChat} className="btn h-10 w-full rounded-full text-sm">
            New chat
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          <p className="px-2 pb-2 text-[11px] uppercase tracking-[0.18em] text-white/35">Recent</p>
          {chats.length === 0 ? (
            <p className="px-2 text-sm text-white/40">Chats you start show up here.</p>
          ) : (
            <ul className="space-y-1">
              {chats.map((chat) => (
                <li key={chat.id}>
                  <div className={`group flex items-center rounded-xl ${chat.id === chatId ? "bg-white/10" : "hover:bg-white/5"}`}>
                    <button
                      type="button"
                      onClick={() => openChat(chat)}
                      className="min-w-0 flex-1 truncate px-3 py-2 text-left text-sm text-white/80"
                      title={chat.title}
                    >
                      {chat.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeChat(chat.id)}
                      className="mr-1 grid h-7 w-7 shrink-0 place-items-center rounded-full text-white/40 opacity-0 hover:bg-white/10 hover:text-white group-hover:opacity-100 group-focus-within:opacity-100"
                      aria-label={`Delete ${chat.title}`}
                    >
                      ×
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3 py-2 md:hidden">
          <button type="button" onClick={() => setHistoryOpen(true)} className="rounded-full bg-white/5 px-3 py-1.5 text-sm text-white/80">
            Recent chats
          </button>
          <button type="button" onClick={startChat} className="rounded-full bg-white/5 px-3 py-1.5 text-sm text-white/80">
            New chat
          </button>
        </div>

        <div
          ref={threadRef}
          className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6"
          onScroll={(event) => {
            const thread = event.currentTarget;
            stickToBottom.current = thread.scrollHeight - thread.scrollTop - thread.clientHeight < 80;
          }}
        >
          {empty ? (
            <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center text-center">
              <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Ask GEAR-5</h1>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-white/55 sm:text-base">
                Ask about a token or a wallet. GEAR-5 answers in plain text, and gives a verdict only after it looks one up. Not financial advice.
              </p>
            </div>
          ) : (
            <div className="mx-auto flex max-w-3xl flex-col gap-6">
              {messages.map((message, index) =>
                message.role === "user" ? (
                  <p key={`${message.role}-${index}`} className="ml-auto max-w-[85%] rounded-3xl bg-white/10 px-4 py-2.5 text-[15px] leading-relaxed text-white">
                    {message.content}
                  </p>
                ) : (
                  <div key={`${message.role}-${index}`} className="flex gap-3">
                    <span className="btn mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-[10px] font-semibold">G5</span>
                    <div className="min-w-0 flex-1">
                      {message.meta?.kind === "analysis" && message.meta.verdict ? (
                        <div className="mb-3 flex items-center gap-3">
                          <RiskBadge level={message.meta.verdict.level} />
                        </div>
                      ) : null}
                      <AnswerBody text={message.content} cards={message.meta?.mints ?? []} />
                      {message.meta?.kind === "analysis" && message.meta.verdict ? (
                        <div className="mt-5">
                          <SharePanel
                            pageUrl={shareFor(message.meta.verdict).pageUrl}
                            imagePath={shareFor(message.meta.verdict).imagePath}
                            message={`GEAR-5: ${message.meta.verdict.level}. ${message.meta.verdict.summary}`}
                            filename={shareFor(message.meta.verdict).filename}
                          />
                        </div>
                      ) : null}
                      <div className="mt-4">
                        <PoweredByCoinGecko />
                      </div>
                    </div>
                  </div>
                ),
              )}

              {steps.length ? (
                <ol className="space-y-3" aria-live="polite">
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
                <div className="rounded-2xl bg-[#FB923C]/10 px-4 py-3" role="alert">
                  <p className="text-sm text-white/80">{error}</p>
                </div>
              ) : null}

              {answer ? (
                <div className="flex gap-3">
                  <span className="btn mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-[10px] font-semibold">G5</span>
                  <div className="min-w-0 flex-1">
                    <AnswerBody text={answer} cards={[]} streaming={pending} />
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>

        <form
          className="border-t border-white/10 px-3 py-3 sm:px-6"
          onSubmit={(event) => {
            event.preventDefault();
            void ask(draft);
          }}
        >
          <div className="mx-auto max-w-3xl">
            {empty ? (
              <div className="mb-3 flex flex-wrap justify-center gap-2">
                {PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => {
                      if (loreNeedsCoin(prompt)) {
                        setDraft(LORE_STEM);
                        setCoinHint("Add which coin, then ask.");
                        requestAnimationFrame(() => {
                          const box = questionRef.current;
                          if (!box) return;
                          box.focus();
                          box.setSelectionRange(LORE_STEM.length, LORE_STEM.length);
                        });
                        return;
                      }
                      setCoinHint(null);
                      setDraft(prompt);
                      void ask(prompt);
                    }}
                    className="rounded-full bg-white/5 px-3 py-1.5 text-left text-xs text-white/70 transition hover:bg-white/10 hover:text-white"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            ) : null}
            <label className="sr-only" htmlFor="question">
              Ask GEAR-5
            </label>
            <div className="field flex items-end gap-2 rounded-[28px] px-3 py-2 sm:px-4">
              <textarea
                id="question"
                ref={questionRef}
                value={draft}
                onChange={(event) => {
                  setDraft(event.target.value);
                  if (coinHint) setCoinHint(null);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void ask(draft);
                  }
                }}
                rows={1}
                placeholder="Ask about a token or wallet"
                className="max-h-36 min-h-10 flex-1 resize-none bg-transparent py-2 text-base text-text outline-none placeholder:text-muted"
              />
              <button
                type="submit"
                disabled={pending || !draft.trim()}
                className="btn mb-0.5 h-10 shrink-0 rounded-full px-4 text-sm disabled:opacity-50"
              >
                {pending ? "…" : "Ask"}
              </button>
            </div>
            {coinHint ? <p className="mt-2 text-sm text-white/70">{coinHint}</p> : null}
            <p className="mt-2 text-center text-[11px] text-white/35">Not financial advice.</p>
          </div>
        </form>
      </section>

      {historyOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button type="button" className="absolute inset-0 bg-black/60" aria-label="Close recent chats" onClick={() => setHistoryOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[min(20rem,86vw)] flex-col bg-[#07080c] shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3">
              <p className="text-sm font-medium text-white">Recent chats</p>
              <button type="button" onClick={() => setHistoryOpen(false)} className="rounded-full px-2 py-1 text-sm text-white/60">
                Close
              </button>
            </div>
            <div className="px-3 pb-3">
              <button type="button" onClick={startChat} className="btn h-10 w-full rounded-full text-sm">
                New chat
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
              {chats.length === 0 ? (
                <p className="px-2 text-sm text-white/40">Chats you start show up here.</p>
              ) : (
                <ul className="space-y-1">
                  {chats.map((chat) => (
                    <li key={chat.id}>
                      <button
                        type="button"
                        onClick={() => openChat(chat)}
                        className={`w-full truncate rounded-xl px-3 py-2.5 text-left text-sm ${
                          chat.id === chatId ? "bg-white/10 text-white" : "text-white/75"
                        }`}
                      >
                        {chat.title}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
