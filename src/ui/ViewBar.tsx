import { useState } from 'react'
import { useGame, type CamMode } from '../systems/store'
import { navSpot, useNavTut } from './NavTutorial'
import { TOUCH } from '../systems/CameraRig'
import { Glyph } from './glyphs'

// Three ways to look at your café, any time (even mid-day): Explore (third person), First person (your own eyes)
// and the Dollhouse. The camera glides between them. At a station (the bar, the cake bench) there's no bar here:
// you got there by taking an order, and you leave by serving it.
const VIEWS: { id: CamMode; icon: string; label: string; key: string }[] = [
  { id: 'walk', icon: '🚶', label: 'Explore', key: '1' },
  { id: 'fp', icon: '👁', label: 'First person', key: '2' },
  { id: 'dollhouse', icon: '🏠', label: 'Dollhouse', key: '3' },
]
export let lastFoot: CamMode = 'walk' // where serving a drink brings you back to
if (typeof window !== 'undefined') window.addEventListener('keydown', (e) => {
  const g = useGame.getState(); if (!VIEWS.some((v) => v.id === g.mode)) return
  if ((e.target as HTMLElement)?.tagName === 'INPUT') return
  const v = VIEWS.find((v) => v.key === e.key); if (v) { if (v.id !== 'dollhouse') lastFoot = v.id; g.setMode(v.id) }
})
export function ViewBar() {
  const mode = useGame((s) => s.mode), setMode = useGame((s) => s.setMode)
  const [open, setOpen] = useState(true)
  useNavTut((t) => t.step) // re-render when the tour moves on
  const spot = navSpot()
  if (!VIEWS.some((v) => v.id === mode)) return null
  if (!TOUCH) {
    return (
      <div className={'viewbar' + (open ? '' : ' compact')}>
        {open && VIEWS.map((v) => <button key={v.id} className={(v.id === mode ? 'on' : '') + (v.id === spot && v.id !== mode ? ' spot' : '')} onClick={() => { if (v.id !== 'dollhouse') lastFoot = v.id; setMode(v.id) }}>
          <span className="vb-i"><Glyph e={v.icon} /></span>{v.label}<kbd>{v.key}</kbd></button>)}
        <button className="vb-toggle" onClick={() => setOpen((o) => !o)} title={open ? 'Collapse view bar' : 'Show views'} aria-label="Toggle view selector">
          {open ? '✕' : '👁 Views'}
        </button>
      </div>
    )
  }
  const i = VIEWS.findIndex((v) => v.id === mode), cur = VIEWS[i], next = VIEWS[(i + 1) % VIEWS.length]
  return (
      <button className={'viewcycle' + (spot && spot !== mode ? ' spot' : '')} onClick={() => { if (next.id !== 'dollhouse') lastFoot = next.id; setMode(next.id) }}>
        <span className="vc-i"><Glyph e={cur.icon} /></span><b>{cur.label}</b>
        <span className="vc-dots">{VIEWS.map((v) => <i key={v.id} className={v.id === mode ? 'on' : ''} />)}</span>
        <small>tap: <Glyph e={next.icon} /> {next.label}</small>
      </button>
    )
}
