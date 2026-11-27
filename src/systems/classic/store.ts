import { create } from 'zustand'
import { useDay } from '../day'
import { useTodayMenu } from '../todaymenu'
import { byId } from '../../data/menu'
import { rules } from '../modes'
import { targetsFor, type Targets } from './targets'

// ── Classic Mode state for the current save (a progress key in saves.ts, so it's per slot) ──
// `targets` are FROZEN when the day opens: changing the menu mid-day can't move the goalposts,
// and a reload mid-day restores the same targets. `day3Seen` records the one-time notice.
const KEY = 'bwc.classic'
type Saved = { targets: Targets | null; day3Seen: boolean }
const load = (): Saved => {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) return { targets: s.targets ?? null, day3Seen: !!s.day3Seen } } catch { /* corrupt: fresh */ }
  return { targets: null, day3Seen: false }
}
const persist = (s: Saved) => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* private mode */ } }

type S = Saved & { openDay: (day: number) => void; seeDay3: () => void }
export const useClassic = create<S>((set, get) => ({
  ...(typeof localStorage === 'undefined' ? { targets: null, day3Seen: false } : load()),
  /** called as a business day opens: fix today's targets (Classic only; once per day) */
  openDay: (day) => {
    if (!rules().targets) return
    if (get().targets?.day === day) return // already set for today (e.g. resumed)
    const prices = useTodayMenu.getState().ids.map((id) => byId(id)?.price ?? 0)
    const targets = targetsFor(day, prices); set({ targets }); persist({ targets, day3Seen: get().day3Seen })
  },
  seeDay3: () => { set({ day3Seen: true }); persist({ targets: get().targets, day3Seen: true }) },
}))

/** today's targets, if Classic and it's a graded day that has opened */
export const todaysTargets = (): Targets | null => { const t = useClassic.getState().targets; return t && t.day === useDay.getState().day ? t : null }

// fix the targets the moment a day opens (phase idle → open)
if (typeof window !== 'undefined') {
  let was = useDay.getState().phase
  useDay.subscribe((d) => { if (was !== 'open' && d.phase === 'open') useClassic.getState().openDay(d.day); was = d.phase })
  ;(window as unknown as { __classic: typeof useClassic }).__classic = useClassic
}
