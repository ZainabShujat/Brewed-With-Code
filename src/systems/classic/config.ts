// ── Classic Mode: every tunable number, in one place ──────────────────────────────────────
// Change these to rebalance Classic; nothing else needs touching. All targets are deliberately
// gentle and grow slowly (linear, capped), so the existing stations can always keep up.

/** Days 1–2 are learning days: no targets, no mood penalties. The game's patience timer also starts on Day 3. */
export const LEARNING_DAYS = 2

/** customers served target: a base on the first graded day, +1 per day, capped */
export const CUSTOMERS = { firstGradedDay: 5, perDay: 1, max: 12 }

/** revenue target = target customers × average price of what's on today's menu × this factor (grows, capped) */
export const REVENUE_FACTOR = { start: 0.75, perDay: 0.03, max: 0.95 }

/** satisfaction target: % of the day's customers who were happy (neutral counts half; anyone who walked out counts as unhappy) */
export const SATISFACTION = { start: 60, perDay: 2, max: 80 }

/** if today's menu can't be priced (empty), assume this average price */
export const FALLBACK_AVG_PRICE = 5

// ── Stage 2 (28 Nov): consequences and the daily score ──
/** a customer's mood when served: patience left (0..1) and how right the order was (%). Walk-outs count as unhappy. */
export const MOOD = { happyPatience: 0.6, neutralPatience: 0.3, happyAccuracy: 75, neutralAccuracy: 50 }

/** from the first graded day, what each mood pays (of the item's price; tips are separate and unchanged) */
export const MOOD_PAY = { happy: 1, neutral: 0.9, unhappy: 0.7 }

/** a bad review: only an unhappy customer who ALSO waited far too long or got a badly wrong order (never one per customer) */
export const BAD_REVIEW = { patienceBelow: 0.15, accuracyBelow: 50 }

/** the daily score out of 100: how many points each part is worth (revenue alone can never make 100) */
export const SCORE = { satisfaction: 40, revenue: 30, customers: 20, service: 10 }
