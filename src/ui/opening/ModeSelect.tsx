import { useEffect, useRef, useState } from 'react'
import { useOpening, dioTouch, type DioramaSel, type Place } from './store'
import type { Difficulty } from '../../systems/modes'
import type { Mode } from '../../systems/saves'
import { sfx } from '../../systems/sound'
import { TOUCH } from '../../systems/CameraRig'

// The mode-selection screen's 2D layer, over the diorama: a hint in the overview, and once a place is chosen, a
// paper page with what that mode is and an Enter. Keyboard: ← → move between places, Enter goes in, Esc goes back.
const ORDER: DioramaSel[] = ['classic', 'zen', 'story']
const PAGES: Record<Exclude<DioramaSel, 'overview'>, { title: string; lines: string[] }> = {
  classic: { title: 'Classic', lines: ['The café is busy, and it’s yours to run.', 'Every day brings targets, guests who notice the wait, and a score each evening.'] },
  zen: { title: 'Zen', lines: ['The same café, at your own pace.', 'No targets and no scores. Brew, serve your neighbours, and enjoy it.'] },
  story: { title: 'Story Mode', lines: ['Mira, Theo and Juno have a story to tell.', 'The tent opens in December.'] },
}
const FOCUS_LINE = { classic: 'Classic · run the busy café: daily targets, guests who notice the wait, a score each evening', zen: 'Zen · the same café at your own pace: no targets, no scores', story: 'Story · Mira, Theo and Juno’s tale, in the tent' }
const DIFFS: { id: Difficulty; title: string; sub: string }[] = [
  { id: 'easy', title: 'Easy', sub: 'guests wait as long as it takes' },
  { id: 'normal', title: 'Normal', sub: 'from Day 3 guests notice the wait' },
  { id: 'hard', title: 'Hard', sub: 'patience runs out sooner' },
]

export function ModeSelect({ onEnter, onBack }: { onEnter: (mode: Mode, diff?: Difficulty) => void; onBack: () => void }) {
  const sel = useOpening((o) => o.sel), set = useOpening((o) => o.set), focus = useOpening((o) => o.focus), setFocus = useOpening((o) => o.setFocus)
  const [diff, setDiff] = useState<Difficulty>('normal')
  const go = (s: DioramaSel) => { if (s !== sel) sfx.tap(); set(s) }
  const enter = () => { if (sel === 'classic') onEnter('classic'); else if (sel === 'zen') onEnter('zen', diff) }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const s = useOpening.getState().sel, f = useOpening.getState().focus
      if (s === 'overview' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { const L = ['zen', 'classic', 'story'] as const, i = f ? L.indexOf(f) : (e.key === 'ArrowRight' ? -1 : 3); setFocus(L[(i + (e.key === 'ArrowRight' ? 1 : -1) + 3) % 3]); sfx.tap() }
      else if (e.key === 'Enter') { if (s === 'overview') go(f ?? 'classic'); else enter() }
      else if (e.key === 'Escape') { if (s === 'overview') onBack(); else go('overview') }
      else return
      e.preventDefault(); e.stopImmediatePropagation()
    }
    window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true)
  })
  const page = sel === 'overview' ? null : PAGES[sel]
  const drag0 = useRef<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false })
  const cycleFocus = (dir: -1 | 1) => {
    const L: readonly Place[] = ['zen', 'classic', 'story']
    const cur = useOpening.getState().focus
    const i = cur ? L.indexOf(cur) : (dir > 0 ? -1 : 3)
    setFocus(L[(i + dir + 3) % 3])
    sfx.tap()
  }
  useEffect(() => {
    const onPD = (e: PointerEvent) => {
      const target = e.target
      if (target instanceof Element && target.closest('button, .dio-page')) return
      drag0.current = { x: e.clientX, y: e.clientY, active: true }
      dioTouch.dragging = false
    }
    const onPM = (e: PointerEvent) => {
      if (!drag0.current.active) return
      if (Math.hypot(e.clientX - drag0.current.x, e.clientY - drag0.current.y) > 12) dioTouch.dragging = true
    }
    const onPU = (e: PointerEvent) => {
      if (!drag0.current.active) return
      const dx = e.clientX - drag0.current.x
      drag0.current.active = false
      if (dioTouch.dragging) {
        dioTouch.lastUp = performance.now()
        dioTouch.dragging = false
        if (useOpening.getState().sel === 'overview' && Math.abs(dx) > 36) cycleFocus(dx < 0 ? 1 : -1)
      }
    }
    window.addEventListener('pointerdown', onPD, true)
    window.addEventListener('pointermove', onPM, true)
    window.addEventListener('pointerup', onPU, true)
    window.addEventListener('pointercancel', onPU, true)
    return () => {
      window.removeEventListener('pointerdown', onPD, true)
      window.removeEventListener('pointermove', onPM, true)
      window.removeEventListener('pointerup', onPU, true)
      window.removeEventListener('pointercancel', onPU, true)
    }
  }, [setFocus])
  return (
    <div className="dio-ui">
      {!page && <div className="dio-scroll" aria-live="polite"><b>Choose your journey</b>
        {focus ? <><span className="ds-focus">{FOCUS_LINE[focus]}</span><small>{focus === 'story' ? 'coming in December' : (TOUCH ? 'tap a mode below or its sign' : 'click the sign or press Enter to choose')}</small></>
          : <><span>The same café, different ways to live the café life.</span><small>{TOUCH ? 'swipe left/right or tap a mode below' : 'point at a sign, or use ← → and Enter'}</small></>}
        <div className="dio-chips" role="group" aria-label="Choose a mode">
          <button className={focus === 'zen' ? 'on' : ''} onClick={() => go('zen')}>Zen</button>
          <button className={focus === 'classic' ? 'on' : ''} onClick={() => go('classic')}>Classic</button>
          <button className={focus === 'story' ? 'on' : ''} onClick={() => go('story')}>Story <small>soon</small></button>
        </div>
      </div>}
      {page && (
        <div className={'dio-page ' + sel} key={sel}>
          <div className="dp-title">{page.title}{sel === 'story' && <em>coming soon</em>}</div>
          {page.lines.map((l) => <p key={l}>{l}</p>)}
          {sel === 'zen' && <div className="dp-diff" role="radiogroup" aria-label="how busy should it feel">{DIFFS.map((d) => (
            <button key={d.id} role="radio" aria-checked={diff === d.id} className={diff === d.id ? 'on' : ''} onClick={() => { setDiff(d.id); sfx.tap() }}><b>{d.title}</b><small>{d.sub}</small></button>))}</div>}
          <div className="dp-row">
            <button className="dp-back" onClick={() => go('overview')}>← all places</button>
            {sel !== 'story' && <button className="dp-enter" onClick={enter}>Enter</button>}
          </div>
        </div>
      )}
      <button className="dio-close" onClick={onBack}>← menu</button>
    </div>
  )
}
