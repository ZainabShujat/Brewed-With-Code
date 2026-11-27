import { useEffect, useState } from 'react'
import { useDay, daySpan } from '../systems/day'
import { useShop } from '../systems/shop'
import { sfx } from '../systems/sound'
import { cafe } from '../world/Customers'
import { useGame, onFoot } from '../systems/store'
import { useTutorial } from '../systems/tutorial'
import { windDown, useWind } from './WindDown'
import { useNavTut } from './NavTutorial'
import { TOUCH } from '../systems/CameraRig'
import { kozens } from '../systems/money'
import { rules } from '../systems/modes'
import { todaysTargets } from '../systems/classic/store'
import { dayScore } from '../systems/classic/service'

// Top-centre day clock while the café is open, the "open for the day" button, and the results card.
export function DayHud() {
  const d = useDay()
  const [, tick] = useState(0)
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 250); return () => clearInterval(id) }, [])
  useEffect(() => { if (d.phase === 'results') sfx.perfect() }, [d.phase])

  const winding = useWind((w) => w.on), navDone = useNavTut((t) => t.done), mode = useGame((s) => s.mode)
  if (winding) return null
  const pl = useGame.getState().player, nearDoor = Math.hypot(pl.x, pl.z - 12.2) < 2.8 // the door's own prompt says it
  if (d.phase === 'idle' && TOUCH && !navDone) return null // phones: Kozie's tour says it; one card at a time
  if (d.phase === 'idle') return (
    <div className="dayopen">
      <div className="dayopen-top">
        <span className="dayno">Day {d.day}</span>
        <span className="daybank">{kozens(d.bank)} saved · ⭐ {d.stars}</span>
      </div>
      {false && navDone && !nearDoor && <div className="dayhint">
        🪧 the café is closed · {TOUCH ? 'walk to door & tap sign to OPEN' : <span>walk to the door and press <b>E</b> to flip the sign to OPEN</span>}
      </div>}
      {!onFoot(mode) && <button className="brew-go daygo-btn" onClick={() => { const g = useGame.getState(); g.setMode('walk'); Object.assign(g.player, { x: 0, z: 10.4, facing: 0 }) }}>🚪 go to the door</button>}
    </div>
  )

  if (d.phase === 'results') {
    const t = d.today, total = t.coins + t.tips
    const tg = rules().score ? todaysTargets() : null, sc = tg ? dayScore({ ...t, happy: t.happy ?? 0, neutral: t.neutral ?? 0, unhappy: t.unhappy ?? 0, leftEarly: t.leftEarly ?? 0, abandoned: t.abandoned ?? 0 }, tg) : null // Classic, graded days
    const stars = Math.min(3, Math.round(((t.perfect + 0.5) / Math.max(1, t.served + t.walkouts)) * 3))
    return (
      <div className="dayresults">
        <div className="card">
          <div className="h">Day {d.day} done!</div>
          <div className="stars">{'★'.repeat(stars)}{'☆'.repeat(3 - stars)}</div>
          <div className="rows">
            <div><span>Drinks served</span><b>{t.served}</b></div>
            <div><span>Cakes made</span><b>{t.cakes}</b></div>
            <div><span>Perfect orders</span><b>{t.perfect}</b></div>
            <div><span>Happy · neutral · unhappy</span><b>🙂 {t.happy ?? 0} · 😐 {t.neutral ?? 0} · 😠 {t.unhappy ?? 0}</b></div>
            <div><span>Left before ordering</span><b>{t.leftEarly ?? 0}</b></div>
            <div><span>Gave up on their order</span><b>{t.abandoned ?? 0}</b></div>
            <div><span>Earned</span><b>{kozens(t.coins)}</b></div>
            <div><span>Tips</span><b>{kozens(t.tips)}</b></div>
            <div className="tot"><span>Today</span><b>{kozens(total)}</b></div>
          </div>
          {sc && <div className="dayscore"><b>{sc.score}<small>/100</small></b><span>Best: {sc.strongest.label} · needs work: {sc.weakest.label}</span></div>}
          <div className="bank">Saved so far: {kozens(d.bank)} · best day {kozens(d.best)}</div>
          <div className="dr-btns"><button className="brew-go wd-btn" onClick={() => { windDown(); sfx.tap() }}>🌙 Wind down</button><button className="brew-go" onClick={() => { d.next(); sfx.tap() }}>Next day →</button></div>
        </div>
      </div>
    )
  }

  const m = Math.floor(d.left / 60), s = Math.floor(d.left % 60)
  return (
    <div className={'dayclock' + (d.phase === 'closing' ? ' closing' : d.left < 20 ? ' late' : '')}>
      <b>Day {d.day}</b> · {d.phase === 'closing' ? (cafe.line.size ? 'closing time · serve the last guests' : 'closing time · flip the door sign to CLOSED (E)') : `${m}:${String(s).padStart(2, '0')}`}
      <i style={{ width: `${Math.min(100, (d.left / daySpan()) * 100)}%` }} />
    </div>
  )
}
