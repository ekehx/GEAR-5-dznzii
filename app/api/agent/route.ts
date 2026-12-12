import { runAgent } from "@/lib/agent";
import { assertLlmConfigured, isLlmError } from "@/lib/llm";
import { presentError } from "@/lib/messages";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "local";
  return request.headers.get("x-real-ip") ?? "local";
}

function parseMessages(body: unknown): { role: "user" | "assistant"; content: string }[] {
  if (!body || typeof body !== "object" || !("messages" in body)) {
    throw new Error("Send JSON with a messages array.");
  }
  const raw = (body as { messages?: unknown }).messages;
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error("Ask a question to start.");
  }
  const messages: { role: "user" | "assistant"; content: string }[] = [];
  for (const item of raw.slice(-12)) {
    if (!item || typeof item !== "object") continue;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") continue;
    const text = content.trim().slice(0, 4000);
    if (!text) continue;
    messages.push({ role, content: text });
  }
  if (!messages.length || messages[messages.length - 1]?.role !== "user") {
    throw new Error("Ask a question to start.");
  }
  return messages;
}

export async function POST(request: Request) {
  const limited = rateLimit(clientIp(request));
  if (!limited.ok) {
    return Response.json({ error: limited.message }, { status: 429 });
  }

  let messages: { role: "user" | "assistant"; content: string }[];
  try {
    assertLlmConfigured();
    messages = parseMessages(await request.json());
  } catch (error) {
    if (isLlmError(error)) {
      return Response.json({ error: error.message, title: presentError(error).title }, { status: error.status });
    }
    const message = error instanceof Error ? error.message : "Send JSON with a messages array.";
    return Response.json({ error: message }, { status: 400 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };
      try {
        const result = await runAgent(messages, {
          onStep: (step) => send("step", step),
          onToken: (text) => send("token", { text }),
        });
        send("done", {
          kind: result.kind,
          verdict: result.verdict ?? null,
          mints: result.mints,
          attribution: result.attribution,
        });
      } catch (error) {
        const problem = presentError(error);
        const message =
          isLlmError(error) || error instanceof Error && /^(Ask a question|Send JSON)/.test(error.message)
            ? error.message
            : problem.message;
        send("error", { message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
    },
  });
}
