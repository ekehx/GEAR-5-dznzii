import { NextRequest, NextResponse } from "next/server";

type Rule = { limit: number; windowMs: number };

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

// Specific rules by path prefix. Anything else under /api uses DEFAULT.
const SPECIFIC: { prefix: string; rules: Rule[] }[] = [
  { prefix: "/api/agent", rules: [{ limit: 8, windowMs: 10 * MIN }, { limit: 40, windowMs: DAY }] },
  { prefix: "/api/wallet", rules: [{ limit: 10, windowMs: HOUR }] },
  { prefix: "/api/live", rules: [{ limit: 6, windowMs: 10 * MIN }] },
  { prefix: "/api/og", rules: [{ limit: 60, windowMs: 10 * MIN }] },
];
const DEFAULT: Rule[] = [{ limit: 60, windowMs: 10 * MIN }];

// In-memory counters. They are per server instance, so this slows abuse
// but does not fully stop it on Vercel. The xAI spend cap is the real backstop.
const hits = new Map<string, number[]>();

function clientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd ? fwd.split(",")[0].trim() : "unknown") || "unknown";
}

function check(key: string, rule: Rule, now: number): number {
  const cutoff = now - rule.windowMs;
  const list = (hits.get(key) ?? []).filter((t) => t > cutoff);
  if (list.length >= rule.limit) {
    hits.set(key, list);
    return Math.max(1, Math.ceil((list[0] + rule.windowMs - now) / 1000));
  }
  list.push(now);
  hits.set(key, list);
  return 0;
}

export function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;

  // Kill switch for the agent
  if (path.startsWith("/api/agent") && process.env.AGENT_ENABLED === "false") {
    return NextResponse.json(
      { error: "GEAR-5's agent is resting. Try the scanner." },
      { status: 503 }
    );
  }

  // Reject oversized bodies on the agent route
  if (path.startsWith("/api/agent")) {
    const len = Number(req.headers.get("content-length") || 0);
    if (len > 20000) {
      return NextResponse.json({ error: "Message too long." }, { status: 413 });
    }
  }

  const specific = SPECIFIC.find((s) => path.startsWith(s.prefix));
  const rules = specific ? specific.rules : DEFAULT;
  const group = specific ? specific.prefix : "default";
  const ip = clientIp(req);
  const now = Date.now();

  if (hits.size > 5000) hits.clear(); // simple memory guard

  for (let i = 0; i < rules.length; i++) {
    const retry = check(`${group}:${i}:${ip}`, rules[i], now);
    if (retry > 0) {
      return NextResponse.json(
        { error: "You're going fast. Try again in a few minutes." },
        { status: 429, headers: { "Retry-After": String(retry) } }
      );
    }
  }

  return NextResponse.next();
}

export const config = { matcher: ["/api/:path*"] };