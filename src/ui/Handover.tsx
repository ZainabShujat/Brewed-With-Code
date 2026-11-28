import { useEffect, useState } from 'react'
import { useCake } from '../systems/cake'
import { cakeSvg } from './cakeSvg'
import { Coin } from './icons'
import { amount } from '../systems/money'
import { Money } from './Money'
import { Txt } from './glyphs'

// Box and hand over (27 Nov): every boxed cake gets its moment. The cake you made sits in the middle, a pink box
// drops over it, a ribbon ties itself, sparkles pop, and the customer says something back, with the coins you earned.
// Pure CSS animation on a 2.6 s timer; it never blocks clicks.
const LINES: [number, string[]][] = [
  [100, ['It\'s perfect!! 🥹', 'Exactly what I wanted!', 'You remembered everything 💖']],
  [70, ['Ooh, this looks lovely!', 'Close enough, I love it!', 'Thank you so much!']],
  [0, ['Hmm… not quite what I asked for.', 'Oh! That\'s… a surprise.', 'I\'ll still eat it 😅']],
]
const pick = (pct: number, t: number) => { const l = LINES.find(([min]) => pct >= min)![1]; return l[Math.floor(t * 7) % l.length] }

export function Handover() {
  const last = useCake((s) => s.last), [, tick] = useState(0)
  useEffect(() => { if (!last) return; const id = setTimeout(() => tick((n) => n + 1), 2700); return () => clearTimeout(id) }, [last])
  if (!last?.cake || performance.now() / 1000 - last.t > 2.6) return null
  return (
    <div className="handover" key={last.t} aria-live="polite">
      <div className="ho-stage">
        <div className="ho-cake" dangerouslySetInnerHTML={{ __html: cakeSvg(last.cake, 230) }} />
        <div className="ho-box"><i className="ho-rib-v" /><i className="ho-rib-h" /><i className="ho-bow" /></div>
        {[0, 1, 2, 3, 4, 5].map((i) => <i key={i} className={'ho-spark s' + i}>✦</i>)}
      </div>
      <div className="ho-say">“<Txt s={pick(last.pct, last.t)} />”</div>
      <div className="ho-coins"><Money v={last.coins} sign size={22} />{last.pct === 100 ? ' · perfect!' : ` · ${last.pct}%`}</div>
    </div>
  )
}
