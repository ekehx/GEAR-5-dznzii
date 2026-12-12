import "server-only";
import type { RiskFlag, RiskLevel } from "./score";

type VerdictInput = {
  name: string;
  symbol: string;
  score: number;
  level: RiskLevel;
  flags: RiskFlag[];
};

const cache = new Map<string, { expires: number; value: string }>();

function template(input: VerdictInput): string {
  const loud = input.flags.find((flag) => flag.severity === "critical" || flag.severity === "high");
  const label = loud?.label;
  switch (input.level) {
    case "LOW":
      return `${input.name} screens low. Liquidity and trading look proportionate, and nothing in this pass looks extreme.`;
    case "MEDIUM":
      return label
        ? `${input.name} is a mixed read: ${label.toLowerCase()} is the main flag in this pass.`
        : `${input.name} is a mixed read. A few flags are worth a closer look.`;
    case "HIGH":
      return label
        ? `${input.name} screens high risk. ${label} is the loudest signal, and this is not a calm market.`
        : `${input.name} screens high risk. Liquidity and price behavior look unstable.`;
    case "EXTREME":
      return label
        ? `${input.name} screens extreme. ${label} dominates the read. This is not financial advice.`
        : `${input.name} screens extreme. Several hard flags stacked up. This is not financial advice.`;
  }
}

function oneSentence(text: string): string | null {
  const cleaned = text.replace(/[\r\n]+/g, " ").replace(/^["'\s]+|["'\s]+$/g, "").trim();
  if (!cleaned) return null;
  const sentence = cleaned.split(/(?<=[.!?])\s/)[0] ?? cleaned;
  return sentence.slice(0, 220);
}

export async function buildVerdict(input: VerdictInput): Promise<string> {
  const fallback = template(input);
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (!key) return fallback;

  const cacheKey = `${input.symbol}:${input.level}:${input.score}:${input.flags.map((flag) => flag.label).join("|")}`;
  const hit = cache.get(cacheKey);
  if (hit && hit.expires > Date.now()) return hit.value;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-5",
        max_tokens: 120,
        messages: [
          {
            role: "user",
            content: `Write one short sentence under 180 characters describing this Solana token's market-risk read. No quotes, no hashtags, no buy or sell advice, no claim that it is safe. Name: ${input.name}. Symbol: ${input.symbol}. Score: ${input.score}/100 where higher is riskier. Level: ${input.level}. Flags: ${input.flags.map((flag) => flag.label).join("; ") || "none"}.`,
          },
        ],
      }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) return fallback;
    const json = (await response.json()) as {
      content?: { type?: string; text?: string }[];
    };
    const text = json.content?.find((block) => block.type === "text")?.text;
    const sentence = text ? oneSentence(text) : null;
    const verdict = sentence ?? fallback;
    cache.set(cacheKey, { expires: Date.now() + 60_000, value: verdict });
    return verdict;
  } catch {
    return fallback;
  }
}
