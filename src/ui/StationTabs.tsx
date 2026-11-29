import { useEffect, useState } from 'react'
import { useGame, type CamMode } from '../systems/store'
import { useDay } from '../systems/day'
import { useKitchen } from '../systems/kitchen'
import { TOUCH } from '../systems/CameraRig'
import { frontOrder } from './TakeOrder'
import { lastFoot } from './ViewBar'
import { Glyph } from './glyphs'

// Station tabs (borrowed from flat café games, 27 Nov): one tap jumps between the café floor, the coffee bar, the
// kitchen and the cake bench, so the day never stalls while you walk. Walking stays for exploring.
// A dot marks the station where work is waiting (the front customer's order, or empty batter tubs).
type Tab = { id: 'cafe' | CamMode; icon: string; label: string; key: string }
const TABS: Tab[] = [
  { id: 'cafe', icon: '🏠', label: 'Café', key: 'Z' },
  { id: 'pov', icon: '☕', label: 'Coffee', key: 'X' },
  { id: 'kitchen', icon: '🥣', label: 'Kitchen', key: 'C' },
  { id: 'cake', icon: '🎂', label: 'Cakes', key: 'V' },
]
const STATIONS: CamMode[] = ['pov', 'kitchen', 'cake']
const go = (t: Tab) => useGame.getState().setMode(t.id === 'cafe' ? lastFoot : t.id)
const onFloor = (m: CamMode) => m === 'walk' || m === 'fp' || m === 'dollhouse'

if (typeof window !== 'undefined') window.addEventListener('keydown', (e) => {
  if ((e.target as HTMLElement)?.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return
  const m = useGame.getState().mode; if (!onFloor(m) && !STATIONS.includes(m)) return
  const t = TABS.find((t) => t.key === e.key.toUpperCase()); if (t) go(t)
})

export function StationTabs({ inline = false }: { inline?: boolean }) {
  const mode = useGame((s) => s.mode), phase = useDay((d) => d.phase), batter = useKitchen((k) => k.batter)
  const [, tick] = useState(0)
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 400); return () => clearInterval(id) }, [])
  if (!onFloor(mode) && !STATIONS.includes(mode)) return null
  const o = frontOrder(), open = phase === 'open' || phase === 'closing'
  const lowBatter = Object.values(batter).some((n) => n < 3)
  const waiting: Record<string, boolean> = { pov: open && !!o && !o.cake, cake: open && !!o?.cake, kitchen: open && !!o?.cake && lowBatter }
  const on = (t: Tab) => (t.id === 'cafe' ? onFloor(mode) : t.id === mode)
  return (
    <nav className={'stationtabs' + (inline ? ' inline' : TOUCH ? ' touch' : '')} aria-label="stations">
      {TABS.map((t) => (
        <button key={t.id} className={(on(t) ? 'on' : '') + (waiting[t.id] && !on(t) ? ' wait' : '')} onClick={() => go(t)} aria-current={on(t) ? 'page' : undefined}>
          <span className="st-i"><Glyph e={t.icon} /></span><span className="st-l">{t.label}</span>{!TOUCH && !inline && <kbd>{t.key}</kbd>}
          {waiting[t.id] && !on(t) && <i className="st-dot" />}
        </button>
      ))}
    </nav>
  )
}
