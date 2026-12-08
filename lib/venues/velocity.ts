import { assets, json, numeric, optional, rates, type Market } from "./shared"

type Stats = { symbol: string; status: string; marketType: string; fundingRate: { long: string; short?: string }; markPrice: string; quoteVolume?: string; quoteAsset: string; fundingRateUpdateTs: number }

export async function velocity(): Promise<Market[]> {
  const body = await json<{ success: boolean; markets: Stats[] }>("https://data.velocity.exchange/stats/markets")
  if (!body.success) throw new Error("Velocity market data is unavailable.")
  return body.markets.filter(row => row.marketType === "perp" && row.status === "active" &&
    assets.some(asset => row.symbol === asset + "-PERP")).map(row => ({
    // API reports the long's signed hourly cash flow in percentage points.
    market: row.symbol, ...rates(-numeric(row.fundingRate.long) / 100),
    shortFunding8h: row.fundingRate.short == null ? null : rates(numeric(row.fundingRate.short) / 100).funding8h,
    markPrice: numeric(row.markPrice), volume24h: optional(row.quoteVolume),
    quote: row.quoteAsset, rateAsOf: numeric(row.fundingRateUpdateTs) * 1000
  }))
}
