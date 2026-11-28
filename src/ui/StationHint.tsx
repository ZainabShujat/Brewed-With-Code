import { useEffect, useState } from 'react'
import { useGame } from '../systems/store'
import { stationAt, TOUCH } from '../systems/CameraRig'
import { Glyph } from './glyphs'

// On foot at the bar or the cake bench: say how to step in (a click, a tap or E), so nobody needs to find Escape.
export function StationHint() {
  const mode = useGame((g) => g.mode), [st, setSt] = useState<'' | 'pov' | 'cake' | 'kitchen'>('')
  useEffect(() => { const id = setInterval(() => setSt(stationAt()), 250); return () => clearInterval(id) }, [])
  if (!st || (mode !== 'walk' && mode !== 'fp')) return null
  return <div className="stationhint"><Glyph e={st === 'pov' ? '☕' : st === 'kitchen' ? '🥣' : '🎂'} /> {TOUCH ? 'tap' : 'click'} to {st === 'pov' ? 'make coffee' : st === 'kitchen' ? 'mix batter' : 'bake cakes'}</div>
}
