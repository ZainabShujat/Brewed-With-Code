// ── Classic Mode: every tunable number, in one place ──────────────────────────────────────
// Change these to rebalance Classic; nothing else needs touching. All targets are deliberately
// gentle and grow slowly (linear, capped), so the existing stations can always keep up.

/** Days 1–2 are learning days: no targets, no mood penalties. The game's patience timer also starts on Day 3. */
export const LEARNING_DAYS = 2

/** customers served target: a base on the first graded day, +1 per day, capped */
export const CUSTOMERS = { firstGradedDay: 5, perDay: 1, max: 12 }

/** revenue target = target customers × average price of what's on today's menu × this factor (grows, capped) */
export const REVENUE_FACTOR = { start: 0.75, perDay: 0.03, max: 0.95 }

/** satisfaction target (% of served customers who were happy, neutral counts half) */
export const SATISFACTION = { start: 60, perDay: 2, max: 80 }

/** if today's menu can't be priced (empty), assume this average price */
export const FALLBACK_AVG_PRICE = 5
