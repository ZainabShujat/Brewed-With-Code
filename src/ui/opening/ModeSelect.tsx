import { useEffect, useState } from 'react'
import { useOpening, type DioramaSel } from './store'
import type { Difficulty } from '../../systems/modes'
import type { Mode } from '../../systems/saves'
import { sfx } from '../../systems/sound'

// The mode-selection screen's 2D layer, over the diorama: a hint in the overview, and once a place is chosen, a
// paper page with what that mode is and an Enter. Keyboard: ← → move between places, Enter goes in, Esc goes back.
const ORDER: DioramaSel[] = ['classic', 'zen', 'story']
const PAGES: Record<Exclude<DioramaSel, 'overview'>, { title: string; lines: string[] }> = {
  classic: { title: 'Classic', lines: ['The café is busy, and it’s yours to run.', 'Every day brings targets, guests who notice the wait, and a score each evening.'] },
  zen: { title: 'Zen', lines: ['The same café, at your own pace.', 'No targets and no scores. Brew, serve your neighbours, and enjoy it.'] },
  story: { title: 'Story Mode', lines: ['Mira, Theo and Juno have a story to tell.', 'The tent opens in December.'] },
}
const DIFFS: { id: Difficulty; title: string; sub: string }[] = [
  { id: 'easy', title: 'Easy', sub: 'guests wait as long as it takes' },
  { id: 'normal', title: 'Normal', sub: 'from Day 3 guests notice the wait' },
  { id: 'hard', title: 'Hard', sub: 'patience runs out sooner' },
]

export function ModeSelect({ onEnter, onBack }: { onEnter: (mode: Mode, diff?: Difficulty) => void; onBack: () => void }) {
  const sel = useOpening((o) => o.sel), set = useOpening((o) => o.set)
  const [diff, setDiff] = useState<Difficulty>('normal')
  const go = (s: DioramaSel) => { if (s !== sel) sfx.tap(); set(s) }
  const enter = () => { if (sel === 'classic') onEnter('classic'); else if (sel === 'zen') onEnter('zen', diff) }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const s = useOpening.getState().sel, i = ORDER.indexOf(s as never)
      if (e.key === 'ArrowRight') go(ORDER[(i + 1) % 3] ?? 'classic')
      else if (e.key === 'ArrowLeft') go(ORDER[(i + 2) % 3] ?? 'story')
      else if (e.key === 'Enter') { if (s === 'overview') go('classic'); else enter() }
      else if (e.key === 'Escape') { if (s === 'overview') onBack(); else go('overview') }
      else return
      e.preventDefault(); e.stopImmediatePropagation()
    }
    window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true)
  })
  const page = sel === 'overview' ? null : PAGES[sel]
  return (
    <div className="dio-ui">
      {!page && <div className="dio-scroll"><b>Choose your journey</b><span>The same café, different ways to live the café life.</span><small>tap a sign, or use ← → and Enter</small></div>}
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
