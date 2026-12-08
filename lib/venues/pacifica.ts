import { assets, json, numeric, optional, rates, type Market } from "./shared"

type Price = { symbol: string; funding: string; mark: string; volume_24h?: string; open_interest?: string; timestamp: number }

export async function pacifica(): Promise<Market[]> {
  const body = await json<{ success: boolean; data: Price[] }>("https://api.pacifica.fi/api/v1/info/prices")
  if (!body.success) throw new Error("Pacifica price data is unavailable.")
  return body.data.filter(row => assets.some(asset => asset === row.symbol)).map(row => ({
    market: row.symbol + "-PERP", ...rates(numeric(row.funding)), markPrice: numeric(row.mark),
    volume24h: optional(row.volume_24h), openInterestBase: optional(row.open_interest),
    quote: "USD", rateAsOf: numeric(row.timestamp)
  }))
}
