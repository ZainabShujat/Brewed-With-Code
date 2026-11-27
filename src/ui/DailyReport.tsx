import type { DayRecord } from '../systems/journal'
import { customersOf } from '../systems/journal'
import { kozens } from '../systems/money'
import { Happy, Neutral, Upset } from './icons'

// One day's report: the same view at closing time and when re-read in the Café Journal (it only ever reads a
// snapshot, never today's live state, so Day 3 reads the same on Day 20). Classic adds targets and the score;
// Zen gets a relaxed recap with no targets, ticks or grades.
function story(r: DayRecord) {
  const came = customersOf(r)
  if (!came) return 'A quiet day. Nobody came in, and the café waited for tomorrow.'
  const bits = [`${came} ${came === 1 ? 'guest' : 'guests'} came in`, `${r.served} left with ${r.served === 1 ? 'their order' : 'their orders'}`]
  if (r.perfect) bits.push(`${r.perfect} ${r.perfect === 1 ? 'was' : 'were'} made exactly right`)
  const left = r.leftEarly + r.abandoned
  if (left) bits.push(`${left} didn't wait`)
  return bits.join(', ') + '.'
}

export function DailyReport({ r }: { r: DayRecord }) {
  const graded = r.mode === 'classic' && !!r.targets
  const tick = (ok: boolean | undefined) => <i className={'dr-tick' + (ok ? ' ok' : '')}>{ok ? '✓' : '·'}</i>
  return (
    <div className="dreport">
      <p className="dr-story">{story(r)}</p>

      {graded && r.score !== null && (
        <div className="dayscore"><b>{r.score}<small>/100</small></b><span>Best: {r.strongest} · needs work: {r.weakest}</span></div>
      )}

      {graded && r.targets && r.met && (
        <div className="dr-targets" aria-label="today's targets">
          <div>{tick(r.met.revenue)}<span>Revenue</span><b>{kozens(r.revenue)} <small>of {kozens(r.targets.revenue)}</small></b></div>
          <div>{tick(r.met.customers)}<span>Customers served</span><b>{r.served} <small>of {r.targets.customers}</small></b></div>
          <div>{tick(r.met.satisfaction)}<span>Satisfaction</span><b>{r.satisfaction ?? 0}% <small>of {r.targets.satisfaction}%</small></b></div>
        </div>
      )}

      <div className="rows">
        {!graded && <div><span>Revenue <small>(takings, before stock costs)</small></span><b>{kozens(r.revenue)}</b></div>}
        {graded && <div><span>of which tips</span><b>{kozens(r.tips)}</b></div>}
        {!graded && r.tips > 0 && <div><span>of which tips</span><b>{kozens(r.tips)}</b></div>}
        <div><span>Orders completed</span><b>{r.served}{r.cakes ? <small> · {r.cakes} {r.cakes === 1 ? 'cake' : 'cakes'}</small> : null}</b></div>
        <div><span>Happy · neutral · unhappy</span><b className="faces"><Happy size={16} /> {r.happy} <Neutral size={16} /> {r.neutral} <Upset size={16} /> {r.unhappy}</b></div>
        {(r.leftEarly > 0 || r.abandoned > 0) && <div><span>Left before ordering · gave up on an order</span><b>{r.leftEarly} · {r.abandoned}</b></div>}
        {!graded && r.satisfaction !== null && <div><span>Satisfaction</span><b>{r.satisfaction}%</b></div>}
        {graded && r.badReviews > 0 && <div><span>Bad reviews</span><b>{r.badReviews}</b></div>}
      </div>
    </div>
  )
}
