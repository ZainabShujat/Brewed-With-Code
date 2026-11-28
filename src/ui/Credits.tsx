import { useState } from 'react'
import { CREDITS } from '../data/credits'

// "Credits" button (top-right of the mode bar) → a card listing every model and its licence
export function Credits({ label = 'credits', className = 'creditsbtn' }: { label?: string; className?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className={className} onClick={() => setOpen(true)}>{label}</button>
      {open && (
        <div className="credits" onClick={() => setOpen(false)}>
          <div className="credits-card" onClick={(e) => e.stopPropagation()}>
            <h2>Credits</h2>
            <p>Brewed With Code uses these assets from other artists, with thanks:</p>
            {CREDITS.map((c) => (
              <p key={c.url}><b>{c.what}</b>: <a href={c.url} target="_blank" rel="noreferrer">“{c.title}”</a> by {c.author} · {c.license}</p>
            ))}
            <button onClick={() => setOpen(false)}>close</button>
          </div>
        </div>
      )}
    </>
  )
}
