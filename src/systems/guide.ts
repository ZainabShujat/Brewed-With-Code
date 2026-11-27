import { knows, useLearned } from './learned'
import { create } from 'zustand'

// The bar's step-by-step guidance (floating labels, the arrow, the step hints). Kozie's first two orders always guide
// you; from the third order on it's an option you can switch off (20 Nov). Remembered.
const KEY = 'bwc.guide'
const load = () => { try { const v = localStorage.getItem(KEY); return v === 'on' ? true : v === 'off' ? false : !knows('bar', 3) } catch { return true } }
// once you've served 3 drinks the guide steps back on its own (unless you chose it yourself)
export const useGuide = create<{ on: boolean; toggle: () => void }>((set, get) => ({
  on: load(),
  toggle: () => { const on = !get().on; try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch { /* private mode */ } set({ on }) },
}))

useLearned.subscribe((l) => { let v: string | null = null; try { v = localStorage.getItem(KEY) } catch { /* */ } if (v === null) useGuide.setState({ on: l.done.bar < 3 }) })
if (typeof window !== 'undefined') (window as unknown as { __guide: typeof useGuide }).__guide = useGuide
