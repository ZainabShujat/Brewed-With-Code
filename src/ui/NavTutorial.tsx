import { useEffect, useRef, useState } from 'react'
import { create } from 'zustand'
import { useGame, onFoot } from '../systems/store'
import { useDay } from '../systems/day'
import { view, TOUCH } from '../systems/CameraRig'
import { sfx } from '../systems/sound'
import { KozieAvatar } from './TutorialBubble'

// Kozie shows you round, one small thing at a time, the first time you're on your feet: look around, walk, the three
// views, then open up at the door and take your first order. Every step waits for you to actually do it (no walls of
// text), and the words match your device: mouse + keys on a PC, fingers on a phone. Saved, so it runs once.
const KEY = 'bwc.navtut.done'
const saved = () => { try { return localStorage.getItem(KEY) === '1' } catch { return false } }
const q = typeof location !== 'undefined' ? location.search : ''
type NavTut = { step: number; done: boolean; skip: () => void; next: () => void }
export const useNavTut = create<NavTut>((set, get) => ({
  step: 0, done: q.includes('snap') || q.includes('embed') ? true : saved(),
  skip: () => { try { localStorage.setItem(KEY, '1') } catch { /* private mode */ } set({ done: true }) },
  next: () => { const n = get().step + 1; sfx.good(); if (n >= STEPS.length) get().skip(); else set({ step: n }) },
}))
if (typeof window !== 'undefined') (window as unknown as { __navtut: typeof useNavTut }).__navtut = useNavTut

type Step = { pc: string; phone: string; done: (s: Snap) => boolean; spot?: string }
type Snap = { yaw: number; moved: number; mode: string; phase: string; order: boolean }
const STEPS: Step[] = [
  { pc: "Hi, I'm Kozie! Look around: drag with the mouse (or ← →).", phone: "Hi, I'm Kozie! Swipe with 2 fingers to look around.", done: (s) => Math.abs(s.yaw) > 0.9 },
  { pc: 'Walk with W A S D (Shift to run).', phone: 'Drag anywhere on the floor to walk, or tap a spot.', done: (s) => s.moved > 1.2 },
  { pc: 'Try First person (2) in the top right.', phone: 'Tap the view button to switch to First person.', done: (s) => s.mode === 'fp', spot: 'fp' },
  { pc: 'Try Dollhouse (3) to see the whole café.', phone: 'Tap the view button again for Dollhouse.', done: (s) => s.mode === 'dollhouse', spot: 'dollhouse' },
  { pc: 'Press 1 (Explore) to get back on your feet.', phone: 'Tap once more to return to Explore.', done: (s) => s.mode === 'walk', spot: 'walk' },
  { pc: 'Walk to the front door and press E to flip the sign to OPEN.', phone: 'Walk to the door and tap OPEN.', done: (s) => s.phase === 'open' },
  { pc: 'When a guest arrives at the counter, press E or click Take order.', phone: 'When a guest reaches the counter, tap Take order.', done: (s) => s.mode === 'pov' || s.mode === 'cake' },
]
/** which view button Kozie wants you to press (it glows) */
export const navSpot = () => { const t = useNavTut.getState(); return t.done ? '' : STEPS[t.step]?.spot ?? '' }

export function NavTutorial() {
  const t = useNavTut(), mode = useGame((s) => s.mode)
  const [collapsed, setCollapsed] = useState(false)
  const [, tick] = useState(0), base = useRef({ yaw: view.yaw, x: 0, z: 0, step: -1 })
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 150); return () => clearInterval(id) }, [])
  const g = useGame.getState(), p = g.player
  if (base.current.step !== t.step) base.current = { yaw: view.yaw, x: p.x, z: p.z, step: t.step } // each step measures from where you were
  useEffect(() => {
    if (t.done) return
    const s: Snap = { yaw: view.yaw - base.current.yaw, moved: Math.hypot(p.x - base.current.x, p.z - base.current.z), mode, phase: useDay.getState().phase, order: false }
    if (STEPS[t.step].done(s)) t.next()
  })
  const phase = useDay.getState().phase, winding = !!(window as unknown as { __wind?: { getState: () => { on: boolean } } }).__wind?.getState().on
  const visible = !t.done && (onFoot(mode) || mode === 'dollhouse') && phase !== 'results' && !winding
  useEffect(() => {
    if (!visible) return
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t.next() }
      else if (e.key === 'k' || e.key === 'K') { e.preventDefault(); t.skip() }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [visible, t])
  if (!visible) return null // never on top of the day's end
  const st = STEPS[t.step]
  if (collapsed) {
    return (
      <button className="tut-pill" onClick={() => setCollapsed(false)} aria-label="Show getting around tutorial">
        <b>Kozie</b> · {t.step + 1}/{STEPS.length} ▾
      </button>
    )
  }
  return (
    <div className="tut navtut">
      <div className="tut-kozie"><KozieAvatar /></div>
      <div className="tut-bubble">
        <div className="tut-name">
          <span>Kozie<span> · {t.step + 1}/{STEPS.length}</span></span>
          <button className="tut-min" onClick={() => setCollapsed(true)} aria-label="Collapse tutorial">−</button>
        </div>
        <div className="tut-text" key={t.step}>{TOUCH ? st.phone : st.pc}</div>
        <div className="tut-acts">
          <button className="tut-next" onClick={t.next}>next ›{!TOUCH && <kbd>Enter</kbd>}</button>
          <button className="tut-skip" onClick={t.skip}>skip{!TOUCH && <kbd>K</kbd>}</button>
        </div>
      </div>
    </div>
  )
}
