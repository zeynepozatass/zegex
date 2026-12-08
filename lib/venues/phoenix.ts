import { assets, json, numeric, optional, rates, type Market } from "./shared"

const base = "https://perp-api.phoenix.trade/v1"
type Spec = { symbol: string; fundingIntervalSeconds: number; baseLotsDecimals: number; statsSnapshot?: { openInterestBaseLots: string } }

export async function phoenix(): Promise<Market[]> {
  const specs = await json<Spec[]>(base + "/view/exchange/markets")
  return Promise.all(specs.filter(spec => assets.some(asset => asset === spec.symbol)).map(async spec => {
    const [history, mark] = await Promise.all([
      json<{ rates: { fundingRatePercentage: string; timestamp: number }[] }>(base + "/funding/" + spec.symbol + "/rates?limit=1"),
      json<{ markPrice: { price: number } }>(base + "/market/" + spec.symbol + "/mark-price")
    ])
    const point = history.rates[0]
    if (!point) throw new Error(spec.symbol + " funding record is missing.")
    const lots = optional(spec.statsSnapshot?.openInterestBaseLots)
    return {
      market: spec.symbol + "-PERP", ...rates(numeric(point.fundingRatePercentage) / 100, numeric(spec.fundingIntervalSeconds) / 3600),
      markPrice: numeric(mark.markPrice.price), quote: "PhUSD", rateAsOf: numeric(point.timestamp) * 1000,
      openInterestBase: lots === undefined ? undefined : lots / 10 ** numeric(spec.baseLotsDecimals)
    }
  }))
}
