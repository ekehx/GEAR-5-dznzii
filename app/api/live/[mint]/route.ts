import { addLiveListener } from "@/lib/cg-live";
import { assertMint, getSimpleTokenPrice, isCoinGeckoError } from "@/lib/coingecko";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

type Mode = "live" | "poll";

export async function GET(request: Request, context: { params: Promise<{ mint: string }> }) {
  const { mint: raw } = await context.params;
  let mint: string;
  try {
    mint = assertMint(raw);
  } catch (error) {
    const message = isCoinGeckoError(error) ? error.message : "That address is not a Solana mint.";
    return Response.json({ error: message }, { status: 400 });
  }

  const forcePoll =
    process.env.NODE_ENV !== "production" && new URL(request.url).searchParams.get("transport") === "poll";
  const encoder = new TextEncoder();
  let stop = () => {};

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const send = (event: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        } catch {
          closed = true;
        }
      };
      const shutdown = () => {
        if (closed) return;
        closed = true;
        stop();
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      };
      request.signal.addEventListener("abort", shutdown);

      const beginPoll = () => {
        send("status", { mode: "poll" satisfies Mode });
        const push = async () => {
          try {
            const spot = await getSimpleTokenPrice(mint);
            send("price", {
              price: spot.priceUsd,
              change24h: spot.change24hPct,
              marketCap: spot.marketCapUsd,
              volume: spot.volume24hUsd,
              timestamp: Math.floor(Date.now() / 1000),
              mode: "poll" satisfies Mode,
            });
          } catch {
            send("status", { mode: "poll" satisfies Mode });
          }
        };
        void push();
        const timer = setInterval(() => {
          void push();
        }, 10_000);
        stop = () => clearInterval(timer);
      };

      if (forcePoll) {
        beginPoll();
        return;
      }

      const remove = await addLiveListener(mint, (tick) => {
        send("price", { ...tick, mode: "live" satisfies Mode });
      });
      if (!remove) {
        beginPoll();
        return;
      }
      send("status", { mode: "live" satisfies Mode });
      const beat = setInterval(() => {
        if (!closed) {
          try {
            controller.enqueue(encoder.encode(`: ping\n\n`));
          } catch {
            closed = true;
          }
        }
      }, 15_000);
      stop = () => {
        clearInterval(beat);
        remove();
      };
    },
    cancel() {
      stop();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
