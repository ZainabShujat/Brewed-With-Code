import { useEffect, useState } from 'react'
import { COMICS, type ComicId } from './comics'
import { sfx } from '../../systems/sound'

// The comic reader: a page of panels on cream paper. Panels appear one at a time; a click, tap, Space or → shows the
// next panel or turns the page (a gentle curl; a fade with reduced motion). Skip (or Esc) leaves at any time.
const BASE = (import.meta as unknown as { env: { BASE_URL: string } }).env.BASE_URL
const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

export function Comic({ id, onDone }: { id: ComicId; onDone: () => void }) {
  const c = COMICS[id], [page, setPage] = useState(0), [shown, setShown] = useState(1), [turning, setTurning] = useState(false)
  const pg = c.pages[page], last = page === c.pages.length - 1, all = shown >= pg.panels.length
  const next = () => {
    if (turning) return
    if (!all) { setShown((n) => n + 1); return }
    if (last) { onDone(); return }
    sfx.tap(); setTurning(true)
    setTimeout(() => { setPage((p) => p + 1); setShown(1); setTurning(false) }, reduced ? 150 : 420)
  }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onDone() }
      else if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); next() }
      else return
      e.stopImmediatePropagation()
    }
    window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true)
  })
  return (
    <div className="comic" role="dialog" aria-label={c.title} onClick={next}>
      <button className="cm-skip" onClick={(e) => { e.stopPropagation(); onDone() }}>Skip</button>
      <div className={'cm-page ' + pg.layout + (turning ? ' turning' : '') + (reduced ? ' still' : '')} key={page}>
        {pg.panels.map((p, i) => (
          <figure key={p.img} className={'cm-panel p' + i + (i < shown ? ' in' : '')}>
            <img src={BASE + p.img} alt={p.alt} draggable={false} onError={(e) => { (e.currentTarget as HTMLImageElement).style.visibility = 'hidden' }} />
            <figcaption>{p.caption}</figcaption>
          </figure>
        ))}
      </div>
      <div className="cm-foot">
        <span className="cm-dots" aria-hidden="true">{c.pages.map((_, i) => <i key={i} className={i === page ? 'on' : ''} />)}</span>
        {last && all ? <button className="cm-done" onClick={(e) => { e.stopPropagation(); onDone() }}>{c.done}</button>
          : <span className="cm-hint">tap, or press Space, to continue</span>}
      </div>
    </div>
  )
}
