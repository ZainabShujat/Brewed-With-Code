import { useEffect, useState } from 'react'
import { Glyph } from './glyphs'

// The on-screen error note (27 Nov): when something went wrong but the café kept running (a model skipped, a promise
// failed), a small chip appears in the corner. Tapping it shows what happened, so a player (or Zainab testing on her
// phone) can screenshot it instead of guessing. It never covers the game and it never appears when all is well.
type Win = Window & { __errors?: string[] }
export function ErrorNote() {
  const [n, setN] = useState(0), [open, setOpen] = useState(false)
  useEffect(() => { const id = setInterval(() => setN(((window as Win).__errors || []).length), 1500); return () => clearInterval(id) }, [])
  if (!n) return null
  const errs = ((window as Win).__errors || []).slice(-8)
  return (
    <div className={'errnote' + (open ? ' open' : '')}>
      <button onClick={() => setOpen(!open)} aria-label="what went wrong"><Glyph e="⚠" /> {n} hiccup{n > 1 ? 's' : ''}</button>
      {open && <div className="en-list">
        <b>The café kept going, but these went wrong:</b>
        {errs.map((e, i) => <code key={i}>{e.slice(0, 220)}</code>)}
        <small>{navigator.userAgent.slice(0, 120)}</small>
        <small>Screenshot this and send it over <Glyph e="💌" /></small>
      </div>}
    </div>
  )
}
