import { create } from 'zustand'
import { useLearned, knows } from './learned'
import { useDay } from './day'
import { sfx } from './sound'

export type TourStepId =
  | 'glasses'
  | 'milks'
  | 'extras'
  | 'mat'
  | 'machine'
  | 'grinder'
  | 'goLeft'
  | 'syrups'
  | 'cream'
  | 'shakers'
  | 'goRight'

export type TourStep = {
  id: TourStepId
  side: 'prep' | 'finish'
  title: string
  text: string
  waitAction?: 'left' | 'right'
}

export const TOUR_STEPS: readonly TourStep[] = [
  { id: 'glasses', side: 'prep', title: 'Glasses', text: 'Pick a glass size: Small, Medium, or Large.' },
  { id: 'milks', side: 'prep', title: 'Milk Bottles', text: 'Choose Almond, Oat, or Whole milk for the pitcher.' },
  { id: 'extras', side: 'prep', title: 'Ingredients', text: 'Chocolate sauce, matcha, chai, and hot water live here.' },
  { id: 'mat', side: 'prep', title: 'Preparation Mat', text: 'Place your glass here to build every drink.' },
  { id: 'machine', side: 'prep', title: 'Espresso Machine', text: 'Hold the machine to pull fresh espresso shots.' },
  { id: 'grinder', side: 'prep', title: 'Grinder', text: 'Hold the grinder to grind fresh beans before pulling a shot.' },
  { id: 'goLeft', side: 'prep', title: 'Other Counter', text: 'The finishing counter is to the LEFT. Tap ◀ to walk over!', waitAction: 'left' },
  { id: 'syrups', side: 'finish', title: 'Syrups & Drizzles', text: 'Add vanilla, caramel, hazelnut, brown sugar, berry, or drizzle.' },
  { id: 'cream', side: 'finish', title: 'Cream & Mallows', text: 'Top drinks with whipped cream or marshmallows.' },
  { id: 'shakers', side: 'finish', title: 'Shakers & Toppings', text: 'Finish with cocoa, cinnamon, sprinkles, cookies, or nuts.' },
  { id: 'goRight', side: 'finish', title: 'Back to Prep', text: 'All set! Head back RIGHT to the main counter using ▶.', waitAction: 'right' },
]

type TourState = {
  active: boolean
  step: number
  startIfNeeded: () => void
  next: () => void
  onBarSideChange: (side: 'prep' | 'finish') => void
  skip: () => void
  complete: () => void
}

export const useTour = create<TourState>((set, get) => ({
  active: false,
  step: 0,
  startIfNeeded: () => {
    const st = get()
    if (st.active || knows('barTour') || useDay.getState().day !== 1) return
    set({ active: true, step: 0 })
  },
  next: () => {
    const st = get()
    if (!st.active) return
    const cur = TOUR_STEPS[st.step]
    if (cur?.waitAction) return
    try { sfx.tap() } catch { /* tests */ }
    if (st.step + 1 >= TOUR_STEPS.length) {
      get().complete()
    } else {
      set({ step: st.step + 1 })
    }
  },
  onBarSideChange: (side) => {
    const st = get()
    if (!st.active) return
    const cur = TOUR_STEPS[st.step]
    if (cur?.waitAction === 'left' && side === 'finish') {
      set({ step: st.step + 1 })
    } else if (cur?.waitAction === 'right' && side === 'prep') {
      get().complete()
    }
  },
  skip: () => {
    try { sfx.tap() } catch { /* tests */ }
    get().complete()
  },
  complete: () => {
    useLearned.getState().mark('barTour')
    set({ active: false, step: 0 })
  },
}))
