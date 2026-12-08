# Zegex

Zegex helps traders compare funding across Solana perpetual futures markets and estimate how long a long/short pair would take to cover its trading costs. Select SOL, ETH or BTC, set the USD notional per leg, and inspect the rates, liquidity and fee assumptions behind the result.

[Watch the 57-second walkthrough](./demo/zegex-demo-en.mp4) · [English subtitles](./demo/zegex-demo-en.srt)

![Zegex dashboard with BTC funding rates from two Solana venues](./demo/overview.webp)

## Quick start

Use Node.js 20.9 or later and npm. The dashboard reads public endpoints and runs without API keys or a wallet.

```sh
git clone https://github.com/zeynepozatass/zegex.git
cd zegex
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). To run the production build locally, use `npm run build` followed by `npm start`. Run `npm run lint` for static checks.

## Follow a pair

1. **Compare markets.** Each market card shows the highest positive eight-hour spread found across distinct venues. The dashboard refreshes every 45 seconds and supports manual refresh. If one source fails, the other venues can still contribute.
2. **Price both legs.** Set the position size, trading fees and expected slippage. Compare gross funding, estimated net funding and the days required to recover the round-trip cost.
3. **Check the history.** Inspect 24 hours or seven days of reported payments. The chart leaves a gap when either leg lacks a matching hourly record.
4. **Track on paper.** Save the pair in this browser and compare the initial estimate with subsequent reported payments. The app submits no orders. An optional Wallet Standard connection reads a test SOL balance from Solana Devnet.

## Market coverage

| Venue | Data used |
| --- | --- |
| Pacifica | Hourly funding, mark price, open interest and volume |
| Phoenix | Latest reported funding payment, venue-specific funding interval, mark price and open interest |
| Velocity | Separate long and short funding rates, mark price and quote volume |
| Jupiter Perps | Reference price and 24-hour volume. Jupiter charges borrowing fees, so its funding cells are left blank. |

## How to read the estimates

Rates are normalized to eight hours. For each market, Zegex compares the short leg's receipt with the long leg's payment, accounting for venues that quote each side separately. With rates expressed as fractions and equal USD notional on both legs:

```text
spread per 8h      = short receipt rate − long payment rate
daily gross USD    = notional per leg × spread per 8h × 3
annual spread (%)  = spread per 8h × 3 × 365 × 100
break-even days    = round-trip cost USD / daily gross USD
```

For example, a 0.02% spread every eight hours on $1,000 per leg yields $0.60 per day. At four basis points in fees and two in slippage per fill, four fills cost $2.40 in total. Break-even is four days if prices, quote-currency parity and rates hold. The annualized percentage describes the spread on one leg's notional. Actual results also depend on execution prices, basis changes and future funding.

The liquidity score runs from 1 to 5. Zegex compares position size with each venue's reported volume, falling back to open interest valued at the mark price. The weaker leg sets the score. Missing liquidity data receives a 5.

## HTTP API

| Method | Endpoint | Result |
| --- | --- | --- |
| GET | `/api/funding` | Venue snapshots, timestamps and per-source errors |
| GET | `/api/arbitrage?legUsd=1000` | Ranked pairs, rates, gross USD estimates and liquidity scores |
| GET | `/api/history?market=SOL-PERP&long=Pacifica&short=Velocity` | Timestamped funding events for each leg |
| POST | `/api/devnet/balance` | Confirmed devnet balance in lamports for a JSON body containing an `address` field |

`funding8h` is a fraction. `annualFundingSpreadPct` is already in percentage points. Fee and slippage scenarios are calculated in the dashboard. Market research and paper tracking work independently of the optional devnet balance lookup.

## Code map

The application uses Next.js App Router, React, TypeScript and Tailwind CSS. Each venue has a separate adapter in [lib/venues](./lib/venues). The [ranking engine](./lib/arbitrage.ts) selects pairs, [paper tracking](./lib/paper.ts) handles costs and settlements, and the [API routes](./app/api) expose the data.
