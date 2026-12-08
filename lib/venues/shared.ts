export const assets = ["SOL", "ETH", "BTC"] as const
export type Asset = typeof assets[number]
export type Market = {
  market: string
  funding8h: number | null
  shortFunding8h?: number | null // Positive when the short receives funding. Other symmetric venues use funding8h.
  annualized: number | null
  markPrice: number | null
  referencePrice?: number
  openInterestBase?: number
  volume24h?: number
  quote: string
  rateAsOf: number | null
}

export async function json<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(9000) })
  if (!response.ok) throw new Error("The venue returned HTTP " + response.status + ".")
  return response.json()
}

export function numeric(value: unknown): number {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim()))
    throw new Error("The venue response is missing a numeric field.")
  const n = Number(value)
  if (!Number.isFinite(n)) throw new Error("The venue returned an invalid number.")
  return n
}

export function optional(value: unknown) {
  return value == null || value === "" ? undefined : numeric(value)
}

export function rates(fraction: number, intervalHours = 1) {
  if (!(intervalHours > 0)) throw new Error("Invalid funding interval.")
  const funding8h = fraction * 8 / intervalHours
  return { funding8h, annualized: funding8h * 3 * 365 }
}

export type VenueResult = { name: string; markets: Market[]; error?: string }
export type Snapshot = { fetchedAt: string; venues: VenueResult[] }
