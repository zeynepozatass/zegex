import { json, numeric } from "./venues/shared"

export type Settlement = { at: number; long: number; short: number }
export const historyVenues = ["Pacifica", "Phoenix", "Velocity"] as const
export type HistoryVenue = typeof historyVenues[number]

async function load(venue: HistoryVenue, asset: string): Promise<Settlement[]> {
  let records: Settlement[]
  if (venue === "Pacifica") {
    const data = await json<{success: boolean; data: {created_at: number; funding_rate: string}[]}>(
      "https://api.pacifica.fi/api/v1/funding_rate/history?symbol=" + asset + "&limit=200")
    if (!data.success) throw new Error("Pacifica funding history is unavailable.")
    records = data.data.map(r => ({ at: numeric(r.created_at), long: numeric(r.funding_rate), short: numeric(r.funding_rate) }))
  } else if (venue === "Phoenix") {
    const data = await json<{rates: {timestamp: number; fundingRatePercentage: string}[]}>(
      "https://perp-api.phoenix.trade/v1/funding/" + asset + "/rates?limit=200")
    records = data.rates.map(r => {
      const fraction = numeric(r.fundingRatePercentage) / 100
      return { at: numeric(r.timestamp) * 1000, long: fraction, short: fraction }
    })
  } else {
    const data = await json<{success: boolean; records: {ts: number; fundingRateLong: string; fundingRateShort: string; oraclePriceTwap: string}[]}>(
      "https://data.velocity.exchange/market/" + asset + "-PERP/fundingRates?limit=200")
    if (!data.success) throw new Error("Velocity funding history is unavailable.")
    // Velocity history reports payment per base unit. Divide by the period's oracle TWAP.
    records = data.records.map(r => {
      const price = numeric(r.oraclePriceTwap)
      if (price <= 0) throw new Error("Velocity did not supply a valid price for this period.")
      return { at: numeric(r.ts) * 1000, long: numeric(r.fundingRateLong) / price, short: numeric(r.fundingRateShort) / price }
    })
  }
  return Array.from(new Map(records.map(r => [r.at, r])).values()).sort((a,b) => a.at-b.at)
}

// Only the three supported venues and markets can enter this short-lived cache.
const cache = new Map<string, {until: number; request: Promise<Settlement[]>}>()
export function history(venue: HistoryVenue, asset: string) {
  const key = venue + "/" + asset
  const entry = cache.get(key)
  if (entry && entry.until > Date.now()) return entry.request
  const request = load(venue, asset).catch(error => { cache.delete(key); throw error })
  cache.set(key, { until: Date.now() + 60_000, request })
  return request
}
