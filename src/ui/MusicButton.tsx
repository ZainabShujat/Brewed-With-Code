import type React from 'react'
import { useEffect, useState } from 'react'
import { useMusic, TRACKS } from '../systems/music'
import { Note, NoteOff } from './icons'
import { Glyph } from './glyphs'

// 🎵 in the corner: café radio. Pick a track or shuffle, volume, on/off.
export function MusicButton() {
  const m = useMusic()
  const [open, setOpen] = useState(false)
  // browsers only allow sound after a click, so start the music on the first one
  useEffect(() => { const go = () => useMusic.getState().start(); window.addEventListener('pointerdown', go); return () => window.removeEventListener('pointerdown', go) }, [])
  const now = TRACKS.find((t) => t.id === m.playing)?.title
  // M mutes / unmutes from anywhere (not while typing a name)
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key !== 'm' && e.key !== 'M') return; const tg = (e.target as HTMLElement)?.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA') return
    e.stopImmediatePropagation(); useMusic.getState().toggle() }; window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true) }, [])
  // the icon itself mutes / unmutes (playtest 28 Nov); the small ▾ next to it opens the café radio (tracks, volume).
  // Both sit above the title screen, and a click on them never counts as "tap to continue".
  const stop = (e: React.SyntheticEvent) => e.stopPropagation()
  return (
    <>
      <button className="musicbtn" onPointerDown={stop} onClick={(e) => { stop(e); m.toggle() }} title={m.on ? 'mute music (M)' : 'turn music on (M)'} aria-label={m.on ? 'mute music' : 'turn music on'}>{m.on ? <Note size={22} /> : <NoteOff size={22} />}</button>
      <button className="musicmore" onPointerDown={stop} onClick={(e) => { stop(e); setOpen((o) => !o) }} title="café radio: tracks and volume" aria-label="café radio settings" aria-expanded={open}>▾</button>
      {open && (
        <div className="musicpanel" onPointerDown={stop} onClick={stop}>
          <div className="mp-h">Café radio {m.on && now ? <span>· now playing {now}</span> : null}</div>
          <button className={'mp-row' + (m.track === 'shuffle' ? ' on' : '')} onClick={() => m.setTrack('shuffle')}><Glyph e="🔀" /> Shuffle all</button>
          {TRACKS.map((t) => <button key={t.id} className={'mp-row' + (m.track === t.id ? ' on' : '')} onClick={() => m.setTrack(t.id)}>{m.playing === t.id && m.on ? '▶ ' : ''}{t.title}</button>)}
          <label className="mp-vol"><Glyph e="🔉" /> <input type="range" min={0} max={1} step={0.05} value={m.volume} onChange={(e) => m.setVolume(Number(e.target.value))} /></label>
          <button className="mp-row off" onClick={() => m.toggle()}>{m.on ? 'Turn music off' : 'Turn music on'}</button>
          <div className="mp-cr">Music by Kevin MacLeod (incompetech.com), CC BY 4.0</div>
        </div>
      )}
    </>
  )
}
