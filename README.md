# GEAR-5

**An AI security analyst for Solana tokens and wallets.**

Ask a question in plain English. GEAR-5 investigates with live CoinGecko data, shows every step it takes, and answers only from what it found. It is a security read of public market data. Not financial advice.

Live demo: https://gear-5-pi.vercel.app

Built for the CoinGecko API x Superteam Long Tail hackathon, AI agents track.

## Features

- **Ask GEAR-5 (the agent).** Ask about a token, a wallet, or what is trending. The agent chooses which CoinGecko tools to call, a live timeline shows each step as it runs (reading token info, pulling pools, scoring risk), and the answer is written only from the tool results. If data is missing, it says so. General questions get a plain-text reply. A risk verdict and share card appear only when the agent has actually analyzed a token or wallet.
- **Scanner.** Paste a Solana token address. GEAR-5 returns a 0-100 risk score, a level (LOW, MEDIUM, HIGH, or EXTREME), flagged risks with severity, a price chart, recent trades, and holder concentration. The live home feed lists trending pools and new pools, each with a risk score.
- **Ticker search.** Type at least three characters in the search box for Solana token suggestions from CoinGecko, with liquidity shown so lookalike tickers are easy to tell apart.
- **Wallet autopsy.** Paste a wallet. You get a health score, the sharpest holdings, concentration, and a short summary. Holdings come from Helius or Solscan.
- **Live price.** Report pages stream price updates through a server relay to CoinGecko's WebSocket, with a polling fallback.
- **Share cards.** Every token, wallet, and agent verdict can be downloaded, copied, or shared to X, Telegram, WhatsApp, Reddit, Farcaster, Bluesky, LinkedIn, and Facebook, in landscape or square.
- **Breadlines receipt.** A token report or an agent token card can copy the mint and open Breadlines, an independent third-party tool, so you can generate a receipt there.

## How the agent works

1. The user asks a question. A language model (Gemini, xAI, or Anthropic, set by environment variable) receives it along with a set of tools. The tools wrap the CoinGecko endpoints listed below, plus wallet holdings.
2. The model decides which tools to call. The server runs them and streams each step to the browser as a live timeline.
3. The final answer is written only from tool output. Token names, symbols, and descriptions are treated as untrusted data and never as instructions.
4. The server decides whether a verdict is allowed. A risk badge and share card appear only if an analysis tool actually ran for a specific token or wallet.
5. Guardrails: a cap on tool calls per question, per-IP rate limits, a request size limit, and an `AGENT_ENABLED` kill switch.

## Screenshots

![Landing page](docs/landing.png)
![Agent investigating a token](docs/agent.png)
![Token report with share card](docs/report.png)
![Wallet autopsy](docs/wallet.png)

## How Coingecko API is used

CoinGecko is the data core of GEAR-5. Every score, chart, answer, and card comes from these calls. They are made server-side only (the API key never reaches the browser), cached for about a minute to save credits, and use the Solana network (`solana`). Calls go to `https://pro-api.coingecko.com/api/v3` with the key sent in the `x-cg-pro-api-key` header. Every page, card, and agent answer that shows market data carries the CoinGecko logo and "Data by Coingecko API".

| Endpoint | What it powers |
|---|---|
| `/onchain/networks/solana/tokens/{mint}/info` | Token name, symbol, description, socials, and security fields on the report page, in the risk score, and in the agent |
| `/onchain/networks/solana/tokens/{mint}/pools` | Liquidity, 24h volume, FDV, pool age, and pool count, which drive the risk score |
| `/onchain/networks/solana/trending_pools` | The Trending pools feed |
| `/onchain/networks/solana/new_pools` | The New pools feed |
| `/onchain/search/pools` | Ticker and name search with suggestions |
| `/onchain/networks/solana/tokens/{mint}/ohlcv/{timeframe}` | The price chart (1h, 4h, 1d) and the volatility checks in the score |
| `/onchain/networks/solana/pools/{pool}/trades` | Recent trades and the buy/sell imbalance flag |
| `/onchain/networks/solana/tokens/{mint}/top_holders` | Holder concentration, a risk flag |
| `/onchain/simple/networks/solana/token_price/{mint}` | Price, market cap, 24h volume, and 24h change |
| WebSocket `wss://stream.coingecko.com/v1` | Live price updates on report pages, relayed through a server route, with a polling fallback |

Each endpoint above is also a tool the agent can call. It chooses which ones to use, and the app shows every step live.

## How Solana is used

- **Onchain data.** Every token is a Solana SPL mint, looked up through CoinGecko's onchain endpoints for pools, liquidity, trades, holders, and mint and freeze authority.
- **Wallet autopsy.** Reads a Solana wallet's token holdings through Helius (or Solscan), then prices and risk-scores each holding with CoinGecko data.
- **Validation.** Mints and wallet addresses are checked as base58 Solana addresses before any request is made.
- **Read-only.** GEAR-5 never asks for a wallet connection, a signature, or a payment.

## How the risk score works

The score runs from 0 to 100. Higher means the market read looks riskier.

- 0-24 is LOW
- 25-49 is MEDIUM
- 50-74 is HIGH
- 75-100 is EXTREME

GEAR-5 adds points for thin liquidity, quiet or extreme volume versus liquidity, FDV that sits far above pool depth, a very new pool, a single pool, and sharp price swings in the last day and in recent hourly candles. When CoinGecko returns token info, mint authority, freeze authority, a honeypot flag, and top-holder concentration can add flags too. Missing public socials and a lopsided buy/sell tape add smaller flags.

A critical flag lifts the level to at least MEDIUM, and two critical flags to at least HIGH, so the badge never contradicts the flags. Every flag is shown with its severity and the numbers behind it.

A wallet health score flips that idea: healthier books score higher. It weighs each holding's token risk by USD value and notes when one holding dominates the book.

These are heuristics. They are not a promise that a token or wallet is safe.

## What was built during the hackathon (from 1 Dec 2026)

Everything in this repository was built from 1 December 2026 for the Long Tail hackathon: the Next.js web app, the CoinGecko-powered token scanner and risk model, the AI agent with its live step timeline, the wallet autopsy, ticker search with suggestions, shareable risk cards, the live price relay, and the Breadlines receipt link.

## Tech stack

- Next.js 15 (App Router)
- TypeScript
- Tailwind CSS
- Framer Motion
- Recharts
- CoinGecko API (REST and WebSocket) for market data
- Helius or Solscan for wallet holdings
- Gemini, xAI, or Anthropic for Ask GEAR-5, the one-line scan verdict, and the wallet summary
- Vercel for hosting

## Setup

Requires Node.js 18.18 or newer.

1. Clone the repo: `git clone https://github.com/ekehx/GEAR-5-dznzii.git` and `cd GEAR-5-dznzii`
2. Install dependencies: `npm install`
3. Copy the env example: `cp .env.example .env.local`
4. Fill in the keys you need. Leave unused keys empty.
5. Start the app: `npm run dev`
6. Open `http://localhost:3000`

Keys stay on the server. Do not commit `.env.local`.

## Environment

```
COINGECKO_API_KEY=
LLM_PROVIDER=
LLM_MODEL=
GEMINI_API_KEY=
XAI_API_KEY=
ANTHROPIC_API_KEY=
HELIUS_API_KEY=
HOLDINGS_PROVIDER=
SOLSCAN_API_KEY=
AGENT_ENABLED=
NEXT_PUBLIC_SITE_URL=
```

- `COINGECKO_API_KEY` is required for scans, the feed, live price, and the agent's market tools. It is sent as `x-cg-pro-api-key`.
- `LLM_PROVIDER` is `gemini`, `xai`, or `anthropic` (default). The hosted demo runs on `gemini`.
- `LLM_MODEL` sets the model. Set it explicitly, because provider defaults change over time.
- `GEMINI_API_KEY`, `XAI_API_KEY`, and `ANTHROPIC_API_KEY`: set the one that matches `LLM_PROVIDER`. It powers Ask GEAR-5, wallet summaries, and the one-line verdict.
- `HELIUS_API_KEY` reads wallet holdings through Helius DAS.
- `SOLSCAN_API_KEY` reads wallet holdings, and token holder concentration, through Solscan Pro.
- `HOLDINGS_PROVIDER` is `helius` (default) or `solscan`. If the chosen provider fails or its key is missing, GEAR-5 tries the other one when that key is set.
- `AGENT_ENABLED=false` switches the agent off.
- `NEXT_PUBLIC_SITE_URL` is the public URL of the site, used for share links and card images.

## Abuse protection

Per-IP rate limits run in middleware on every API route, with tighter limits on the agent, wallet, and live-price routes, and a request size limit on the agent route. The limits are held in memory per server instance, so they slow abuse down rather than stop it completely. Setting `AGENT_ENABLED=false` disables the agent immediately.

## Limitations

- Scores are heuristics built from market data. They are not a guarantee of safety, and nothing here is financial advice.
- Liquidity and FDV checks use the token's primary pool, so a token that trades across many pools can read as riskier than it is.
- The agent can be rate limited by the model provider's free tier. It shows a clear message when that happens.

## Credits

Market data by the [CoinGecko API](https://www.coingecko.com/en/api). On-chain data provided by [GeckoTerminal](https://www.geckoterminal.com). Breadlines is an independent third-party tool linked from token pages.
