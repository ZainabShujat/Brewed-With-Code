import { create } from 'zustand'

// The storybook opening (28 Nov): which part of it is showing, and what's selected in the diorama.
// Kept apart from gameplay state: nothing here is saved with a café.
export type DioramaSel = 'overview' | 'classic' | 'zen' | 'story'
// `focus`: the place you're pointing at or have moved to with the keys (its sign glows, its path warms, the panel
// describes it); `sel`: the place you chose (the camera goes there and its page opens)
export type Place = Exclude<DioramaSel, 'overview'>
type Opening = { on: boolean; sel: DioramaSel; focus: Place | null; set: (sel: DioramaSel) => void; setFocus: (f: Place | null) => void; open: () => void; close: () => void }
export const useOpening = create<Opening>((set) => ({
  on: false, sel: 'overview', focus: null,
  set: (sel) => set({ sel, focus: sel === 'overview' ? null : sel }),
  setFocus: (focus) => set({ focus }),
  open: () => set({ on: true, sel: 'overview', focus: null }),
  close: () => set({ on: false, sel: 'overview', focus: null }),
}))

/** the prologue comic plays once per browser (a setting, not progress) */
export const INTRO_KEY = 'bwc.intro.seen'
export const introSeen = () => { try { return localStorage.getItem(INTRO_KEY) === '1' } catch { return true } }
export const markIntroSeen = () => { try { localStorage.setItem(INTRO_KEY, '1') } catch { /* private mode: it just plays again */ } }

if (typeof window !== 'undefined') (window as unknown as { __opening: typeof useOpening }).__opening = useOpening

/** shared touch-drag guard so swiping across the 3D garden never triggers an accidental signpost click */
export const dioTouch = { dragging: false, lastUp: 0 }
