import { NextResponse } from "next/server"

export async function POST(request: Request) {
  const input = await request.json().catch(() => null)
  if (typeof input?.address !== "string" || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(input.address))
    return NextResponse.json({ error: "Invalid Solana address." }, { status: 400 })

  try {
    const response = await fetch("https://api.devnet.solana.com", {
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(8000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getBalance", params: [input.address, { commitment: "confirmed" }] })
    })
    if (!response.ok) throw new Error()
    const rpc = await response.json()
    if (rpc.error?.code === -32602)
      return NextResponse.json({ error: "Invalid Solana address." }, { status: 400 })
    const lamports = rpc.result?.value
    if (!Number.isSafeInteger(lamports) || lamports < 0) throw new Error()
    return NextResponse.json({ network: "devnet", lamports }, { headers: { "Cache-Control": "no-store" } })
  } catch {
    return NextResponse.json({ error: "Devnet balance is temporarily unavailable." }, { status: 502 })
  }
}
