import { assets, json, numeric, optional, type Market } from "./shared"

const mints = {
  SOL: "So11111111111111111111111111111111111111112",
  ETH: "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs",
  BTC: "3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh"
}

export async function jupiter(): Promise<Market[]> {
  return Promise.all(assets.map(async asset => {
    const row = await json<{ price: string; volume?: string }>("https://perps-api.jup.ag/v1/market-stats?mint=" + mints[asset])
    return {
      market: asset + "-PERP", funding8h: null, annualized: null, markPrice: null,
      referencePrice: numeric(row.price), volume24h: optional(row.volume), quote: "USD", rateAsOf: null
    }
  }))
}
