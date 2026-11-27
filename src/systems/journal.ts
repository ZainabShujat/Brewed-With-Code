import { create } from 'zustand'
import { useDay, type DayStats } from './day'
import { currentMode } from './modes'
import { listSlots } from './saves'
import { todaysTargets } from './classic/store'
import { dayScore, satisfaction, customersToday } from './classic/service'
import { toRose } from './money'
import type { Targets } from './classic/targets'
import type { Mode } from './saves'

// ── The Café Journal: one permanent record per completed business day ───────────────────────
// A progress key (saves.ts), so every save slot keeps its own history and Zen and Classic never mix.
// Records are SNAPSHOTS taken the moment a day closes: they never change later, even if prices or menus do.
// One record per day (re-closing or reloading never adds a second); a day interrupted mid-way adds nothing.
export const JOURNAL_KEY = 'bwc.journal'

export type DayRecord = {
  id: string; slot: number | null; mode: Mode; day: number; completedAt: number
  revenue: number; tips: number; served: number; cakes: number; perfect: number
  happy: number; neutral: number; unhappy: number; leftEarly: number; abandoned: number; badReviews: number
  satisfaction: number | null
  // Classic graded days only
  targets: Targets | null
  met: { revenue: boolean; customers: boolean; satisfaction: boolean } | null
  score: number | null; strongest: string | null; weakest: string | null
}

const n = (v: number | undefined) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)

/** build a day's record from what happened (pure: tests use it directly) */
export function buildRecord(t: Partial<DayStats>, day: number, mode: Mode, slot: number | null, targets: Targets | null, now: number): DayRecord {
  const s = { served: n(t.served), perfect: n(t.perfect), coins: n(t.coins), tips: n(t.tips), happy: n(t.happy), neutral: n(t.neutral), unhappy: n(t.unhappy), leftEarly: n(t.leftEarly), abandoned: n(t.abandoned) }
  const sat = satisfaction(s), sc = targets ? dayScore(s, targets) : null, revenue = toRose(s.coins + s.tips)
  return {
    id: `${slot ?? 'x'}-${day}`, slot, mode, day, completedAt: now,
    revenue, tips: toRose(s.tips), served: s.served, cakes: n(t.cakes), perfect: s.perfect,
    happy: s.happy, neutral: s.neutral, unhappy: s.unhappy, leftEarly: s.leftEarly, abandoned: s.abandoned, badReviews: n(t.badReviews),
    satisfaction: sat, targets,
    met: targets ? { revenue: revenue >= targets.revenue, customers: s.served >= targets.customers, satisfaction: (sat ?? 0) >= targets.satisfaction } : null,
    score: sc ? sc.score : null, strongest: sc ? sc.strongest.label : null, weakest: sc ? sc.weakest.label : null,
  }
}
export const customersOf = (r: DayRecord) => customersToday({ served: r.served, perfect: r.perfect, coins: 0, tips: 0, happy: r.happy, neutral: r.neutral, unhappy: r.unhappy, leftEarly: r.leftEarly, abandoned: r.abandoned })

/** add a record unless that day is already in (exactly once per day) */
export const addOnce = (list: DayRecord[], r: DayRecord) => (list.some((x) => x.day === r.day) ? list : [...list, r].sort((a, b) => a.day - b.day))

const read = (): DayRecord[] => {
  try { const v = JSON.parse(localStorage.getItem(JOURNAL_KEY) || '[]'); return Array.isArray(v) ? v.filter((r) => r && typeof r.day === 'number') : [] } catch { return [] }
}
type J = { days: DayRecord[]; reload: () => void; close: (r: DayRecord) => void }
export const useJournal = create<J>((set, get) => ({
  days: typeof localStorage === 'undefined' ? [] : read(),
  reload: () => set({ days: read() }), // after switching save slot
  close: (r) => { const days = addOnce(get().days, r); if (days === get().days) return
    set({ days }); try { localStorage.setItem(JOURNAL_KEY, JSON.stringify(days)) } catch { /* private mode: the card still shows */ } },
}))

/** the overview at the top of the Journal */
export function overview(days: DayRecord[]) {
  const best = days.reduce<DayRecord | null>((b, r) => (!b || r.revenue > b.revenue ? r : b), null)
  const sats = days.map((r) => r.satisfaction).filter((v): v is number => v !== null)
  return { completed: days.length, customers: days.reduce((a, r) => a + r.served, 0), revenue: toRose(days.reduce((a, r) => a + r.revenue, 0)),
    bestDay: best, bestSatisfaction: sats.length ? Math.max(...sats) : null }
}

// the moment a day closes (closing → results), snapshot it. A save loaded straight into its results screen
// (resumed) doesn't count as closing, so reloading can never add a record.
if (typeof window !== 'undefined') {
  let was = useDay.getState().phase
  useDay.subscribe((d) => {
    if (was === 'closing' && d.phase === 'results') {
      let slot: number | null = null; try { slot = listSlots().active ?? null } catch { /* no index yet */ }
      useJournal.getState().close(buildRecord(d.today, d.day, currentMode(), slot, todaysTargets(), Date.now()))
    }
    was = d.phase
  })
  ;(window as unknown as { __journal: typeof useJournal }).__journal = useJournal
}
