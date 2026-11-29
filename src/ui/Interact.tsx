import { useEffect, useState } from 'react'
import { useGame, onFoot } from '../systems/store'
import { useDay } from '../systems/day'
import { useShop } from '../systems/shop'
import { cafe, dirty } from '../world/Customers'
import { sfx } from '../systems/sound'
import { useTodayMenu } from '../systems/todaymenu'
import { TOUCH } from '../systems/CameraRig'
import { frontOrder, takeOrder } from './TakeOrder'
import { windAct } from './WindDown'
import { Tap } from './icons'
import { FLOOR_BIN_POS, discardable, useBin } from '../systems/bin'

// One key for doing things on your feet: E. Whatever you're standing next to wins: the door sign (open up in the
// morning, close up at night), an empty cup on a table, a guest asking for a refill. Otherwise E takes the order.
// `at` = where the thing is (layout units): the pink marker in the café sits there, so you can see WHAT E will do
export type Act = { label: string; run: () => void; at?: [number, number] }
const near = (x: number, z: number, r: number) => { const p = useGame.getState().player; return Math.hypot(p.x - x, p.z - z) < r }
const tip = (n: number) => { useShop.setState((s) => ({ coins: s.coins + n })); useDay.getState().record('tips', n) }
/** flipping the OPEN / CLOSED sign (E at the door, or click / tap the sign itself) */
export function signAct(): Act | null {
  const d = useDay.getState()
  if (d.phase === 'idle') return { label: 'flip the sign to OPEN', at: [0, 12.2], run: () => {
    const open = () => { useShop.getState().openShop(true); useDay.getState().start(); cafe.seed(2); cafe._spawnT = cafe.spawnEvery - 6; sfx.bell() }
    // first, Today's Menu: pick what to sell (once per day; the sign then opens straight away)
    if (useTodayMenu.getState().confirmedDay !== d.day) useTodayMenu.getState().ask(open); else open() } }
  if (d.phase === 'closing' && cafe.line.size === 0) return { label: 'flip the sign to CLOSED', at: [0, 12.2], run: () => { useShop.getState().openShop(false); d.closeUp(); sfx.tap() } }
  return null
}
export function currentAct(): Act | null {
  const g = useGame.getState(); if (!onFoot(g.mode)) return null
  const d = useDay.getState()
  if (near(0, 12.2, 2.8) || near(0, 19.2, 3)) { const a = signAct(); if (a) return a } // inside the door, or outside it
  if (d.phase === 'open' || d.phase === 'closing') {
    const g2 = cafe.pool.find((c) => c.phase === 'sit' && c.refill === 'ask' && near(c.pos.x, c.pos.z, 2.4))
    if (g2) return { label: 'top up their coffee', at: [g2.pos.x, g2.pos.z], run: () => { g2.refill = 'done'; g2.thankT = 3; tip(2); sfx.tap() } }
  }
  // winding down: say goodnight comes before the cups (it's the reason you're walking round), the rest after
  const w = windAct(); if (w && w.label === 'say goodnight') return w
  const i = dirty.findIndex((c) => near(c.x, c.z, 2.0))
  if (i >= 0) { const cup = dirty[i]; return { label: 'clear the empty cup', at: [cup.x, cup.z], run: () => { const k = dirty.indexOf(cup); if (k >= 0) dirty.splice(k, 1); tip(1); sfx.tap() } } }
  if (near(FLOOR_BIN_POS[0], FLOOR_BIN_POS[1], 2.2)) {
    const item = discardable(), pending = useBin.getState().pending
    if (item) {
      return {
        label: pending?.kind === item.kind ? `confirm: bin ${item.label}` : `bin ${item.label}`,
        at: FLOOR_BIN_POS,
        run: () => { useBin.getState().requestDiscard(item.kind) },
      }
    }
  }
  return w
}
export function Interact() {
  const [, tick] = useState(0)
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 200); return () => clearInterval(id) }, [])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'e' && e.key !== 'E') return
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return // typing a name, not doing things
      const a = currentAct(); if (a) { a.run(); return }
      if (onFoot(useGame.getState().mode) && frontOrder()) takeOrder()
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [])
  const a = currentAct()
  if (!a) return null
  // one prompt, and it's a button: press E, or click / tap it (the pink ring in the café shows what it's about)
  return (
    <button className={'wd-prompt act' + (TOUCH ? ' touch-interact' : '')} onClick={(e) => { e.stopPropagation(); a.run() }}>
      {TOUCH ? <Tap size={18} /> : <kbd>E</kbd>} {a.label}
    </button>
  )
}
