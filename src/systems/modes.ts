import { listSlots, modeOf, type Mode } from './saves'

// ── Game modes ─────────────────────────────────────────────────────────────────────────────
// The ONE place that says what each mode changes. Gameplay code asks `rules().something` and
// never checks a mode name itself, so a new mode (or a tweak) is a change to this table only.
//
//   zen      the calm launch game: your café, no targets, no grades
//   classic  the same café with stakes: daily targets, moods that cost you, a score (systems/classic/)
//   story    Mira, Theo and Juno (chapters arrive in December); plays like Zen until then
export type Rules = {
  targets: boolean        // daily revenue / customers / satisfaction objectives
  moodPay: boolean        // a customer's mood at hand-over changes what they pay
  reviews: boolean        // very unhappy customers can leave a bad review
  score: boolean          // the end-of-day score out of 100
  day3Notice: boolean     // the one-time "customers have expectations now" notice before Day 3
}
const RULES: Record<Mode, Rules> = {
  zen: { targets: false, moodPay: false, reviews: false, score: false, day3Notice: false },
  classic: { targets: true, moodPay: true, reviews: true, score: true, day3Notice: true },
  story: { targets: false, moodPay: false, reviews: false, score: false, day3Notice: false },
}

// Zen difficulty (picked when a Zen save is made; per slot, key bwc.difficulty). It never escalates by day.
//   easy: customers never run out of patience · normal: today's Zen · hard: patience drains faster
export type Difficulty = 'easy' | 'normal' | 'hard'
export const DIFFICULTY_KEY = 'bwc.difficulty'
const PATIENCE: Record<Difficulty, number> = { easy: 0, normal: 1, hard: 1.35 }
export function difficulty(): Difficulty {
  try { const d = localStorage.getItem(DIFFICULTY_KEY); return d === 'easy' || d === 'hard' ? d : 'normal' } catch { return 'normal' }
}
/** how fast a waiting customer's patience drains (0 = never). Classic always plays at normal speed. */
export const patienceRate = (): number => (currentMode() === 'classic' ? 1 : PATIENCE[difficulty()])

/** the mode of the save being played (an old save with no mode plays like Zen) */
export function currentMode(): Mode {
  try { const a = listSlots().active; return (a && modeOf(a)) || 'zen' } catch { return 'zen' }
}
/** what the current mode switches on */
export const rules = (m: Mode = currentMode()): Rules => RULES[m] ?? RULES.zen
