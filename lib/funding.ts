import { pacifica } from "@/lib/venues/pacifica"
import { phoenix } from "@/lib/venues/phoenix"
import { velocity } from "@/lib/venues/velocity"
import { jupiter } from "@/lib/venues/jupiter"
import type { Snapshot, VenueResult } from "@/lib/venues/shared"


const adapters = { Pacifica: pacifica, Phoenix: phoenix, Velocity: velocity, "Jupiter Perps": jupiter }

export async function readFunding(): Promise<Snapshot> {
  const venues = await Promise.all(Object.entries(adapters).map(async ([name, read]): Promise<VenueResult> => {
    try {
      const markets = await read()
      if (!markets.length) throw new Error("No data is available for the tracked markets.")
      return { name, markets }
    } catch (cause) {
      return { name, markets: [], error: cause instanceof Error ? cause.message : "Market data is unavailable." }
    }
  }))
  return { fetchedAt: new Date().toISOString(), venues }
}
