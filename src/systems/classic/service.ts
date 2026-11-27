import { BAD_REVIEW, LEARNING_DAYS, MOOD, MOOD_PAY, SCORE } from './config'
import type { Targets } from './targets'

// ── Classic Mode, stage 2: what a customer's experience is worth ─────────────────────────────
// Pure functions only (no state): the shop, the cake bench and the day call these, and tests check them.

export type Mood = 'happy' | 'neutral' | 'unhappy'
/** the counts a day keeps (a subset of DayStats) */
export type ServiceStats = { served: number; perfect: number; coins: number; tips: number; happy: number; neutral: number; unhappy: number; leftEarly: number; abandoned: number }

/** a customer's final mood at hand-over: the worse of how long they waited and how right the order was */
export function moodOf(patience: number, pct: number): Mood {
  const byWait: Mood = patience > MOOD.happyPatience ? 'happy' : patience > MOOD.neutralPatience ? 'neutral' : 'unhappy'
  const byOrder: Mood = pct >= MOOD.happyAccuracy ? 'happy' : pct >= MOOD.neutralAccuracy ? 'neutral' : 'unhappy'
  const rank = { happy: 2, neutral: 1, unhappy: 0 }
  return rank[byWait] <= rank[byOrder] ? byWait : byOrder
}

/** what share of the price this customer pays: Classic only, and never on a learning day */
export const payFactor = (mood: Mood, day: number, moodPay: boolean) => (moodPay && day > LEARNING_DAYS ? MOOD_PAY[mood] : 1)

/** whether this experience earns a bad review (Classic only, never on a learning day, only for the worst cases) */
export const badReview = (mood: Mood, patience: number, pct: number, day: number, reviews: boolean) =>
  reviews && day > LEARNING_DAYS && mood === 'unhappy' && (patience < BAD_REVIEW.patienceBelow || pct < BAD_REVIEW.accuracyBelow)

/** today's customers, counted once each: served (in one of three moods) or walked out (before or after ordering) */
export const customersToday = (s: ServiceStats) => s.happy + s.neutral + s.unhappy + s.leftEarly + s.abandoned

/** satisfaction %: happy = 1, neutral = ½, unhappy and walk-outs = 0. null before anyone has come in. */
export function satisfaction(s: ServiceStats): number | null {
  const n = customersToday(s); if (!n) return null
  return Math.round(((s.happy + s.neutral * 0.5) / n) * 100)
}

export type ScorePart = { key: keyof typeof SCORE; label: string; got: number; max: number }
export type DayScore = { score: number; parts: ScorePart[]; strongest: ScorePart; weakest: ScorePart }
const clamp01 = (v: number) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0))

/** the Classic daily score out of 100, from what actually happened (no random bonuses) */
export function dayScore(s: ServiceStats, t: Targets): DayScore {
  const sat = satisfaction(s) ?? 0, revenue = s.coins + s.tips, n = customersToday(s)
  const completion = n ? s.served / n : 0, perfectShare = s.served ? s.perfect / s.served : 0
  const part = (key: keyof typeof SCORE, label: string, k: number): ScorePart => ({ key, label, got: Math.round(SCORE[key] * clamp01(k) * 10) / 10, max: SCORE[key] })
  const parts = [
    part('satisfaction', 'happy customers', sat / 100),                       // absolute: only 100% satisfaction earns all 40
    part('revenue', 'Kozens earned', revenue / Math.max(1, t.revenue)),         // capped at the target: earning more can't buy a perfect score
    part('customers', 'customers served', s.served / Math.max(1, t.customers)),
    part('service', 'orders completed and right', completion * 0.5 + perfectShare * 0.5),
  ]
  const score = Math.max(0, Math.min(100, Math.round(parts.reduce((a, p) => a + p.got, 0))))
  const share = (p: ScorePart) => p.got / p.max
  const sorted = [...parts].sort((a, b) => share(b) - share(a))
  return { score, parts, strongest: sorted[0], weakest: sorted[sorted.length - 1] }
}
