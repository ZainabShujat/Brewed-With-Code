import { create } from 'zustand'

// Progressive tutorials (27 Nov). Each station remembers how many times you've finished its job in THIS save slot
// (bwc.learned is a progress key in saves.ts): drinks served at the bar, batters made in the kitchen, cakes boxed.
// Until you've done a station's job once, its help is spelled out; after that it steps back to a short label, and
// the bar's step-by-step guide switches itself off after Kozie's two lessons plus one order of your own (unless you
// turned it on yourself). Settings → "Show station tips again" brings everything back; How to Play is always there.
export type Station = 'bar' | 'barFinish' | 'barTour' | 'kitchen' | 'cake'
const KEY = 'bwc.learned'
const load = (): Record<Station, number> => {
  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); return { bar: +s.bar || 0, barFinish: +s.barFinish || 0, barTour: +s.barTour || 0, kitchen: +s.kitchen || 0, cake: +s.cake || 0 } }
  catch { return { bar: 0, barFinish: 0, barTour: 0, kitchen: 0, cake: 0 } }
}
type L = { done: Record<Station, number>; mark: (s: Station) => void; reset: () => void }
export const useLearned = create<L>((set, get) => ({
  done: load(),
  mark: (s) => { const done = { ...get().done, [s]: get().done[s] + 1 }; set({ done }); try { localStorage.setItem(KEY, JSON.stringify(done)) } catch { /* private mode */ } },
  reset: () => { const done = { bar: 0, barFinish: 0, barTour: 0, kitchen: 0, cake: 0 }; set({ done }); try { localStorage.setItem(KEY, JSON.stringify(done)); localStorage.removeItem('bwc.guide') } catch { /* private mode */ } },
}))
/** has the player finished this station's job at least `n` times? */
export const knows = (s: Station, n = 1) => useLearned.getState().done[s] >= n
if (typeof window !== 'undefined') (window as unknown as { __learned: typeof useLearned }).__learned = useLearned
