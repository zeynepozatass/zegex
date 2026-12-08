import { NextResponse } from "next/server"
import { readFunding } from "@/lib/funding"

export const dynamic = "force-dynamic"

export async function GET() {
  return NextResponse.json(await readFunding(), { headers: { "Cache-Control": "no-store" } })
}
