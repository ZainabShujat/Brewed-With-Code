import { currentMode } from './modes'
import { useDay } from './day'
import { useJournal, overview } from './journal'
import type { Mode } from './saves'

// ── Authoritative progression & unlock system (V1.1) ────────────────────────────────────────
// ONE place that decides whether a recipe tier / menu item is unlocked.
//   Zen / Story: day-based unlocks only (relaxed experimentation, no revenue pressure).
//   Classic:     minimum day + cumulative completed-day revenue (from Café Journal) + stars.
//                Never checks current wallet (`bank`), so spending Kozens on stock never stalls unlocks.
//   Legacy V1:   saves from before Café Journal existed (`journalCount === 0 && day > 1`) fall back to
//                day-based gates so existing Day 7+ players keep all appropriate tiers unlocked.

export type TierId = 1 | 2 | 3 | 4

export type TierRule = {
  tier: TierId
  name: string
  day: number
  classic: { revenue: number; stars: number }
}

export const TIERS: Record<TierId, TierRule> = {
  1: { tier: 1, name: 'Core Espresso', day: 1, classic: { revenue: 0, stars: 0 } },
  2: { tier: 2, name: 'Syrups & Hot Chocolate', day: 3, classic: { revenue: 25, stars: 4 } },
  3: { tier: 3, name: 'Tea & Fruit Lattes', day: 5, classic: { revenue: 75, stars: 8 } },
  4: { tier: 4, name: 'Cakes & Signature Crumbles', day: 7, classic: { revenue: 140, stars: 12 } },
}

export type UnlockProgress = {
  mode: Mode
  day: number
  revenue: number       // cumulative completed-day revenue (Journal), never wallet bank
  stars: number
  journalCount: number  // number of completed days recorded in Café Journal
}

export type UnlockStatus = {
  unlocked: boolean
  reason: string
  needDay?: number
  needRevenue?: number
  needStars?: number
}

/** Live progression snapshot from the active save slot's stores. */
export function currentProgress(overrides?: Partial<UnlockProgress>): UnlockProgress {
  const d = useDay.getState()
  const days = useJournal.getState().days
  return {
    mode: currentMode(),
    day: d.day,
    revenue: overview(days).revenue,
    stars: d.stars,
    journalCount: days.length,
    ...overrides,
  }
}

export function normalizeProgress(p: number | UnlockProgress): UnlockProgress {
  return typeof p === 'number' ? currentProgress({ day: p }) : p
}

/** Authoritative check for a tier or custom day/tier requirement. */
export function unlockStatus(req: { tier?: TierId; unlockDay?: number }, progOrDay: number | UnlockProgress): UnlockStatus {
  const p = normalizeProgress(progOrDay)
  const rule = req.tier ? TIERS[req.tier] : undefined
  const minDay = Math.max(req.unlockDay ?? 1, rule?.day ?? 1)

  if (p.day < minDay) {
    return { unlocked: false, reason: `Day ${minDay}`, needDay: minDay }
  }

  // Zen (and Story while calm) unlock strictly by day.
  if (p.mode !== 'classic' || !rule || (rule.classic.revenue <= 0 && rule.classic.stars <= 0)) {
    return { unlocked: true, reason: '' }
  }

  // Legacy V1 saves (before Journal existed) at Day 2+ retain day-based unlocks so Day 7+ players aren't locked out.
  if (p.journalCount === 0 && p.day > 1) {
    return { unlocked: true, reason: '' }
  }

  const needRev = Math.max(0, Math.ceil(rule.classic.revenue - p.revenue))
  const needStars = Math.max(0, rule.classic.stars - p.stars)
  if (needRev === 0 && needStars === 0) {
    return { unlocked: true, reason: '' }
  }

  const parts: string[] = []
  if (needRev > 0) parts.push(`${rule.classic.revenue} Kozens earned`)
  if (needStars > 0) parts.push(`${rule.classic.stars} stars`)
  return {
    unlocked: false,
    reason: parts.join(' · '),
    needRevenue: needRev || undefined,
    needStars: needStars || undefined,
  }
}

export const isTierUnlocked = (tier: TierId, progOrDay: number | UnlockProgress): boolean =>
  unlockStatus({ tier }, progOrDay).unlocked
