import "server-only";

export type LiveTick = {
  price: number | null;
  change24h: number | null;
  marketCap: number | null;
  volume: number | null;
  timestamp: number | null;
};

type Listener = (tick: LiveTick) => void;

const STREAM_URL = "wss://stream.coingecko.com/v1";
const CHANNEL = JSON.stringify({ channel: "OnchainSimpleTokenPrice" });
const MAX_SUBS = 100;

function num(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function tickFrom(value: unknown): { mint: string; tick: LiveTick } | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  if (typeof row.message === "string") {
    try {
      return tickFrom(JSON.parse(row.message));
    } catch {
      return null;
    }
  }
  const mint = typeof row.ta === "string" ? row.ta : "";
  if (!mint || (row.c !== "G1" && row.p == null && row.price == null)) return null;
  return {
    mint,
    tick: {
      price: num(row.p ?? row.price),
      change24h: num(row.pp ?? row.price_change_24h),
      marketCap: num(row.m ?? row.market_cap),
      volume: num(row.v ?? row.volume_24h),
      timestamp: num(row.t ?? row.timestamp),
    },
  };
}

class PriceHub {
  private socket: WebSocket | null = null;
  private listeners = new Map<string, Set<Listener>>();
  private opening: Promise<boolean> | null = null;

  async add(mint: string, listener: Listener): Promise<(() => void) | null> {
    if (!this.listeners.has(mint) && this.listeners.size >= MAX_SUBS) return null;
    const connected = await this.ensure();
    if (!connected) return null;
    let bucket = this.listeners.get(mint);
    const created = !bucket;
    if (!bucket) {
      bucket = new Set();
      this.listeners.set(mint, bucket);
    }
    bucket.add(listener);
    if (created) this.sync();
    return () => this.remove(mint, listener);
  }

  private remove(mint: string, listener: Listener) {
    const bucket = this.listeners.get(mint);
    if (!bucket) return;
    bucket.delete(listener);
    if (bucket.size > 0) return;
    this.listeners.delete(mint);
    if (this.listeners.size === 0) {
      this.close();
      return;
    }
    this.sync();
  }

  private ensure(): Promise<boolean> {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) return Promise.resolve(true);
    if (this.opening) return this.opening;
    this.opening = this.connect().finally(() => {
      this.opening = null;
    });
    return this.opening;
  }

  private connect(): Promise<boolean> {
    const key = process.env.COINGECKO_API_KEY?.trim();
    if (!key) return Promise.resolve(false);
    return new Promise((resolve) => {
      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        resolve(ok);
      };
      let socket: WebSocket;
      try {
        const Socket = WebSocket as unknown as new (
          url: string,
          options: { headers: Record<string, string> },
        ) => WebSocket;
        socket = new Socket(STREAM_URL, { headers: { "x-cg-pro-api-key": key } });
      } catch {
        finish(false);
        return;
      }
      this.socket = socket;
      const timer = setTimeout(() => {
        finish(false);
        this.close();
      }, 8_000);
      socket.addEventListener("open", () => {
        socket.send(JSON.stringify({ command: "subscribe", identifier: CHANNEL }));
      });
      socket.addEventListener("message", (event) => {
        const raw = typeof event.data === "string" ? event.data : "";
        let parsed: unknown;
        try {
          parsed = JSON.parse(raw);
        } catch {
          return;
        }
        const record = parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
        if (record?.type === "confirm_subscription") {
          clearTimeout(timer);
          this.sync();
          finish(true);
          return;
        }
        const found = tickFrom(parsed);
        if (!found) return;
        const bucket = this.listeners.get(found.mint);
        if (!bucket) return;
        for (const listener of bucket) listener(found.tick);
      });
      const drop = () => {
        clearTimeout(timer);
        if (this.socket === socket) this.socket = null;
        finish(false);
        if (this.listeners.size > 0) {
          setTimeout(() => {
            void this.ensure();
          }, 1_500);
        }
      };
      socket.addEventListener("error", drop);
      socket.addEventListener("close", drop);
    });
  }

  private sync() {
    const socket = this.socket;
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
    const tokens = [...this.listeners.keys()].map((mint) => `solana:${mint}`);
    socket.send(
      JSON.stringify({
        command: "message",
        identifier: CHANNEL,
        data: JSON.stringify({ "network_id:token_addresses": tokens, action: "set_tokens" }),
      }),
    );
  }

  private close() {
    const socket = this.socket;
    this.socket = null;
    if (!socket) return;
    try {
      socket.close();
    } catch {
      /* already closed */
    }
  }
}

const hub = new PriceHub();

export function addLiveListener(mint: string, listener: Listener): Promise<(() => void) | null> {
  return hub.add(mint, listener);
}
