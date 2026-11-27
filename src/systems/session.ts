import { useDay } from './day'
import { useShop } from './shop'

// Mid-day save & resume (27 Nov). Before: today's tally only reached the bank when you closed up for the night, so
// leaving mid-day lost the open café, the time left and everything earned today. Now "today" is its own small save,
// written the moment anything in it changes (every serve, every coin), so it is current even when a phone kills the
// tab without warning (no reliance on beforeunload; saves.ts also commits the slot on pagehide / hidden / every 30 s).
//
// It is only ever RESTORED, never re-applied: coins are added once, at the moment you serve; reloading puts back the
// tally as it was, so nothing can be paid twice. A save from another day (or a corrupt one) is ignored.
// Half-made drinks and the queue are not restored: the café reopens with fresh customers walking in.
export const SESSION_KEY = 'bwc.session'
const V = 1
type Session = { v: number; day: number; phase: 'open' | 'closing' | 'results'; left: number
  today: ReturnType<typeof useDay.getState>['today']; shop: { coins: number; served: number }; t: number }

const read = (): Session | null => {
  try { const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')
    if (!s || s.v !== V || typeof s.day !== 'number' || !s.today || !['open', 'closing', 'results'].includes(s.phase)) return null
    return s } catch { return null }
}
let writing = true
function write() {
  if (!writing) return
  const d = useDay.getState(), sh = useShop.getState()
  try {
    if (d.phase === 'idle') { localStorage.removeItem(SESSION_KEY); return } // between days: nothing in flight
    const s: Session = { v: V, day: d.day, phase: d.phase, left: d.left, today: d.today, shop: { coins: sh.coins, served: sh.served }, t: Date.now() }
    localStorage.setItem(SESSION_KEY, JSON.stringify(s))
  } catch { /* private mode / full: the end-of-day save still works */ }
}

/** Continue: if today was left mid-way, put it back (the café open, the time left, today's tally). Returns true if resumed. */
export function resumeSession(): boolean {
  const s = read(), d = useDay.getState()
  if (!s || s.day !== d.day || d.phase !== 'idle') return false
  writing = false
  useDay.setState({ phase: s.phase, left: s.left, today: { ...d.today, ...s.today } })
  useShop.setState({ coins: s.shop.coins, served: s.shop.served })
  if (s.phase !== 'results') useShop.getState().openShop(true)
  writing = true; write()
  return true
}

// write on every change to what "today" means (the stores notify on each serve / coin / phase change)
let last = ''
const sig = () => { const d = useDay.getState(), sh = useShop.getState(); return JSON.stringify([d.day, d.phase, Math.round(d.left / 5), d.today, sh.coins, sh.served]) }
const onChange = () => { const k = sig(); if (k !== last) { last = k; write() } }
useDay.subscribe(onChange); useShop.subscribe(onChange)
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', write)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') write() })
  ;(window as unknown as { __session: object }).__session = { read, resumeSession, write }
}
