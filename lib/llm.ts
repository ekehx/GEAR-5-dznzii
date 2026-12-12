import "server-only";

export type ProviderName = "anthropic" | "xai" | "gemini";

export class LlmError extends Error {
  readonly status: number;
  readonly code: "missing_key" | "config" | "upstream" | "empty";

  constructor(message: string, status: number, code: LlmError["code"]) {
    super(message);
    this.name = "LlmError";
    this.status = status;
    this.code = code;
  }
}

export function isLlmError(error: unknown): error is LlmError {
  return error instanceof LlmError;
}

export type ToolDef = {
  name: string;
  description: string;
  parameters: {
    type: "object";
    properties: Record<string, unknown>;
    required?: string[];
    additionalProperties: false;
  };
};

export type ToolCall = {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  extra?: unknown;
};

export type ChatMessage =
  | { role: "system"; content: string }
  | { role: "user"; content: string }
  | { role: "assistant"; content: string; toolCalls?: ToolCall[] }
  | { role: "tool"; toolCallId: string; name: string; content: string };

export type LlmTurn = {
  text: string;
  toolCalls: ToolCall[];
};

export function activeProvider(): ProviderName {
  const raw = process.env.LLM_PROVIDER?.trim().toLowerCase();
  if (!raw || raw === "anthropic") return "anthropic";
  if (raw === "xai") return "xai";
  if (raw === "gemini") return "gemini";
  throw new LlmError("LLM_PROVIDER must be anthropic, xai or gemini.", 500, "config");
}

function modelFor(provider: ProviderName): string {
  const custom = process.env.LLM_MODEL?.trim();
  if (custom) return custom;
  if (provider === "gemini") return "gemini-2.5-flash";
  return provider === "xai" ? "grok-4" : "claude-sonnet-4-5";
}

export function assertLlmConfigured(): void {
  keyFor(activeProvider());
}

function keyFor(provider: ProviderName): string {
  const name = provider === "xai" ? "XAI_API_KEY" : provider === "gemini" ? "GEMINI_API_KEY" : "ANTHROPIC_API_KEY";
  const key = process.env[name]?.trim();
  if (!key) {
    throw new LlmError(
      `${name} is not set. Add it to .env.local to use Ask GEAR-5 and wallet autopsies.`,
      503,
      "missing_key",
    );
  }
  return key;
}

function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return value as Record<string, unknown>;
}

function parseArgs(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) return value as Record<string, unknown>;
  if (typeof value !== "string" || !value.trim()) return {};
  try {
    return asRecord(JSON.parse(value));
  } catch {
    return {};
  }
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new LlmError("The model provider returned a response that could not be read.", 502, "upstream");
  }
}

function rejectStatus(status: number): never {
  if (status === 401 || status === 403) {
    throw new LlmError("The model provider rejected the API key. Check the key in .env.local.", 502, "upstream");
  }
  if (status === 429) {
    throw new LlmError("The model provider rate-limited this request. Wait a moment and try again.", 429, "upstream");
  }
  throw new LlmError("The model provider returned an error. Try again in a minute.", 502, "upstream");
}

function toAnthropic(messages: ChatMessage[]): { system: string; messages: unknown[] } {
  const system = messages
    .filter((message) => message.role === "system")
    .map((message) => message.content)
    .join("\n\n");
  const out: { role: string; content: unknown }[] = [];
  for (const message of messages) {
    if (message.role === "system") continue;
    if (message.role === "user") {
      out.push({ role: "user", content: message.content });
      continue;
    }
    if (message.role === "assistant") {
      const content: unknown[] = [];
      if (message.content.trim()) content.push({ type: "text", text: message.content });
      for (const call of message.toolCalls ?? []) {
        content.push({ type: "tool_use", id: call.id, name: call.name, input: call.arguments });
      }
      if (!content.length) content.push({ type: "text", text: "" });
      out.push({ role: "assistant", content });
      continue;
    }
    const block = { type: "tool_result", tool_use_id: message.toolCallId, content: message.content };
    const last = out[out.length - 1];
    if (last?.role === "user" && Array.isArray(last.content)) {
      last.content.push(block);
    } else {
      out.push({ role: "user", content: [block] });
    }
  }
  return { system, messages: out };
}

function fromAnthropic(payload: unknown): LlmTurn {
  const content = (payload as { content?: unknown }).content;
  if (!Array.isArray(content)) {
    throw new LlmError("The model provider returned an unexpected response.", 502, "upstream");
  }
  const texts: string[] = [];
  const toolCalls: ToolCall[] = [];
  for (const block of content) {
    const row = asRecord(block);
    if (row.type === "text" && typeof row.text === "string") texts.push(row.text);
    if (row.type === "tool_use" && typeof row.name === "string" && typeof row.id === "string") {
      toolCalls.push({ id: row.id, name: row.name, arguments: asRecord(row.input) });
    }
  }
  return { text: texts.join("\n").trim(), toolCalls };
}

function toXai(messages: ChatMessage[], withName = false): unknown[] {
  const out: unknown[] = [];
  for (const message of messages) {
    if (message.role === "system" || message.role === "user") {
      out.push({ role: message.role, content: message.content });
      continue;
    }
    if (message.role === "assistant") {
      out.push({
        role: "assistant",
        content: message.content || null,
        tool_calls: message.toolCalls?.length
          ? message.toolCalls.map((call) => ({
              id: call.id,
              type: "function",
              function: { name: call.name, arguments: JSON.stringify(call.arguments) },
              extra_content: call.extra,
            }))
          : undefined,
      });
      continue;
    }
    out.push(
      withName
        ? { role: "tool", tool_call_id: message.toolCallId, name: message.name, content: message.content }
        : { role: "tool", tool_call_id: message.toolCallId, content: message.content },
    );
  }
  return out;
}

function fromXai(payload: unknown): LlmTurn {
  const choice = (payload as { choices?: { message?: unknown }[] }).choices?.[0]?.message;
  const message = asRecord(choice);
  const text = typeof message.content === "string" ? message.content.trim() : "";
  const calls = Array.isArray(message.tool_calls) ? message.tool_calls : [];
  const toolCalls: ToolCall[] = [];
  for (const call of calls) {
    const row = asRecord(call);
    const fn = asRecord(row.function);
    if (typeof fn.name !== "string") continue;
    const callId = typeof row.id === "string" && row.id ? row.id : "call_" + toolCalls.length + "_" + Math.random().toString(36).slice(2, 10);
    toolCalls.push({ id: callId, name: fn.name, arguments: parseArgs(fn.arguments), extra: row.extra_content });
  }
  return { text, toolCalls };
}

export async function completeTurn(messages: ChatMessage[], tools: ToolDef[], maxTokens = 900): Promise<LlmTurn> {
  const provider = activeProvider();
  const key = keyFor(provider);
  const model = modelFor(provider);

  if (provider === "anthropic") {
    const converted = toAnthropic(messages);
    let response: Response;
    try {
      response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": key,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model,
          max_tokens: maxTokens,
          system: converted.system,
          tools: tools.length
            ? tools.map((tool) => ({
                name: tool.name,
                description: tool.description,
                input_schema: tool.parameters,
              }))
            : undefined,
          messages: converted.messages,
        }),
        signal: AbortSignal.timeout(40_000),
      });
    } catch {
      throw new LlmError("Could not reach the model provider. Check the connection and try again.", 502, "upstream");
    }
    if (!response.ok) rejectStatus(response.status);
    return fromAnthropic(await readJson(response));
  }

  let response: Response;
  try {
    response = await fetch(
      provider === "gemini"
        ? "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
        : "https://api.x.ai/v1/chat/completions",
      {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: maxTokens,
        messages: toXai(messages, provider === "gemini"),
        tools: tools.length
          ? tools.map((tool) => ({
              type: "function",
              function: {
                name: tool.name,
                description: tool.description,
                parameters: tool.parameters,
              },
            }))
          : undefined,
        tool_choice: tools.length ? "auto" : undefined,
      }),
      signal: AbortSignal.timeout(40_000),
    });
  } catch {
    throw new LlmError("Could not reach the model provider. Check the connection and try again.", 502, "upstream");
  }
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error("[llm]", provider, model, response.status, detail.slice(0, 600));
    rejectStatus(response.status);
  }
  return fromXai(await readJson(response));
}

export async function completeText(system: string, user: string, maxTokens = 700): Promise<string> {
  const turn = await completeTurn(
    [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    [],
    maxTokens,
  );
  if (!turn.text.trim()) {
    throw new LlmError("The model returned an empty answer. Try again in a minute.", 502, "empty");
  }
  return turn.text.trim();
}
