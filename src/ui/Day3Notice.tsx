import { useDay } from '../systems/day'
import { useClassic } from '../systems/classic/store'
import { rules } from '../systems/modes'
import { LEARNING_DAYS } from '../systems/classic/config'
import { Glyph } from './glyphs'

// Classic Mode, once per save: before Day 3 opens, say plainly that waiting now matters.
export function Day3Notice() {
  const d = useDay(), seen = useClassic((c) => c.day3Seen)
  if (!rules().day3Notice || seen || d.day !== LEARNING_DAYS + 1 || d.phase !== 'idle') return null
  return (
    <div className="day3notice" role="dialog" aria-labelledby="d3h">
      <div className="card">
        <div className="h" id="d3h">Day {d.day}: the café is getting busy</div>
        <ul>
          <li>Customers now notice how long they wait. Their face shows it: <Glyph e="🙂" /> → <Glyph e="😐" /> → <Glyph e="😠" /></li>
          <li>Wait too long and they leave, without ordering or mid-order.</li>
          <li>Unhappy customers pay less, and a really bad visit can earn a bad review.</li>
          <li>Each day now has three targets: customers served, Kozens earned and happy customers.</li>
        </ul>
        <button className="brew-go" onClick={() => useClassic.getState().seeDay3()}>Got it, open up</button>
      </div>
    </div>
  )
}
