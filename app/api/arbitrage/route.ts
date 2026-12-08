import { NextRequest, NextResponse } from "next/server"
import { readFunding } from "@/lib/funding"
import { calculateOpportunities } from "@/lib/arbitrage"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  const legUsd = Number(request.nextUrl.searchParams.get("legUsd") ?? 1000)
  if (!Number.isFinite(legUsd) || legUsd <= 0 || legUsd > Number.MAX_SAFE_INTEGER)
    return NextResponse.json({ error: "legUsd must be a positive number within the safe numeric range." }, { status: 400 })

  const { fetchedAt, venues } = await readFunding()
  return NextResponse.json({
    fetchedAt, legUsd, venues,
    assumptions: "Both legs use the same USD notional. Prices and funding rates are held constant, and quote currencies are assumed to maintain USD parity. Gross estimates exclude fees and slippage. Monthly estimates use 30 days.",
    riskScale: "Liquidity risk ranges from 1 (lowest) to 5 (highest). A leg with missing liquidity data receives a score of 5.",
    sources: venues.map(({ name, error, markets }) => ({ name, marketCount: markets.length, error })),
    opportunities: calculateOpportunities(venues, legUsd)
  }, { headers: { "Cache-Control": "no-store" } })
}
