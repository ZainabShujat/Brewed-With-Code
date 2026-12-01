import { useGuide } from '../systems/guide'
import { useLearned } from '../systems/learned'
import { useDemo } from '../systems/demo'
import { useEffect, useState } from 'react'
import { useGame, type CamMode } from '../systems/store'
import { useShop } from '../systems/shop'
import { useClock } from '../systems/clock'
import { view, setSens } from '../systems/CameraRig'
import { CREDITS } from '../data/credits'
import { useMusic } from '../systems/music'
import { useAvatar } from '../systems/avatar'
import { Creator } from './Creator'
import { autoFullscreen } from './FullscreenButton'
import { HowTo } from './HowTo'
import { TitleBoard } from './TitleBoard'
import { PlayTri, Spark, Load, Book, Gear } from './icons'
import { useBook } from './TodaysMenu'
import { useTodayMenu } from '../systems/todaymenu'
import { resumeSession } from '../systems/session'
import { NewGame, LoadGame, continueGame, takeBoot, modeLabel } from './SaveMenu'
import { latest, listSlots } from '../systems/saves'
import { CafeJournal } from './CafeJournal'
import { ModeSelect } from './opening/ModeSelect'
import { useOpening } from './opening/store'
import type { Mode } from '../systems/saves'
import type { Difficulty } from '../systems/modes'
import { Comic } from './opening/Comic'
import { STORY_SEEN_KEY, type ComicId } from './opening/comics'
import { introSeen, markIntroSeen } from './opening/store'
import { Credits } from './Credits'
import { About } from './About'
import { currentMode } from '../systems/modes'
import { Glyph } from './glyphs'

// ── The game's front end: title screen → main menu → play, with a pause menu (Esc) ──────────
export type Screen = 'title' | 'main' | 'howto' | 'about' | 'settings' | 'credits' | 'playing' | 'paused' | 'creator' | 'newgame' | 'load' | 'journal' | 'modes'

const load = (k: string, d: string) => { try { return localStorage.getItem(k) ?? d } catch { return d } }
const save = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* private mode */ } }
// phones and tablets start on Low (cooler, longer battery); laptops on High. Either can be changed in Settings.
const COARSE = typeof window !== 'undefined' && matchMedia('(pointer: coarse)').matches
export const quality = { high: load('quality', COARSE ? 'low' : 'high') === 'high' }

// the places you can play, each with its own camera
// spawn: where you appear [x, z, facing] (layout units). The town: on the far pavement at the T junction, facing the café
const PLAY: { id: CamMode; title: string; sub: string; shop?: boolean; spawn?: [number, number, number] }[] = [
  { id: 'walk', title: '▶ Play', sub: 'Step into your café: open up, serve the town, explore the street' },
  { id: 'pov', title: 'Open the Café', sub: 'Stand behind the bar and make drinks for customers', shop: true },
  { id: 'cake', title: 'Bake Cakes', sub: 'Bake, fill, frost and decorate cakes to order', shop: true },
  { id: 'dollhouse', title: 'Café View', sub: 'See the whole café from above, spin it round' },
  { id: 'walk', title: 'Enter the town', sub: 'Step out at the crossroads, facing your café', spawn: [0, 31, Math.PI] },
]
const TOWN = PLAY[PLAY.length - 1]

export function Menu({ screen, setScreen }: { screen: Screen; setScreen: (s: Screen) => void }) {
  const setMode = useGame((s) => s.setMode), mode = useGame((s) => s.mode)
  const [sens, set] = useState(view.sens)
  const [hq, setHq] = useState(quality.high)
  const realTime = useClock((st) => st.real), musicOn = useMusic((m) => m.on)
  const [pending, setPending] = useState<typeof PLAY[number] | null>(null), [firstRun, setFirstRun] = useState(false)
  const [preset, setPreset] = useState<{ mode: Mode; diff?: Difficulty } | null>(null)
  const [comic, setComic] = useState<{ id: ComicId; then: () => void } | null>(null)
  // the diorama shows only on the mode screen (and the camera goes back to the town when you leave it)
  useEffect(() => { if (screen === 'modes') useOpening.getState().open(); else if (screen !== 'newgame') useOpening.getState().close() }, [screen])

  // title + menu screens: a still front view of the café (no sway: a moving camera made the menu stutter);
  // the game also draws at a calmer 20 fps here (see startLoop), so the laptop / phone stays cool. Any key / click continues
  useEffect(() => {
    if (screen !== 'title' && screen !== 'main' && screen !== 'howto' && screen !== 'about' && screen !== 'settings' && screen !== 'credits' && screen !== 'newgame' && screen !== 'load') return
    setMode('exterior')
    view.yaw = 0; view.pitch = 0; view.zoom = 1.15
    const go = (e: KeyboardEvent) => { if (e.key === 'm' || e.key === 'M') return; if (screen === 'title') leaveTitle() }
    window.addEventListener('keydown', go)
    return () => window.removeEventListener('keydown', go)
  }, [screen, setMode, setScreen])

  // after a New Game / Load / Continue reload: go straight on (new → how to play → creator; continue → your café)
  useEffect(() => {
    const b = takeBoot(); if (!b) return
    // a save that was JUST created: its own Classic / Zen comic, once, marked in that save (an existing save never gets here)
    const firstSteps = () => { setPending(PLAY[0]); setFirstRun(true); setScreen('howto') }
    if (b === 'new') { const m = currentMode(); let seen = true; try { seen = localStorage.getItem(STORY_SEEN_KEY) === '1' } catch { /* private mode */ }
      if ((m === 'classic' || m === 'zen') && !seen) setComic({ id: m, then: () => { try { localStorage.setItem(STORY_SEEN_KEY, '1') } catch { /* private mode */ } setComic(null); firstSteps() } }); else firstSteps() }
    else start(PLAY[0])
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Esc pauses / resumes; Tab hops to the next station while playing
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.pointerLockElement) { if (screen === 'playing') setScreen('paused'); else if (screen === 'paused') setScreen('playing') }
      if (e.key === 'Tab' && screen === 'playing') { e.preventDefault(); const i = PLAY.findIndex((p) => p.id === mode); start(PLAY[(i + 1) % PLAY.length]) }
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  })

  // first visit: straight from the title to making your character, then into your café (Kozie's tour starts there).
  // Returning players get the menu.
  // the first time anyone leaves the title on this browser: the prologue comic, once (replay: Settings)
  // the prologue plays once per installation, whichever way you leave the title
  const viaPrologue = (to: () => void) => { if (introSeen()) to(); else setComic({ id: 'prologue', then: () => { markIntroSeen(); setComic(null); to() } }) }
  const leaveTitle = () => { autoFullscreen(); viaPrologue(() => setScreen('main')) }
  const start = (p: typeof PLAY[number]) => {
    autoFullscreen()
    if (!useAvatar.getState().made) { setPending(p); setScreen('creator'); return } // first time: make your character
    setMode(p.id); if (p.spawn) { const [x, z, facing] = p.spawn; Object.assign(useGame.getState().player, { x, z, facing }); view.yaw = 0; view.pitch = 0 } resumeSession(); if (p.shop && !useShop.getState().open) useShop.getState().openShop(true); setScreen('playing') } // resume: a day left mid-way comes back as it was // the day starts from the 'Open the café' button

  if (screen === 'creator') return <Creator onDone={() => { const p = pending; setPending(null); if (p) start(p); else setScreen(mode === 'exterior' ? 'main' : 'paused') }} />

  // first visit: how to play (with pictures) → make your character → your café
  if (screen === 'howto') return <HowTo doneLabel={firstRun ? 'make your character' : 'back to the menu'} onDone={() => { if (firstRun) { setFirstRun(false); setScreen('creator') } else setScreen(mode === 'exterior' ? 'main' : 'paused') }} />

  if (comic) return <Comic id={comic.id} onDone={comic.then} />
  if (screen === 'playing') return (
    <button className="menubtn" onClick={() => setScreen('paused')}>☰ Menu <span>Esc</span></button>
  )

  return (
    <div className={`gmenu ${screen === 'title' ? 'title-screen' : ''}`} onClick={() => { if (screen === 'title') leaveTitle() }}>
      {screen === 'title' && (
        <div className="title-wrap">
          <h1 className="sr-only">Brewed With Code</h1><TitleBoard />
          <div className="tagline">a cosy café you run yourself</div>
          <div className="press">tap or press any key</div>
          {/* straight in: the town, at the crossroads facing your café (a first-timer makes a save first) */}
          <button className="title-town" onClick={(e) => { e.stopPropagation(); if (latest()) continueGame(() => start(TOWN)); else viaPrologue(() => setScreen('modes')) }}>Enter the town</button>
        </div>
      )}
      {screen === 'title' && <button className="title-about" onClick={(e) => { e.stopPropagation(); setScreen('about') }}>About</button>}
      {screen === 'title' && <button className="title-tutorial" onClick={(e) => { e.stopPropagation(); setScreen('howto') }}><Book size={18} /> Tutorial</button>}

      {screen === 'main' && (() => {
        const l = latest(), playing = l && listSlots().active === l.id
        return (
          <div className="panel title-menu">
            <TitleBoard />
            {l ? <button className="tmb primary" data-act="continue" onClick={() => continueGame(() => start(PLAY[0]))}>
              <PlayTri size={22} /><span>Continue<small>{l.name || 'Kozie'} · {modeLabel(l.meta.mode)} · Day {l.day}</small></span></button>
              : <button className="tmb primary" data-act="new" onClick={() => { setPreset(null); setScreen('modes') }}><PlayTri size={22} /><span>New Game</span></button>}
            {l && <button className="tmb" data-act="new" onClick={() => { setPreset(null); setScreen('modes') }}><Spark size={22} /><span>New Game</span></button>}
            {l && <button className="tmb" data-act="town" onClick={() => continueGame(() => start(TOWN))}><PlayTri size={22} /><span>Enter the town<small>step out at the crossroads, facing your café</small></span></button>}
            <button className="tmb" data-act="load" onClick={() => setScreen('load')}><Load size={22} /><span>Load Game</span></button>
            <button className="tmb" data-act="howto" onClick={() => setScreen('howto')}><Book size={22} /><span>How to Play</span></button>
            <button className="tmb" data-act="demo" onClick={() => { setScreen('playing'); useDemo.getState().start() }}><PlayTri size={22} /><span>Watch a demo<small>the game plays a day by itself</small></span></button>
            <button className="tmb" data-act="settings" onClick={() => setScreen('settings')}><Gear size={22} /><span>Settings</span></button>
            <div className="tm-links"><button onClick={() => setScreen('about')}>About</button><button onClick={() => setScreen('credits')}>Credits</button><button onClick={() => setScreen('title')}>Title screen</button></div>
          </div>
        )
      })()}

      {screen === 'modes' && <ModeSelect onBack={() => setScreen('main')} onEnter={(m, d) => { setPreset({ mode: m, diff: d }); setScreen('newgame') }} />}
      {screen === 'newgame' && <NewGame preset={preset ?? undefined} onBack={() => setScreen(preset ? 'modes' : 'main')} />}
      {screen === 'load' && <LoadGame onBack={() => setScreen('main')} play={() => start(PLAY[0])} />}

      {screen === 'paused' && (
        <div className="panel pause-panel">
          <div className="logo small">Paused</div>
          <button className="big" onClick={() => setScreen('playing')}><b>Resume</b><span>back to where you were</span></button>
          <div className="pm-sec">
            <div className="pm-h">Stations &amp; Places</div>
            <div className="row">
              <button className={mode === 'walk' ? 'on' : ''} onClick={() => start(PLAY[0])}>Café Floor</button>
              <button className={mode === 'pov' ? 'on' : ''} onClick={() => { setMode('pov'); setScreen('playing') }}>Coffee Bar</button>
              <button className={mode === 'kitchen' ? 'on' : ''} onClick={() => { setMode('kitchen'); setScreen('playing') }}>Kitchen</button>
              <button className={mode === 'cake' ? 'on' : ''} data-act="cake-shortcut" onClick={() => { autoFullscreen(); setMode('cake'); setScreen('playing') }}>Cake Station</button>
              <button className={mode === 'dollhouse' ? 'on' : ''} onClick={() => start(PLAY[3])}>Dollhouse</button>
              <button onClick={() => start(TOWN)}>Town</button>
            </div>
          </div>
          <div className="pm-sec">
            <div className="pm-h">Café</div>
            <div className="row">
              <button data-act="todaymenu" onClick={() => useTodayMenu.getState().ask(() => {})}><Glyph e="" /> Today's Menu</button>
              <button data-act="book" onClick={() => useBook.getState().show()}><Glyph e="" /> Recipe Book</button>
              <button data-act="journal" onClick={() => setScreen('journal')}><Glyph e="" /> Café Journal</button>
              <button onClick={() => setScreen('howto')}>How to play</button>
              <button onClick={() => setScreen('about')}>About</button>
            </div>
          </div>
          <div className="pm-sec">
            <div className="pm-h">Game</div>
            <div className="row">
              <button onClick={() => setScreen('creator')}>Your character</button>
              <button onClick={() => setScreen('settings')}>Settings</button>
              <button onClick={() => { useShop.getState().openShop(false); setScreen('main') }}>Main menu</button>
              <button onClick={() => { useShop.getState().openShop(false); setMode('exterior'); setScreen('title') }}>Title screen</button>
            </div>
          </div>
        </div>
      )}

      {screen === 'journal' && <CafeJournal onBack={() => setScreen('paused')} onReplay={(() => { const m = currentMode(); return m === 'classic' || m === 'zen' ? () => setComic({ id: m, then: () => setComic(null) }) : undefined })()} />}

      {screen === 'settings' && (
        <div className="panel text">
          <div className="logo small">Settings</div>
          <label>Mouse sensitivity <input type="range" min={0.3} max={3} step={0.1} value={sens} onChange={(e) => { const v = Number(e.target.value); set(v); setSens(v) }} /> {sens.toFixed(1)}</label>
          <label>Graphics
            <button className={hq ? 'on' : ''} onClick={() => { save('quality', 'high'); setHq(true); location.reload() }}>High</button>
            <button className={!hq ? 'on' : ''} onClick={() => { save('quality', 'low'); setHq(false); location.reload() }}>Low (cooler, faster)</button>
          </label>
          <label>Time of day
            <button className={!realTime ? 'on' : ''} onClick={() => useClock.getState().setReal(false)}>Game time (1 min = 1 hour)</button>
            <button className={realTime ? 'on' : ''} onClick={() => useClock.getState().setReal(true)}>Real time (your clock)</button>
          </label>
          <label>Music <button className={musicOn ? 'on' : ''} onClick={() => { if (!musicOn) useMusic.getState().toggle() }}>On</button><button className={!musicOn ? 'on' : ''} onClick={() => { if (musicOn) useMusic.getState().toggle() }}>Muted</button> <small>(or press M)</small></label>
          <label>Opening story <button onClick={() => setComic({ id: 'prologue', then: () => setComic(null) })}>Replay the opening story</button></label>
          <label>Credits <Credits label="Artists and licences" className="" /></label>
          <label>Station tips <button onClick={() => { useLearned.getState().reset(); useGuide.setState({ on: true }) }}>Show station tips again</button></label>
          <button onClick={() => setScreen(mode === 'exterior' ? 'main' : 'paused')}>Back</button>
        </div>
      )}

      {screen === 'about' && <About onBack={() => setScreen(mode === 'exterior' ? 'main' : 'paused')} />}

      {screen === 'credits' && (
        <div className="panel text">
          <div className="logo small">Credits</div>
          {CREDITS.map((c) => <p key={c.url}><b>{c.what}</b>: <a href={c.url} target="_blank" rel="noreferrer">“{c.title}”</a> by {c.author} · {c.license}</p>)}
          <button onClick={() => setScreen('main')}>Back</button>
        </div>
      )}
    </div>
  )
}
