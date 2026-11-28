// The sound kit: real recordings for the coffee bar (loop / once) plus tiny synthesised UI sounds (bell, chimes, clicks).
let ctx: AudioContext | null = null
const ac = () => (ctx ??= new AudioContext())


// Real recordings for the coffee bar (29 Nov, CC0 from BigSoundBank, trimmed into seamless loops; see
// docs/ASSET_LICENSE_REGISTER.md): the hand grinder, the espresso pump, the steam hiss, a pour, the cream can.
// The old filtered-noise loops sounded like static, so they're gone.
const BASE = (import.meta as unknown as { env: { BASE_URL: string } }).env.BASE_URL
export type Sample = 'grind' | 'shot' | 'steam' | 'pour' | 'spray' | 'cafe'
const GAIN: Record<Sample, number> = { grind: 0.5, shot: 0.35, steam: 0.32, pour: 0.55, spray: 0.6, cafe: 0.35 }
const buffers = new Map<Sample, Promise<AudioBuffer | null>>()
const sample = (k: Sample) => {
  let b = buffers.get(k)
  if (!b) { b = fetch(`${BASE}assets/sfx/${k}.mp3`).then((r) => r.arrayBuffer()).then((d) => ac().decodeAudioData(d)).catch(() => null); buffers.set(k, b) }
  return b
}
/** warm the bar's sounds up front so the first shot isn't silent while a file loads */
export const preloadBarSounds = () => (['grind', 'shot', 'steam', 'pour', 'spray'] as Sample[]).forEach(sample)

/** a looping recording you start and stop (held actions); fades in and out so it never clicks */
export function loop(kind: Sample, vol = 1) {
  const a = ac(); if (a.state === 'suspended') a.resume()
  const g = a.createGain(); g.gain.value = 0; g.connect(a.destination)
  let src: AudioBufferSourceNode | null = null, stopped = false
  sample(kind).then((buf) => {
    if (!buf || stopped) return
    src = a.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(g)
    src.start(0, Math.random() * buf.duration) // start somewhere new each time, so repeats don't sound identical
    g.gain.setTargetAtTime(GAIN[kind] * vol * (kind === 'cafe' ? 0 : 1), a.currentTime, 0.04)
  })
  return {
    set: (k: number) => { if (src) src.playbackRate.value = 0.9 + k * 0.2 },
    /** 0..1 on top of the sound's own level */
    gain: (v: number) => { if (src) g.gain.setTargetAtTime(GAIN[kind] * vol * v, a.currentTime, 0.2) },
    stop: () => { stopped = true; g.gain.setTargetAtTime(0, a.currentTime, 0.06); setTimeout(() => { try { src?.stop() } catch { /* never started */ } g.disconnect() }, 400) },
  }
}
/** a recording played once */
export function once(kind: Sample, vol = 1) {
  const a = ac(); if (a.state === 'suspended') a.resume()
  sample(kind).then((buf) => { if (!buf) return; const src = a.createBufferSource(), g = a.createGain(); g.gain.value = GAIN[kind] * vol; src.buffer = buf; src.connect(g).connect(a.destination); src.start() })
}

// a real button click (21 Nov): a crisp filtered tick + a tiny low 'thock', like pressing a physical key.
// Debounced, so a button that also plays it from its own handler never clicks twice.
let lastClick = 0
function click() {
  const a = ac(), now = a.currentTime; if (now - lastClick < 0.06) return; lastClick = now
  const n = Math.floor(a.sampleRate * 0.03), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 6)
  const src = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain()
  src.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = 3600; bp.Q.value = 1.4; g.gain.value = 0.55
  src.connect(bp).connect(g).connect(a.destination); src.start(now)
  const o = a.createOscillator(), og = a.createGain()
  o.type = 'sine'; o.frequency.setValueAtTime(190, now); o.frequency.exponentialRampToValueAtTime(80, now + 0.05)
  og.gain.setValueAtTime(0.22, now); og.gain.exponentialRampToValueAtTime(0.0001, now + 0.07)
  o.connect(og).connect(a.destination); o.start(now); o.stop(now + 0.09)
}
// every on-screen button clicks
if (typeof window !== 'undefined') window.addEventListener('pointerdown', (e) => { const t = e.target as HTMLElement | null; if (t && t.closest && t.closest('button')) { try { click() } catch { /* no audio yet */ } } }, true)

function tone(freq: number, at: number, dur: number, vol = 0.2, type: OscillatorType = 'sine') {
  const a = ac(), o = a.createOscillator(), g = a.createGain()
  o.type = type; o.frequency.value = freq
  g.gain.setValueAtTime(0, a.currentTime + at); g.gain.linearRampToValueAtTime(vol, a.currentTime + at + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + at + dur)
  o.connect(g).connect(a.destination); o.start(a.currentTime + at); o.stop(a.currentTime + at + dur + 0.05)
}
export const sfx = {
  bell: () => { tone(1568, 0, 1.2, 0.25); tone(2349, 0, 0.9, 0.08) },
  tap: () => click(),
  good: () => { tone(784, 0, 0.18, 0.15, 'triangle'); tone(1047, 0.08, 0.25, 0.15, 'triangle') },
  perfect: () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.07, 0.35, 0.14, 'triangle')) },
  meh: () => tone(330, 0, 0.25, 0.12, 'triangle'),
  coins: () => { for (let i = 0; i < 5; i++) tone(1800 + i * 120, i * 0.05, 0.12, 0.08, 'square') },
}
