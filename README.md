# GEAR-5

Solana token & wallet security intelligence.

GEAR-5 scans a Solana token, answers plain-English questions, and autopsies a wallet. It is a security read of public market data. Not financial advice.

## Features

- **Scanner.** Paste a Solana token address. GEAR-5 returns a 0–100 risk score, a level (LOW, MEDIUM, HIGH, or EXTREME), flagged risks, and a one-line verdict. The live home feed lists trending pools and new pools.
- **Ask GEAR-5.** An agent answers questions about tokens and wallets. It calls CoinGecko tools itself and shows each step (searching, pulling pools, reading price history) before the verdict.
- **Wallet autopsy.** Paste a wallet. You get a health score, the sharpest holdings, concentration, and a short summary. Holdings come from Helius or Solscan.
- **Share cards.** Every token, wallet, and agent verdict can be downloaded, copied, or shared to X, Telegram, WhatsApp, Reddit, Farcaster, Bluesky, LinkedIn, and Facebook, in landscape or square.
- **Ticker search.** Type at least three characters in the search box for Solana token suggestions from CoinGecko, with liquidity so lookalike tickers are easy to tell apart.
- **Breadlines receipt.** A token report or an agent token card can copy the mint and open Breadlines so you can generate a receipt there.

## Tech stack

- Next.js (App Router)
- TypeScript
- Tailwind CSS
- Framer Motion
- CoinGecko API for market data
- Helius or Solscan for wallet holdings
- An LLM provider (Anthropic or xAI) for Ask GEAR-5, the one-line scan verdict, and the wallet summary

## Setup

1. Install dependencies: `npm install`
2. Copy the env example: `cp .env.example .env.local`
3. Fill in the keys you need. Leave unused keys empty.
4. Start the app: `npm run dev`
5. Open `http://localhost:3000`

Keys stay on the server. Do not commit `.env.local`.

## Environment

```
COINGECKO_API_KEY=
LLM_PROVIDER=
LLM_MODEL=
ANTHROPIC_API_KEY=
XAI_API_KEY=
HELIUS_API_KEY=
HOLDINGS_PROVIDER=
SOLSCAN_API_KEY=
```

- `COINGECKO_API_KEY` is required for scans, the feed, and the agent’s market tools. It is sent as `x-cg-pro-api-key`.
- `LLM_PROVIDER` is `anthropic` (default) or `xai`.
- `LLM_MODEL` is optional. Defaults are `claude-sonnet-4-5` and `grok-4`.
- `ANTHROPIC_API_KEY` is used for Ask GEAR-5, wallet summaries, and the one-line verdict when the provider is Anthropic.
- `XAI_API_KEY` is used when `LLM_PROVIDER=xai`.
- `HELIUS_API_KEY` reads wallet holdings through Helius DAS.
- `SOLSCAN_API_KEY` reads wallet holdings, and token holder concentration, through Solscan Pro.
- `HOLDINGS_PROVIDER` is `helius` (default) or `solscan`. If the chosen provider fails or its key is missing, GEAR-5 tries the other one when that key is set.

## How the risk score works

The score runs from 0 to 100. Higher means the market read looks riskier.

- 0–24 is LOW
- 25–49 is MEDIUM
- 50–74 is HIGH
- 75–100 is EXTREME

GEAR-5 adds points for thin liquidity, quiet or extreme volume versus liquidity, FDV that sits far above pool depth, a very new pool, a single pool, and sharp price swings in the last day and in recent hourly candles. When CoinGecko returns token info, mint authority, freeze authority, a honeypot flag, and top-holder concentration can add flags too.

A wallet health score flips that idea: healthier books score higher. It weighs each holding’s token risk by USD value and notes when one holding dominates the book.

These are heuristics. They are not a promise that a token or wallet is safe.

## How Coingecko API is used

CoinGecko is the data core of GEAR-5. Every score, chart, answer and card comes from these calls, all made server-side (the API key never reaches the browser) and cached for about a minute to save credits. All endpoints use the Solana network (`solana`). Calls go to `https://pro-api.coingecko.com/api/v3` with the key sent in the `x-cg-pro-api-key` header. Every page, card and agent answer that shows market data carries the CoinGecko logo and "Data by Coingecko API".

| Endpoint | What it powers |
|---|---|
| `/onchain/networks/solana/tokens/{mint}/info` | Token name, symbol, description, socials and security fields on the report page, in the risk score, and in the agent |
| `/onchain/networks/solana/tokens/{mint}/pools` | Liquidity, 24h volume, FDV, pool age and pool count, which drive the risk score |
| `/onchain/networks/solana/trending_pools` | The "Trending pools" feed and the live market strip on the landing page |
| `/onchain/networks/solana/new_pools` | The "New pools" feed |
| `/onchain/search/pools` | Ticker and name search with suggestions (every suggestion shows liquidity so lookalike tickers are easy to tell apart) |
| `/onchain/networks/solana/tokens/{mint}/ohlcv/{timeframe}` | The price chart (1h / 4h / 1d) and the volatility checks in the score |
| `/onchain/networks/solana/pools/{pool}/trades` | Recent trades, and the buy/sell imbalance flag |
| `/onchain/networks/solana/tokens/{mint}/top_holders` | Holder concentration, a risk flag |
| `/onchain/simple/networks/solana/token_price/{mint}` | Price, market cap, 24h volume and 24h change |
| WebSocket `wss://stream.coingecko.com/v1` | Live price updates on the report page, relayed through a server route, with a polling fallback |

**The AI agent is grounded in these calls.** Each endpoint above is a tool the agent can call. It chooses which ones to use, the app shows every step live, and the answer is written only from the tool results. A risk verdict is shown only when the agent actually analyzed a token or wallet; otherwise it replies in plain text.

## Live demo

https://gear-5-pi.vercel.app

## What was built during the hackathon (from 1 Dec 2026)

Everything in this repository was built from 1 December 2026 for the Long Tail hackathon, AI agents track: the Next.js web app, the CoinGecko-powered token scanner and risk model, the AI agent with its live step timeline, the wallet autopsy, ticker search with suggestions, shareable risk cards, the live price relay and the Breadlines receipt link.

## How Solana is used

- **Onchain data:** every token is a Solana SPL mint, looked up through CoinGecko's onchain endpoints (network `solana`) for pools, liquidity, trades, holders, mint and freeze authority.
- **Wallet autopsy:** reads a Solana wallet's token holdings through Helius (or Solscan), then prices and risk-scores each holding with CoinGecko data.
- **Validation:** mints and wallet addresses are checked as base58 Solana addresses before any request is made.
- **Read-only:** GEAR-5 never asks for a wallet connection, a signature or a payment.


## Screenshots

![Landing page](docs/landing.png)
![Agent investigating a token](docs/agent.png)
![Token report with share card](docs/report.png)
![Wallet autopsy](docs/wallet.png)
