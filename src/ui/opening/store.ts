import { create } from 'zustand'

// The storybook opening (28 Nov): which part of it is showing, and what's selected in the diorama.
// Kept apart from gameplay state: nothing here is saved with a café.
export type DioramaSel = 'overview' | 'classic' | 'zen' | 'story'
type Opening = { on: boolean; sel: DioramaSel; set: (sel: DioramaSel) => void; open: () => void; close: () => void }
export const useOpening = create<Opening>((set) => ({
  on: false, sel: 'overview',
  set: (sel) => set({ sel }),
  open: () => set({ on: true, sel: 'overview' }),
  close: () => set({ on: false, sel: 'overview' }),
}))

/** the prologue comic plays once per browser (a setting, not progress) */
export const INTRO_KEY = 'bwc.intro.seen'
export const introSeen = () => { try { return localStorage.getItem(INTRO_KEY) === '1' } catch { return true } }
export const markIntroSeen = () => { try { localStorage.setItem(INTRO_KEY, '1') } catch { /* private mode: it just plays again */ } }

if (typeof window !== 'undefined') (window as unknown as { __opening: typeof useOpening }).__opening = useOpening
