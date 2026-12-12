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

## How GEAR-5 uses the CoinGecko API

Calls go to `https://pro-api.coingecko.com/api/v3` with the Pro key on the server. The Solana onchain endpoints in use are:

- `GET /onchain/networks/solana/tokens/{address}/info` for token info
- `GET /onchain/networks/solana/tokens/{address}/pools` for pools, liquidity, volume, and FDV
- `GET /onchain/networks/solana/trending_pools` for the trending feed
- `GET /onchain/networks/solana/new_pools` for the new-pool feed
- `GET /onchain/search/pools` to search by name or symbol
- `GET /onchain/networks/solana/tokens/{address}/ohlcv/hour` for recent hourly prices

Results are cached in memory for about 60 seconds. Pages that show market data include “Data by Coingecko API”.
