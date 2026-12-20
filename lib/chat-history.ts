import type { MiniMint } from "@/lib/types";
import type { RiskLevel } from "@/lib/score";

const KEY = "gear5-chats";
const ACTIVE = "gear5-active-chat";
const LIMIT = 24;

export type AgentVerdict = {
  level: RiskLevel;
  summary: string;
  subject: { type: "token" | "wallet"; id: string };
};

export type AnswerMeta = {
  kind: "chat" | "analysis";
  verdict?: AgentVerdict;
  mints: MiniMint[];
};

export type ChatMessage = { role: "user" | "assistant"; content: string; meta?: AnswerMeta };

export type StoredChat = {
  id: string;
  title: string;
  updatedAt: number;
  messages: ChatMessage[];
};

export function chatTitle(messages: ChatMessage[]) {
  const first = messages.find((message) => message.role === "user")?.content.trim() ?? "New chat";
  return first.length > 48 ? `${first.slice(0, 47).trim()}…` : first;
}

export function loadChats(): StoredChat[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredChat[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((chat) => chat && typeof chat.id === "string" && Array.isArray(chat.messages))
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, LIMIT);
  } catch {
    return [];
  }
}

export function saveChats(chats: StoredChat[]) {
  const next = [...chats].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, LIMIT);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next.slice(0, 8)));
    } catch {
      /* storage full */
    }
  }
  return next;
}

export function loadActiveChatId() {
  try {
    return window.sessionStorage.getItem(ACTIVE);
  } catch {
    return null;
  }
}

export function saveActiveChatId(id: string | null) {
  try {
    if (id) window.sessionStorage.setItem(ACTIVE, id);
    else window.sessionStorage.removeItem(ACTIVE);
  } catch {
    /* ignore */
  }
}

export function newChatId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
