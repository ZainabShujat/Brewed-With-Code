import { CUSTOMERS, FALLBACK_AVG_PRICE, LEARNING_DAYS, REVENUE_FACTOR, SATISFACTION } from './config'

// ── Classic daily targets (pure: no game state, easy to test) ───────────────────────────────
export type Targets = { day: number; customers: number; revenue: number; satisfaction: number; avgPrice: number }

/** average selling price of what's on the menu today (each item counted once) */
export function avgPrice(prices: number[]): number {
  const p = prices.filter((x) => Number.isFinite(x) && x > 0)
  return p.length ? p.reduce((a, b) => a + b, 0) / p.length : FALLBACK_AVG_PRICE
}

/** today's three objectives, or null on a learning day. `menuPrices` = prices of today's menu items */
export function targetsFor(day: number, menuPrices: number[]): Targets | null {
  if (day <= LEARNING_DAYS) return null
  const n = day - LEARNING_DAYS - 1 // 0 on the first graded day
  const customers = Math.min(CUSTOMERS.max, CUSTOMERS.firstGradedDay + n * CUSTOMERS.perDay)
  const factor = Math.min(REVENUE_FACTOR.max, REVENUE_FACTOR.start + n * REVENUE_FACTOR.perDay)
  const price = avgPrice(menuPrices)
  return {
    day, customers, avgPrice: Math.round(price * 100) / 100,
    revenue: Math.max(1, Math.round(customers * price * factor)),
    satisfaction: Math.min(SATISFACTION.max, SATISFACTION.start + n * SATISFACTION.perDay),
  }
}
