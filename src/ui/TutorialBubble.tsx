import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { KozieBody } from '../world/PlayerAvatar'
import { useTutorial } from '../systems/tutorial'
import { useTour } from '../systems/tour'
import { nextStep, type Step } from '../systems/targets'
import { useShop } from '../systems/shop'

// Kozie, the café's mascot (even when you play as someone else), teaches your first two orders from the corner
// of the screen. Each line follows nextStep(), the same logic that moves the glowing arrow on the counter.
const LINES: Record<number, Partial<Record<Step, string>>> = {
  0: {
    wait: "Hi, I'm Kozie! Your first customer is walking up.",
    glass: 'Drag a small glass ① onto the glowing mat.',
    grind: 'Hold grinder ② and release when the ring turns green.',
    pull: 'Hold the espresso machine and release on green.',
    pourShot: 'Drag the shot glass onto your glass.',
    serve: 'Drag your glass to the pass ⑥ to serve.',
  },
  1: {
    wait: 'Next guest wants a latte. Let’s steam some milk.',
    glass: 'Drag a medium glass ① onto the mat.',
    grind: 'Hold grinder ② and release on green.',
    pull: 'Hold the machine and release on green.',
    pourShot: 'Drag the shot glass into your glass.',
    fillPitcher: 'Hold milk ③ to fill the pitcher.',
    pitcherToWand: 'Drag the pitcher under the steam wand.',
    steam: 'Hold the purple steam knob and release on green.',
    pourMilk: 'Drag the pitcher over your glass and hold to pour.',
    serve: 'Drag your latte to the pass ⑥!',
  },
}

function Spin({ children }: { children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (g.current) { g.current.rotation.y = 0.35 + Math.sin(clock.elapsedTime * 1.3) * 0.25; g.current.position.y = Math.sin(clock.elapsedTime * 3) * 0.04 } })
  return <group ref={g}>{children}</group>
}

/** a little 3D Kozie for speech bubbles */
export function KozieAvatar() {
  return (
    <Canvas camera={{ position: [0, 0.9, 5.2], fov: 30 }} dpr={1} gl={{ alpha: true }}>
      <hemisphereLight args={['#fff3e6', '#5a3a70', 1.6]} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} />
      <group position={[0, -0.9, 0]}><Spin><KozieBody walking={() => false} /></Spin></group>
    </Canvas>
  )
}
export function TutorialBubble() {
  const { lesson, skip, t } = useTutorial()
  const tourOn = useTour((tr) => tr.active)
  const pouring = useShop((s) => s.pouringMilk || !!s.shaking)
  const [step, setStep] = useState<Step>('wait')
  const [bye, setBye] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  useEffect(() => { const id = setInterval(() => setStep(nextStep().id), 150); return () => clearInterval(id) }, [])
  // a goodbye line for a few seconds after the last lesson
  useEffect(() => { if (lesson === 2 && t) { setBye(true); const id = setTimeout(() => setBye(false), 5000); return () => clearTimeout(id) } }, [lesson, t])
  if (tourOn || (lesson >= 2 && !bye)) return null
  const text = lesson >= 2 ? "You're a barista now! Glowing arrows stay on if you need them."
    : pouring ? 'Keep holding… let go when it looks right!'
    : LINES[lesson][step] ?? nextStep().text
  if (collapsed) {
    return (
      <button className="tut-pill" onClick={() => setCollapsed(false)} aria-label="Show Kozie tutorial">
        <b>Kozie</b> · {lesson < 2 ? `lesson ${lesson + 1}/2` : 'tip'} ▾
      </button>
    )
  }
  return (
    <div className="tut">
      <div className="tut-kozie"><KozieAvatar /></div>
      <div className="tut-bubble">
        <div className="tut-name">
          <span>Kozie{lesson < 2 && <span> · lesson {lesson + 1} of 2</span>}</span>
          <button className="tut-min" onClick={() => setCollapsed(true)} aria-label="Collapse tutorial">−</button>
        </div>
        <div className="tut-text" key={text}>{text}</div>
        {lesson < 2 && <button className="tut-skip" onClick={skip}>skip tutorial</button>}
      </div>
    </div>
  )
}
