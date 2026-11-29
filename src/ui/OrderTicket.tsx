import { useEffect, useState } from 'react'
import { useGame } from '../systems/store'
import { useShop } from '../systems/shop'
import { useDay } from '../systems/day'
import { useCake } from '../systems/cake'
import { frontOrder } from './TakeOrder'
import { TOUCH } from '../systems/CameraRig'
import { Txt } from './glyphs'

// The pinned order ticket (27 Nov): the front customer's order stays on screen wherever you are (the floor, the
// kitchen, the cake bench) and ticks itself off as you work, so you never lose track of what you're making.
// At the coffee bar the RecipeCard is the full ticket, so this one steps aside there. For cakes it lists the STEPS,
// not the flavours: remembering the cake is the bench's own little memory game.
type Row = { label: string; ok: boolean }
export function OrderTicket() {
  const mode = useGame((s) => s.mode), phase = useDay((d) => d.phase)
  const [, tick] = useState(0)
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 300); return () => clearInterval(id) }, [])
  const o = frontOrder()
  if (!o || mode === 'pov' || mode === 'exterior' || mode === 'walk' || mode === 'fp' || mode === 'dollhouse' || !o.cake || (phase !== 'open' && phase !== 'closing')) return null
  let rows: Row[]
  if (o.cake) {
    const { cake: c, order } = useCake.getState(), n = order.want.layers.length
    rows = [
      { label: 'pick a tin', ok: c.tin !== 'none' },
      { label: `${n} sponges${c.layers.length && c.layers.length < n ? ` · ${c.layers.length}/${n}` : ''}`, ok: c.layers.length >= n },
      { label: 'frost it', ok: c.frosting !== 'none' },
      { label: 'rosettes', ok: c.piping !== 'none' },
      { label: 'toppings', ok: c.top !== 'none' },
      { label: 'box it & serve', ok: false },
    ]
  } else {
    const s = useShop.getState(), w = o.want, d = s.drink
    rows = [
      { label: `${w.size} glass`, ok: s.cup && d.size === w.size },
      ...(w.chocolate ? [{ label: 'chocolate', ok: s.cup && d.chocolate }] : []),
      { label: `${w.shots} shot${w.shots > 1 ? 's' : ''}`, ok: s.cup && d.shots === w.shots },
      ...(w.water ? [{ label: 'hot water', ok: s.cup && d.water }] : []),
      ...(w.milk !== 'none' ? [{ label: `${w.milkType} milk`, ok: s.cup && d.milk === w.milk && d.milkType === w.milkType }] : []),
      ...(w.topping !== 'none' ? [{ label: w.topping, ok: s.cup && d.topping === w.topping }] : []),
    ]
  }
  if (TOUCH) { // phones: a compact card, just the next step and how far along you are
    const next = rows.find((r) => !r.ok), done = rows.filter((r) => r.ok).length
    return (
      <aside className={'pinticket touch m-' + mode} aria-label="current order">
        <div className="pt-name">{o.label}</div>
        <div className="pt-next">{next ? <>next: <b>{next.label}</b></> : 'ready to serve!'} <em>{done}/{rows.length}</em></div>
      </aside>
    )
  }
  const where = o.cake ? (mode === 'cake' ? '' : mode === 'kitchen' ? 'then 🎂 Cakes' : '🎂 Cakes') : '☕ Coffee' // drawn with glyphs below
  return (
    <aside className={'pinticket m-' + mode} aria-label="current order">
      <div className="pt-h">order</div>
      <div className="pt-name">{o.label}</div>
      <ul>{rows.map((r) => <li key={r.label} className={r.ok ? 'ok' : ''}><i>{r.ok ? '✓' : '○'}</i>{r.label}</li>)}</ul>
      {where && <div className="pt-go">make it at <Txt s={where} /></div>}
    </aside>
  )
}
