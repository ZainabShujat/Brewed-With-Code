import { useState } from 'react'
import { useJournal, overview } from '../systems/journal'
import { useDay } from '../systems/day'
import { kozens } from '../systems/money'
import { DailyReport } from './DailyReport'
import { Cup, Happy } from './icons'
import { Money } from './Money'

// The Café Journal (pause menu): this save's story so far. An overview, then every completed day in order;
// pick one to re-read its report exactly as it was that evening.
export function CafeJournal({ onBack, onReplay }: { onBack: () => void; onReplay?: () => void }) {
  const days = useJournal((j) => j.days), today = useDay((d) => d.day)
  const [open, setOpen] = useState<number | null>(null)
  const o = overview(days), rec = open === null ? null : days.find((r) => r.day === open) ?? null

  if (rec) return (
    <div className="panel text journal">
      <div className="logo small">Day {rec.day}</div>
      <div className="jr-when">{new Date(rec.completedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</div>
      <div className="jr-report"><DailyReport r={rec} /></div>
      <button onClick={() => setOpen(null)}>← All days</button>
    </div>
  )

  return (
    <div className="panel text journal">
      <div className="logo small">Café Journal</div>
      <div className="jr-over">
        <div><span>Today</span><b>Day {today}</b></div>
        <div><span>Days completed</span><b>{o.completed}</b></div>
        <div><span>Customers served</span><b>{o.customers}</b></div>
        <div><span>Revenue so far</span><b>{kozens(o.revenue)}</b></div>
        <div><span>Best day</span><b>{o.bestDay ? `Day ${o.bestDay.day} · ${kozens(o.bestDay.revenue)}` : '—'}</b></div>
        <div><span>Best satisfaction</span><b>{o.bestSatisfaction === null ? '—' : `${o.bestSatisfaction}%`}</b></div>
      </div>
      {days.length === 0
        ? <p className="jr-empty">No days written yet. Close the café at the end of a day and it appears here.</p>
        : <div className="jr-list" role="list">
            {[...days].reverse().map((r) => (
              <button key={r.id} role="listitem" className="jr-row" onClick={() => setOpen(r.day)}>
                <b>Day {r.day}</b>
                <span><Money v={r.revenue} size={15} /></span>
                <span className="ic"><Cup size={15} /> {r.served}</span>
                <span className="ic"><Happy size={15} /> {r.satisfaction === null ? '—' : `${r.satisfaction}%`}</span>
                {r.score !== null ? <em>{r.score}/100</em> : <em className="zen">recap</em>}
              </button>
            ))}
          </div>}
      <div className="row">{onReplay && <button onClick={onReplay}>Replay this café’s story</button>}<button onClick={onBack}>Back</button></div>
    </div>
  )
}
