import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Townsperson, seatHip, type Pose } from '../world/folk/Townsperson'
import { folk, type FolkSpec } from '../world/folk/specs'

// Reel-only actors (27 Nov, the Bookie & Marsha love story): two named townsfolk the reel page can place, walk,
// sit, turn and blush, plus a few small props (a latte cup, a torn page with a heart, a bench). Only the embedded
// reel scene mounts this; the game never does.
const SCALE = 1.95
export type Actor = { spec: FolkSpec; on: boolean; pos: THREE.Vector3; face: number; pose: Pose; blush: number; y: number; lean: number; hop0: number
  walk: null | { from: THREE.Vector3; to: THREE.Vector3; t0: number; dur: number } }
const mk = (spec: FolkSpec): Actor => ({ spec, on: false, pos: new THREE.Vector3(), face: 0, pose: 'wait', blush: 0, y: 0, lean: 0, hop0: -9, walk: null })
export const actors: Record<string, Actor> = {}
const listeners = new Set<() => void>()
export const props = {
  cup: { on: false, pos: new THREE.Vector3(), lift: 0 },
  note: { on: false, pos: new THREE.Vector3(), face: 0, rise: 0 },
  bench: { on: false, pos: new THREE.Vector3(), face: 0 },
  heart: { on: false, pos: new THREE.Vector3(), t0: 0 },
  flower: { on: false, pos: new THREE.Vector3(), face: 0 },
  gate: { on: false, pos: new THREE.Vector3(), face: 0, shut: 0 },
  cart: { on: false, pos: new THREE.Vector3(), face: 0 }, // the journey trailer: the first tea stall
  kiosk: { on: false, pos: new THREE.Vector3(), face: 0 }, // …and the mini café
}
const now = () => performance.now() / 1000

export const actorApi = {
  cast: (name: string, kind: 'mallow' | 'paper', n: number, face?: Partial<FolkSpec['face']>) => { const sp = folk(kind, n); actors[name] = mk(face ? { ...sp, face: { ...sp.face, ...face } } as FolkSpec : sp); listeners.forEach((f) => f()) },
  place: (name: string, x: number, z: number, face = 0, pose: Pose = 'wait', y = 0) => { const a = actors[name]; Object.assign(a, { on: true, face, pose, y, walk: null }); a.pos.set(x, 0, z) },
  walk: (name: string, x: number, z: number, dur: number) => { const a = actors[name]; a.walk = { from: a.pos.clone(), to: new THREE.Vector3(x, 0, z), t0: now(), dur }
    a.face = Math.atan2(x - a.pos.x, z - a.pos.z); a.pose = 'walk' },
  pose: (name: string, p: Pose, face?: number) => { const a = actors[name]; a.pose = p; if (face !== undefined) a.face = face },
  blush: (name: string, v: number) => { actors[name].blush = v },
  lean: (name: string, v: number) => { actors[name].lean = v }, // tilt forward (radians): leaning in, the embrace
  hop: (name: string) => { actors[name].hop0 = now() },
  run: (name: string, x: number, z: number, dur: number) => actorApi.walk(name, x, z, dur), // same as walk; the page picks a short dur
  hide: (name: string) => { actors[name].on = false },
  prop: (id: keyof typeof props, on: boolean, x = 0, y = 0, z = 0, face = 0) => { const p = props[id] as { on: boolean; pos: THREE.Vector3; face?: number; t0?: number }
    p.on = on; p.pos.set(x, y, z); if ('face' in p) p.face = face; if ('t0' in p) p.t0 = now() },
  noteRise: (v: number) => { props.note.rise = v },
  gateShut: (v: number) => { props.gate.shut = v }, // 0 open … 1 closed (eased in the frame loop)
  flowerAt: (x: number, y: number, z: number) => { props.flower.pos.set(x, y, z) },
}

function ActorView({ name }: { name: string }) {
  const g = useRef<THREE.Group>(null), a = actors[name], pinked = useRef<{ m: THREE.MeshStandardMaterial; base: THREE.Color }[] | null>(null)
  const PINK = useMemo(() => new THREE.Color('#ff8fb1'), []), tilt = useRef<THREE.Group>(null)
  useEffect(() => { pinked.current = null }, [a.spec])
  useFrame(() => {
    const o = g.current; if (!o) return
    o.visible = a.on
    if (tilt.current) tilt.current.rotation.x += (a.lean - tilt.current.rotation.x) * 0.15
    if (a.walk) { const k = Math.min(1, (now() - a.walk.t0) / a.walk.dur); a.pos.lerpVectors(a.walk.from, a.walk.to, k); if (k >= 1) { a.walk = null; a.pose = 'wait' } }
    o.position.copy(a.pos); o.position.y = (a.pose === 'sit' ? a.y - seatHip(a.spec) * SCALE : a.y) + Math.max(0, Math.sin(Math.min(1, (now() - a.hop0) / 0.35) * Math.PI)) * 0.35; o.rotation.y += (((a.face - o.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * 0.2
    // blush: tint the body toward pink (the materials are cloned once, so other townsfolk never change)
    if (!pinked.current && a.spec.kind === 'mallow') { const list: { m: THREE.MeshStandardMaterial; base: THREE.Color }[] = []
      o.traverse((c) => { const m = (c as THREE.Mesh).material as THREE.MeshStandardMaterial
        if (m && (m as THREE.MeshStandardMaterial).color && !Array.isArray(m)) { const l = m.color.getHSL({ h: 0, s: 0, l: 0 }).l; if (l > 0.6) { const cl = m.clone(); (c as THREE.Mesh).material = cl; list.push({ m: cl, base: cl.color.clone() }) } } })
      if (list.length) pinked.current = list }
    pinked.current?.forEach(({ m, base }) => m.color.copy(base).lerp(PINK, a.blush * 0.75))
  })
  return <group ref={g}><group ref={tilt} scale={SCALE}><Townsperson spec={a.spec} getPose={() => a.pose} phase={name.length} /></group></group>
}

function Props() {
  const cart = useRef<THREE.Group>(null), kiosk = useRef<THREE.Group>(null)
  const flower = useRef<THREE.Group>(null), gl = useRef<THREE.Group>(null), gr = useRef<THREE.Group>(null), gate = useRef<THREE.Group>(null), shut = useRef(0)
  const cup = useRef<THREE.Group>(null), note = useRef<THREE.Group>(null), bench = useRef<THREE.Group>(null), heart = useRef<THREE.Group>(null)
  useFrame(() => {
    const t = now()
    if (cup.current) { cup.current.visible = props.cup.on; cup.current.position.copy(props.cup.pos) }
    if (note.current) { note.current.visible = props.note.on; note.current.position.copy(props.note.pos); note.current.position.y += props.note.rise; note.current.rotation.set(-0.15, props.note.face, Math.sin(t * 2) * 0.06) }
    if (bench.current) { bench.current.visible = props.bench.on; bench.current.position.copy(props.bench.pos); bench.current.rotation.y = props.bench.face }
    for (const [r, pr] of [[cart, props.cart], [kiosk, props.kiosk]] as const) if (r.current) { r.current.visible = pr.on; r.current.position.copy(pr.pos); r.current.rotation.y = pr.face }
    if (flower.current) { flower.current.visible = props.flower.on; flower.current.position.copy(props.flower.pos); flower.current.rotation.z = Math.sin(t * 2) * 0.08 }
    if (gate.current) { gate.current.visible = props.gate.on; gate.current.position.copy(props.gate.pos); gate.current.rotation.y = props.gate.face
      shut.current += (props.gate.shut - shut.current) * 0.06; if (gl.current) gl.current.rotation.y = (1 - shut.current) * 1.45; if (gr.current) gr.current.rotation.y = -(1 - shut.current) * 1.45 }
    if (heart.current) { const k = Math.min(1, (t - props.heart.t0) / 0.5); heart.current.visible = props.heart.on
      heart.current.position.copy(props.heart.pos); heart.current.position.y += Math.sin(t * 2.4) * 0.06; const s = k < 1 ? k * 1.25 : 1 + Math.sin(t * 5) * 0.06; heart.current.scale.setScalar(Math.max(0.01, s)) }
  })
  const heartShape = useMemo(() => { const s = new THREE.Shape(); s.moveTo(0, -0.3); s.bezierCurveTo(-0.55, 0.05, -0.32, 0.5, 0, 0.22); s.bezierCurveTo(0.32, 0.5, 0.55, 0.05, 0, -0.3); return s }, [])
  const wood = useMemo(() => new THREE.MeshStandardMaterial({ color: '#9a6038', roughness: 0.8 }), []), iron = useMemo(() => new THREE.MeshStandardMaterial({ color: '#3d2446', roughness: 0.5 }), [])
  return (
    <>
      <group ref={cup} visible={false}>
        <mesh position={[0, 0.16, 0]}><cylinderGeometry args={[0.12, 0.09, 0.32, 20]} /><meshStandardMaterial color="#fff6ee" roughness={0.4} /></mesh>
        <mesh position={[0, 0.315, 0]}><cylinderGeometry args={[0.112, 0.112, 0.01, 20]} /><meshStandardMaterial color="#c99a72" /></mesh>
        <mesh position={[0, 0.14, 0]}><cylinderGeometry args={[0.122, 0.1, 0.1, 20]} /><meshStandardMaterial color="#e5689f" roughness={0.7} /></mesh>
      </group>
      <group ref={note} visible={false}>
        <mesh><planeGeometry args={[0.5, 0.62]} /><meshStandardMaterial color="#fffaf0" side={THREE.DoubleSide} roughness={0.9} /></mesh>
        {[-0.18, -0.06, 0.06, 0.18].map((y) => <mesh key={y} position={[0, y, 0.002]}><planeGeometry args={[0.42, 0.008]} /><meshStandardMaterial color="#9fc3e6" /></mesh>)}
        <mesh position={[0, 0, 0.006]} scale={0.55}><shapeGeometry args={[heartShape]} /><meshStandardMaterial color="#e5457a" side={THREE.DoubleSide} /></mesh>
      </group>
      <group ref={bench} visible={false}>
        {[-0.18, 0, 0.18].map((z) => <mesh key={z} position={[0, 0.48, z]} castShadow><boxGeometry args={[2.6, 0.06, 0.16]} /><primitive object={wood} attach="material" /></mesh>)}
        {[0.72, 0.92].map((y) => <mesh key={y} position={[0, y, -0.3]} castShadow><boxGeometry args={[2.6, 0.12, 0.05]} /><primitive object={wood} attach="material" /></mesh>)}
        {[-1.15, 1.15].map((x) => <group key={x} position={[x, 0, 0]}><mesh position={[0, 0.24, 0]}><boxGeometry args={[0.07, 0.48, 0.42]} /><primitive object={iron} attach="material" /></mesh>
          <mesh position={[0, 0.72, -0.3]}><boxGeometry args={[0.07, 0.5, 0.07]} /><primitive object={iron} attach="material" /></mesh></group>)}
      </group>
      <group ref={cart} visible={false}><TeaCart /></group>
      <group ref={kiosk} visible={false}><Kiosk /></group>
      <group ref={flower} visible={false}>
        <mesh position={[0, 0.18, 0]}><cylinderGeometry args={[0.012, 0.012, 0.36, 6]} /><meshStandardMaterial color="#4f9a4a" /></mesh>
        {[0, 1, 2, 3, 4].map((i) => <mesh key={i} position={[Math.cos(i * 1.2566) * 0.07, 0.38, Math.sin(i * 1.2566) * 0.07]}><sphereGeometry args={[0.055, 10, 8]} /><meshStandardMaterial color="#ff8fb8" roughness={0.6} /></mesh>)}
        <mesh position={[0, 0.39, 0]}><sphereGeometry args={[0.04, 10, 8]} /><meshStandardMaterial color="#ffd84a" /></mesh>
      </group>
      <group ref={gate} visible={false}>
        {[[-1, gl], [1, gr]].map(([side, ref]) => <group key={side as number} position={[(side as number) * 2.6, 0, 0]} ref={ref as React.RefObject<THREE.Group>}>
          <group position={[-(side as number) * 1.3, 0, 0]}>
            {[0.15, 1.1, 2.05].map((y) => <mesh key={y} position={[0, y + 0.1, 0]}><boxGeometry args={[2.6, 0.08, 0.08]} /><primitive object={iron} attach="material" /></mesh>)}
            {[-1.2, -0.6, 0, 0.6, 1.2].map((x) => <mesh key={x} position={[x, 1.15, 0]}><cylinderGeometry args={[0.035, 0.035, 2.3, 6]} /><primitive object={iron} attach="material" /></mesh>)}
            {[-1.2, -0.6, 0, 0.6, 1.2].map((x) => <mesh key={'t' + x} position={[x, 2.4, 0]}><coneGeometry args={[0.08, 0.2, 6]} /><meshStandardMaterial color="#e0b040" metalness={0.4} roughness={0.4} /></mesh>)}
          </group></group>)}
      </group>
      <group ref={heart} visible={false}><mesh><shapeGeometry args={[heartShape]} /><meshStandardMaterial color="#ff5c8d" emissive="#ff2f6d" emissiveIntensity={0.35} side={THREE.DoubleSide} /></mesh></group>
    </>
  )
}

export function Actors() {
  const [v, setV] = useState(0)
  useEffect(() => { const f = () => setV((n) => n + 1); listeners.add(f); return () => { listeners.delete(f) } }, [])
  return <>{Object.keys(actors).map((n) => <ActorView key={n + v} name={n} />)}<Props /></>
}

// ── journey-trailer set pieces (reel-only), in the game's chunky rounded style ──
const M = (c: string, r = 0.7) => new THREE.MeshStandardMaterial({ color: c, roughness: r })
const PINK = M('#f39bbb'), PINKD = M('#d9628f'), WOOD = M('#a8693f'), WOODD = M('#6e3f25'), CREAM = M('#fff4e4'), PLUM = M('#4a2a5e'), GOLD = M('#f2c34e', .4), MINT = M('#8fd6c0')
function Stripes({ w, d, y, n = 6, a = PINK, b = CREAM, tilt = 0 }: { w: number; d: number; y: number; n?: number; a?: THREE.Material; b?: THREE.Material; tilt?: number }) {
  return <group position={[0, y, 0]} rotation={[tilt, 0, 0]}>{Array.from({ length: n }, (_, i) => <mesh key={i} position={[-w / 2 + w / n * (i + .5), 0, 0]} castShadow><boxGeometry args={[w / n, .06, d]} /><primitive object={i % 2 ? b : a} attach="material" /></mesh>)}</group>
}
function TeaCart() {
  return <group>
    <mesh position={[0, .62, 0]} castShadow><boxGeometry args={[1.7, .7, .85]} /><primitive object={PINK} attach="material" /></mesh>
    <mesh position={[0, .99, 0]} castShadow><boxGeometry args={[1.86, .07, 1.0]} /><primitive object={WOOD} attach="material" /></mesh>
    <mesh position={[0, .62, .43]}><boxGeometry args={[1.4, .44, .02]} /><primitive object={CREAM} attach="material" /></mesh>
    {[-.62, .62].map((x) => <group key={x} position={[x, .28, .46]} rotation={[0, 0, 0]}><mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[.27, .27, .09, 22]} /><primitive object={WOODD} attach="material" /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, .05]}><cylinderGeometry args={[.08, .08, .04, 12]} /><primitive object={GOLD} attach="material" /></mesh></group>)}
    {[[-.82, -.4], [.82, -.4], [-.82, .4], [.82, .4]].map(([x, z]) => <mesh key={`${x}${z}`} position={[x, 1.55, z]}><cylinderGeometry args={[.03, .03, 1.1, 8]} /><primitive object={PLUM} attach="material" /></mesh>)}
    <Stripes w={2.05} d={1.15} y={2.12} n={7} tilt={.08} />
    {/* a teapot and three cups on the counter */}
    <group position={[-.35, 1.2, 0]}><mesh scale={[1, .8, 1]} castShadow><sphereGeometry args={[.2, 20, 14]} /><primitive object={MINT} attach="material" /></mesh>
      <mesh position={[.2, .03, 0]} rotation={[0, 0, -.9]}><cylinderGeometry args={[.025, .045, .2, 8]} /><primitive object={MINT} attach="material" /></mesh>
      <mesh position={[0, .17, 0]}><sphereGeometry args={[.05, 10, 8]} /><primitive object={GOLD} attach="material" /></mesh></group>
    {[.15, .38, .61].map((x) => <mesh key={x} position={[x, 1.09, .12]} castShadow><cylinderGeometry args={[.07, .055, .13, 14]} /><primitive object={CREAM} attach="material" /></mesh>)}
    {/* a chalk sign: TEA */}
    <group position={[.95, .55, .2]} rotation={[0, -.5, .1]}><mesh><boxGeometry args={[.42, .55, .04]} /><primitive object={PLUM} attach="material" /></mesh>
      <mesh position={[0, .05, .025]}><boxGeometry args={[.28, .08, .005]} /><primitive object={CREAM} attach="material" /></mesh><mesh position={[0, -.08, .025]}><boxGeometry args={[.2, .05, .005]} /><primitive object={PINK} attach="material" /></mesh></group>
  </group>
}
function Kiosk() {
  return <group>
    <mesh position={[0, 1.15, -.2]} castShadow receiveShadow><boxGeometry args={[3.0, 2.3, 2.0]} /><primitive object={CREAM} attach="material" /></mesh>
    <mesh position={[0, .45, .84]} castShadow><boxGeometry args={[3.04, .9, .12]} /><primitive object={PINK} attach="material" /></mesh>
    <mesh position={[0, .92, .98]} castShadow><boxGeometry args={[2.7, .07, .4]} /><primitive object={WOOD} attach="material" /></mesh>
    <mesh position={[0, 1.55, .81]}><boxGeometry args={[2.4, 1.0, .02]} /><meshStandardMaterial color="#ffe9b8" emissive="#ffcf7a" emissiveIntensity={.35} /></mesh>
    <Stripes w={3.4} d={1.0} y={2.35} n={9} tilt={.35} />
    <mesh position={[0, 2.62, -.2]} castShadow><boxGeometry args={[3.2, .14, 2.2]} /><primitive object={PINKD} attach="material" /></mesh>
    <group position={[0, 3.05, .6]}><mesh><boxGeometry args={[1.7, .5, .08]} /><primitive object={PLUM} attach="material" /></mesh>
      <mesh position={[0, 0, .045]}><boxGeometry args={[1.3, .16, .01]} /><primitive object={GOLD} attach="material" /></mesh></group>
    {[[-2.4, 2.0], [2.5, 2.3]].map(([x, z]) => <group key={x} position={[x, 0, z]}>
      <mesh position={[0, .72, 0]} castShadow><cylinderGeometry args={[.5, .5, .06, 22]} /><primitive object={CREAM} attach="material" /></mesh>
      <mesh position={[0, .36, 0]}><cylinderGeometry args={[.05, .08, .72, 10]} /><primitive object={PLUM} attach="material" /></mesh>
      {[-.75, .75].map((cx) => <group key={cx} position={[cx, 0, 0]}><mesh position={[0, .42, 0]} castShadow><cylinderGeometry args={[.22, .22, .06, 16]} /><primitive object={PINK} attach="material" /></mesh>
        <mesh position={[0, .21, 0]}><cylinderGeometry args={[.03, .03, .42, 8]} /><primitive object={PLUM} attach="material" /></mesh></group>)}
      <mesh position={[.1, .8, 0]}><cylinderGeometry args={[.06, .05, .11, 12]} /><primitive object={CREAM} attach="material" /></mesh></group>)}
  </group>
}
