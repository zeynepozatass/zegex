import type { Settlement } from "./history"
export type PairKey = { market: string; long: string; short: string }
export type History = { asOf: number; longEvents: Settlement[]; shortEvents: Settlement[] }
export type Costs = { longFee: number; shortFee: number; slip: number }
export type Paper = PairKey & {
  id: string; start: number; size: number; costs: Costs; daily: number
  payments: Record<string, number>; checked: number; gap: boolean
}
export const HOUR = 3_600_000
export function roundTrip(size: number, c: Costs) {
  // Each leg trades once to open and once to close. Inputs are bps per fill.
  return 2 * size * (c.longFee + c.shortFee + 2 * c.slip) / 10000
}
export function series(h: History, hours: number) {
  const lastHour = Math.floor(h.asOf / HOUR)
  function byHour(events: Settlement[], side: "long" | "short") {
    const out = new Map<number, number>()
    for (const e of events) {
      const hour = Math.floor(e.at / HOUR)
      out.set(hour, (out.get(hour) ?? 0) + e[side])
    }
    return out
  }
  const l = byHour(h.longEvents,"long"), s = byHour(h.shortEvents,"short")
  return Array.from({length: hours}, (_,i) => {
    const hour = lastHour - hours + 1 + i
    const a = l.get(hour), b = s.get(hour)
    return { at: hour * HOUR, rate: a == null || b == null ? null : b-a }
  })
}
export function observe(p: Paper, h: History): Paper {
  const payments = {...p.payments}
  let gap = p.gap
  for (const side of ["long","short"] as const) {
    const records = side === "long" ? h.longEvents : h.shortEvents
    // Keep previously observed payments when they roll out of the provider's window.
    if (records.length && records[0].at - p.checked > HOUR * 1.5) gap = true
    for (const e of records) if (e.at > p.start && e.at <= h.asOf)
      payments[side + e.at] = p.size * e[side] * (side === "long" ? -1 : 1)
  }
  return {...p, payments, checked: h.asOf, gap}
}
