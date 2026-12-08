import { NextRequest, NextResponse } from "next/server"
import { history, historyVenues } from "@/lib/history"
import { assets } from "@/lib/venues/shared"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams
  const asset = assets.find(a => a + "-PERP" === query.get("market"))
  const long = historyVenues.find(v => v === query.get("long"))
  const short = historyVenues.find(v => v === query.get("short"))
  if (!asset || !long || !short || long === short)
    return NextResponse.json({ error: "Invalid market or venue pair." }, { status: 400 })
  try {
    const [longEvents, shortEvents] = await Promise.all([history(long, asset), history(short, asset)])
    return NextResponse.json({ asOf: Date.now(), longEvents, shortEvents }, { headers: { "Cache-Control": "no-store" } })
  } catch {
    return NextResponse.json({ error: "Funding history is temporarily unavailable." }, { status: 502 })
  }
}
