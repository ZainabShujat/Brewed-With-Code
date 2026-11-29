import { useEffect, useState } from 'react'
import { useDay } from '../systems/day'
import { hourNow, fmtHour, useClock } from '../systems/clock'
import { useMusic } from '../systems/music'
import { StationTabs } from './StationTabs'
import { Note, NoteOff, Sun, Sunset, Moon, Gear, Cup } from './icons'
import type { Screen } from './Menu'

export function TopBar({ setScreen }: { setScreen: (s: Screen) => void }) {
  const d = useDay()
  const m = useMusic()
  const real = useClock((s) => s.real)
  const [, tick] = useState(0)

  useEffect(() => {
    document.body.classList.add('hud-unified')
    return () => document.body.classList.remove('hud-unified')
  }, [])

  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 500)
    return () => clearInterval(id)
  }, [])

  const h = hourNow()
  const icon = h < 5.5 || h >= 20.5 ? <Moon size={16} /> : h < 7.5 || h >= 17 ? <Sunset size={16} /> : <Sun size={16} />
  const timeText = d.phase === 'open' || d.phase === 'closing'
    ? `${Math.floor(d.left / 60)}:${String(Math.floor(d.left % 60)).padStart(2, '0')}`
    : fmtHour(h)

  return (
    <header className="topbar" aria-label="Game navigation and status">
      <div className="tb-left">
        <button className="tb-icon" onClick={() => setScreen('paused')} aria-label="Pause menu" title="Menu (Esc)">☰</button>
        <div className="tb-brand">
          <Cup size={20} />
          <span>Brewed With Code</span>
        </div>
      </div>

      <div className="tb-center">
        <StationTabs inline />
      </div>

      <div className="tb-right">
        <button
          className={'tb-day' + (d.phase === 'closing' ? ' closing' : '')}
          onClick={() => useClock.getState().setReal(!real)}
          title="Toggle game clock / real time"
        >
          {icon}
          <span>Day {d.day}</span>
          <em>{timeText}</em>
        </button>
        <button
          className="tb-icon"
          onClick={() => m.toggle()}
          aria-label={m.on ? 'Mute music' : 'Turn music on'}
          title={m.on ? 'Mute music (M)' : 'Turn music on (M)'}
        >
          {m.on ? <Note size={18} /> : <NoteOff size={18} />}
        </button>
        <button
          className="tb-icon"
          onClick={() => setScreen('settings')}
          aria-label="Settings"
          title="Settings"
        >
          <Gear size={18} />
        </button>
      </div>
    </header>
  )
}
