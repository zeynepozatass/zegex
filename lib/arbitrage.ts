import type { Market, VenueResult } from "./venues/shared"

type Quote = { venue: string; data: Market }
type Pair = { long: Quote; short: Quote; longRate: number; shortRate: number; spread: number }

// Prefer traded quote volume. If unavailable, approximate liquidity with marked open interest.
function liquidity({ data }: Quote) {
  const volume = data.volume24h
  if (volume != null && Number.isFinite(volume) && volume >= 0)
    return { metric: "volume24h", usd: volume }
  if (data.openInterestBase != null && data.markPrice != null && data.markPrice > 0) {
    const usd = data.openInterestBase * data.markPrice
    if (Number.isFinite(usd) && usd >= 0) return { metric: "openInterest", usd }
  }
  return { metric: "unknown", usd: null }
}

// An ordinal liquidity heuristic. Both legs must be executable, so the weaker leg sets the score.
function riskScore(usd: number | null, legUsd: number) {
  if (usd === null || usd === 0) return 5
  const share = legUsd / usd
  if (share <= 0.0001) return 1
  if (share <= 0.001) return 2
  if (share <= 0.01) return 3
  if (share <= 0.05) return 4
  return 5
}

function bestPair(quotes: Quote[]) {
  let best: Pair | undefined
  // Trying both directions also handles venues whose short receipt differs from the long payment.
  for (const long of quotes) {
    const longRate = long.data.funding8h
    if (longRate == null || !Number.isFinite(longRate)) continue
    for (const short of quotes) {
      if (long.venue === short.venue) continue
      const shortRate = short.data.shortFunding8h === undefined ? short.data.funding8h : short.data.shortFunding8h
      if (shortRate == null || !Number.isFinite(shortRate)) continue
      const spread = shortRate - longRate
      if (spread > 0 && (!best || spread > best.spread))
        best = { long, short, longRate, shortRate, spread }
    }
  }
  return best
}

export function calculateOpportunities(venues: VenueResult[], legUsd: number) {
  const groups = new Map<string, Quote[]>()
  for (const venue of venues) {
    if (venue.error) continue
    for (const data of venue.markets) {
      if (!groups.has(data.market)) groups.set(data.market, [])
      groups.get(data.market)!.push({ venue: venue.name, data })
    }
  }

  const opportunities = []
  for (const [market, quotes] of Array.from(groups)) {
    const pair = bestPair(quotes)
    if (!pair) continue
    const longLiquidity = liquidity(pair.long)
    const shortLiquidity = liquidity(pair.short)
    // Three 8h periods per day. Keep full precision until presentation.
    const daily = legUsd * pair.spread * 3
    opportunities.push({
      market,
      long: { venue: pair.long.venue, funding8h: pair.longRate, rateAsOf: pair.long.data.rateAsOf, liquidity: longLiquidity },
      short: { venue: pair.short.venue, funding8h: pair.shortRate, rateAsOf: pair.short.data.rateAsOf, liquidity: shortLiquidity },
      annualFundingSpreadPct: pair.spread * 3 * 365 * 100,
      estimatedFundingUsd: { daily, weekly: daily * 7, monthly: daily * 30 },
      riskScore: Math.max(riskScore(longLiquidity.usd, legUsd), riskScore(shortLiquidity.usd, legUsd))
    })
  }
  return opportunities.sort((a, b) => b.annualFundingSpreadPct - a.annualFundingSpreadPct || a.market.localeCompare(b.market)).slice(0, 5)
}
