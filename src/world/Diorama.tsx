import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { useOpening, type DioramaSel } from '../ui/opening/store'
import { Townsperson } from './folk/Townsperson'
import { folk } from './folk/specs'
import { previewHour } from '../systems/clock'
import { NiceTree } from './Scenery'
import { anim } from '../systems/anim'
import { kozieCtl } from './Kozie'
import { useGame } from '../systems/store'

// ── The mode-selection garden (28 Nov) ──────────────────────────────────────────────────────
// Standing in the café's garden at sunset, eye level: the REAL teapot café big in the middle (the same meshes the
// game draws, not a copy), its garden nook on the left (Zen: the same café, at your own pace), the storybook tent on
// the right (Story, coming soon), a stone path, rope fences, lanterns and flowers in front, the game's own forest
// behind, under a pink sky. The town around it is hidden (not unloaded) while this shows. World units throughout.
const NOOK = new THREE.Vector3(-21, 0, 40)    // the Zen garden nook (pergola, bench, a cup on a little table)
const TENT = new THREE.Vector3(29, 0, 14)     // the storybook tent
const ROAD: [number, number] = [21.6 * 1.2 - 0.6, 29.1 * 1.2 + 0.6] // the street's road band (world z), from streetLayout

type Shot = { p: [number, number, number]; l: [number, number, number]; f: number }
export const DIORAMA_SHOTS: Record<DioramaSel, Shot> = {
  overview: { p: [2, 7, 84], l: [1, 12.5, 8], f: 46 },   // eye level in the garden: café centre (the sky above it for the title), nook left, tent right
  classic: { p: [0, 6, 50], l: [0, 9.5, 12], f: 40 },     // up the path to the café's door
  zen: { p: [-11, 4.6, 60], l: [-21, 3.2, 40], f: 40 },   // into the garden nook: bench, cup, blossom
  story: { p: [21, 5, 42], l: [29, 5.5, 14], f: 40 },     // the tent's book-door
}
const HOUR: Record<DioramaSel, number> = { overview: 17.6, classic: 11, zen: 16.4, story: 18.6 }
const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2)
const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const rng = (s: number) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }

/** while the garden shows: hide the town (but keep the ground and the forest), and a sunset sky with soft distance */
function useGardenWorld(on: boolean) {
  const { scene } = useThree(), kept = useRef<THREE.Object3D[]>([])
  useFrame(() => { if (on) for (const o of kept.current) if (o.visible) o.visible = false }) // the game's culling re-shows far things
  useEffect(() => {
    if (!on) return
    const hidden: THREE.Object3D[] = [], p = new THREE.Vector3(), sz = new THREE.Vector3(), box = new THREE.Box3()
    const hide = (o: THREE.Object3D) => { if (o.visible) { o.visible = false; hidden.push(o) } }
    const own = (o: THREE.Object3D) => { for (let x: THREE.Object3D | null = o; x; x = x.parent) if (x.name === 'DIORAMA') return true; return false }
    scene.updateMatrixWorld(true)
    scene.traverse((o) => { if (/^p:/.test(o.name) && !/^p:(street|terrain|grass|forest|outskirts|edge)$/.test(o.name)) hide(o) })
    // the street: keep the café's own dressing (signboard, door lamps, planters); the road, its markings and the
    // shops along it go, so the garden runs right up to the café
    scene.traverse((o) => {
      if (o.name !== 'p:street') return
      o.traverse((c) => { const m = c as THREE.Mesh; if (!m.isMesh || own(m)) return
        box.setFromObject(m); if (box.isEmpty()) return; box.getCenter(p); const r = box.getSize(sz).length() / 2
        if (Math.hypot(p.x, p.z - 10) + r * 0.8 > 34 || (p.y < 0.35 && p.z > ROAD[0] && p.z < ROAD[1])) hide(m) })
    })
    kept.current = hidden
    // the sky: a sunset gradient, and a pink haze so the forest softens into the distance
    const was = { bg: scene.background, fog: scene.fog }
    const c = document.createElement('canvas'); c.width = 4; c.height = 512; const x = c.getContext('2d')!, g = x.createLinearGradient(0, 0, 0, 512)
    g.addColorStop(0, '#b9a2e0'); g.addColorStop(0.45, '#f2b6cf'); g.addColorStop(0.75, '#ffd7c2'); g.addColorStop(1, '#ffe6c9'); x.fillStyle = g; x.fillRect(0, 0, 4, 512)
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; scene.background = tx
    scene.fog = new THREE.Fog('#f6c9d4', 70, 190)
    return () => { kept.current = []; hidden.forEach((o) => { o.visible = true }); scene.background = was.bg; scene.fog = was.fog; tx.dispose() }
  }, [on, scene])
}

export function Diorama() {
  const on = useOpening((o) => o.on)
  useGardenWorld(on)
  if (!on) return null
  return <group name="DIORAMA"><DioramaCamera /><Atmosphere /><KozieHost /><Garden /><ZenNook /><StoryTent /><Life /><Signs /></group>
}

// the light per selection (display only: no save's clock is touched)
function Atmosphere() {
  const sel = useOpening((o) => o.sel)
  useEffect(() => { previewHour(HOUR[sel]) }, [sel])
  useEffect(() => () => previewHour(null), [])
  return null
}

// Kozie, by the path in the front corner, waving you in (the game's own Kozie)
function KozieHost() {
  useEffect(() => {
    const k = anim.kozie, was = { free: k.free, s: k.s, heading: k.heading, faceCam: k.faceCam, pos: k.pos.clone() }
    const shown = useGame.getState().kozie; useGame.setState({ kozie: true }) // the game only draws Kozie when this is on
    Object.assign(k, { free: true, s: 1.25, walking: false, faceCam: true }); k.pos.set(-15.5 / 1.2, 0, 57 / 1.2); kozieCtl.m?.pose('wave')
    return () => { Object.assign(k, { free: was.free, s: was.s, heading: was.heading, faceCam: was.faceCam, hidden: false }); k.pos.copy(was.pos); kozieCtl.m?.pose('excited'); useGame.setState({ kozie: shown }) }
  }, [])
  useFrame(() => { const sel = useOpening.getState().sel; anim.kozie.hidden = sel !== 'overview' && sel !== 'classic' })
  return null
}

// the camera: eased moves between the four shots (cuts with reduced motion), a gentle breathing sway in the overview
function DioramaCamera() {
  const from = useRef<Shot>(DIORAMA_SHOTS.overview), to = useRef<Shot>(DIORAMA_SHOTS.overview), t0 = useRef(0), last = useRef<DioramaSel>('overview')
  const cur = useMemo(() => ({ p: new THREE.Vector3(...DIORAMA_SHOTS.overview.p), l: new THREE.Vector3(...DIORAMA_SHOTS.overview.l), f: DIORAMA_SHOTS.overview.f }), [])
  useFrame(({ camera, clock }) => {
    const sel = useOpening.getState().sel, t = clock.elapsedTime
    if (sel !== last.current) { from.current = { p: cur.p.toArray() as Shot['p'], l: cur.l.toArray() as Shot['l'], f: cur.f }; to.current = DIORAMA_SHOTS[sel]; t0.current = t; last.current = sel }
    const u = reduced ? 1 : ease(Math.min(1, (t - t0.current) / 0.9)), a = from.current, b = to.current
    cur.p.set(a.p[0] + (b.p[0] - a.p[0]) * u, a.p[1] + (b.p[1] - a.p[1]) * u, a.p[2] + (b.p[2] - a.p[2]) * u)
    cur.l.set(a.l[0] + (b.l[0] - a.l[0]) * u, a.l[1] + (b.l[1] - a.l[1]) * u, a.l[2] + (b.l[2] - a.l[2]) * u)
    cur.f = a.f + (b.f - a.f) * u
    const sway = reduced ? 0 : Math.sin(t * 0.25) * 0.6
    const cam = camera as THREE.PerspectiveCamera
    cam.position.set(cur.p.x + sway, cur.p.y + (reduced ? 0 : Math.sin(t * 0.33) * 0.15), cur.p.z); cam.lookAt(cur.l)
    if (Math.abs(cam.fov - cur.f) > 0.01) { cam.fov = cur.f; cam.updateProjectionMatrix() }
  }) // no priority (a positive one would stop the game's render); mounted after the world, so this runs last
  return null
}

const PINK = '#f4a9c4', LILAC = '#c9b2ea', CREAM = '#fff3e4', GOLD = '#f2c34e', PLUM = '#5e2a75', WOOD = '#8a5a3c', WOOD_D = '#5d3a26'

// ── the garden: stone path, rope fences, lanterns, flowers, blossom trees ──
function Garden() {
  const stones = useMemo(() => { const r = rng(7), out: [number, number, number, number][] = []
    for (let i = 0; i < 38; i++) { const k = i / 37, z = 74 - k * 50, x = Math.sin(k * 3.2) * 4.5 + (r() - 0.5) * 2.2; out.push([x, z, 0.9 + r() * 0.7, r() * 3]) }
    for (let i = 0; i < 16; i++) { const k = i / 15; out.push([6 + k * 18 + (r() - 0.5), 33 - k * 16 + (r() - 0.5), 0.8 + r() * 0.5, r() * 3]) } // to the tent
    for (let i = 0; i < 14; i++) { const k = i / 13; out.push([-5 - k * 17 + (r() - 0.5), 36 - k * 12 + (r() - 0.5), 0.8 + r() * 0.5, r() * 3]) } // to the nook
    return out }, [])
  const stoneMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d9c6b6', roughness: 0.95 }), [])
  const flowers = useMemo(() => { const r = rng(42), cols = ['#ff9cc4', '#ffffff', '#c9a8ee', '#ffd36b', '#ff7fb0'], out: { p: [number, number, number]; c: string; s: number }[] = []
    const patch = (cx: number, cz: number, n: number, rad: number) => { for (let i = 0; i < n; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * rad; out.push({ p: [cx + Math.cos(a) * d, 0.35 + r() * 0.5, cz + Math.sin(a) * d], c: cols[Math.floor(r() * cols.length)], s: 0.22 + r() * 0.2 }) } }
    patch(-14, 62, 70, 7); patch(18, 62, 70, 7); patch(-30, 48, 40, 5); patch(14, 40, 40, 5); patch(-34, 30, 50, 6); patch(38, 28, 40, 5); patch(-6, 28, 25, 3); patch(8, 28, 25, 3)
    return out }, [])
  const fMat = useMemo(() => new Map<string, THREE.MeshStandardMaterial>(), [])
  const fm = (c: string) => { let m = fMat.get(c); if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, emissive: c, emissiveIntensity: 0.08 }); fMat.set(c, m) } return m }
  const leaf = useMemo(() => new THREE.MeshStandardMaterial({ color: '#6fa35a', roughness: 0.9 }), [])
  return (
    <group>
      {stones.map(([x, z, s, r], i) => <mesh key={i} position={[x, 0.06, z]} rotation={[0, r, 0]} scale={[s * 1.3, 0.12, s]} material={stoneMat} receiveShadow><cylinderGeometry args={[1, 1.05, 1, 9]} /></mesh>)}
      {flowers.filter((_, i) => i % 6 === 0).map((f, i) => <mesh key={'b' + i} position={[f.p[0], 0.25, f.p[2]]} material={leaf} scale={[1.3, 0.7, 1.3]}><sphereGeometry args={[0.7, 10, 8]} /></mesh>)}
      {flowers.map((f, i) => <mesh key={i} position={f.p} material={fm(f.c)} scale={f.s}><icosahedronGeometry args={[1, 0]} /></mesh>)}
      <RopeFence pts={[[-6, 70], [-7.5, 62], [-9, 54], [-10, 47]]} />
      <RopeFence pts={[[8, 70], [9.5, 62], [10.5, 54], [11, 47]]} />
      <Lantern at={[-8.2, 0, 66]} h={3.2} /><Lantern at={[10.2, 0, 66]} h={3.2} /><Lantern at={[-10.5, 0, 48]} h={2.6} /><Lantern at={[11.5, 0, 48]} h={2.6} />
      <Lantern at={[-20, 0, 30]} h={2.4} /><Lantern at={[22, 0, 27]} h={2.4} />
      {/* blossom trees frame the scene (the game's own tree models, tinted pink) */}
      <NiceTree x={-40} z={44} h={15} kind={2} tint="#ffb3cf" /><NiceTree x={-46} z={14} h={17} kind={3} tint="#f7a6c6" />
      <NiceTree x={44} z={40} h={13} kind={1} tint="#ffc2d6" /><NiceTree x={47} z={6} h={16} kind={4} tint="#9dc483" />
      <NiceTree x={-26} z={66} h={11} kind={0} tint="#ffbcd4" />
    </group>
  )
}
function Lantern({ at, h }: { at: [number, number, number]; h: number }) {
  const m = useRef<THREE.MeshStandardMaterial>(null)
  useFrame(({ clock }) => { if (m.current) m.current.emissiveIntensity = 1.1 + Math.sin(clock.elapsedTime * 3 + at[0]) * 0.12 })
  return (
    <group position={at}>
      <mesh position={[0, h / 2, 0]}><boxGeometry args={[0.22, h, 0.22]} /><meshStandardMaterial color={WOOD_D} roughness={0.8} /></mesh>
      <group position={[0, h + 0.45, 0]}>
        <mesh><boxGeometry args={[0.8, 0.9, 0.8]} /><meshStandardMaterial ref={m} color="#ffe2a8" emissive="#ffb547" emissiveIntensity={1.1} transparent opacity={0.92} /></mesh>
        {[-1, 1].map((sx) => [-1, 1].map((sz) => <mesh key={`${sx}${sz}`} position={[sx * 0.4, 0, sz * 0.4]}><boxGeometry args={[0.09, 0.95, 0.09]} /><meshStandardMaterial color={WOOD_D} /></mesh>))}
        <mesh position={[0, 0.55, 0]}><coneGeometry args={[0.65, 0.4, 4]} /><meshStandardMaterial color={WOOD_D} /></mesh>
      </group>
      <pointLight position={[0, h + 0.45, 0]} intensity={4} distance={8} color="#ffc070" />
    </group>
  )
}
function RopeFence({ pts }: { pts: [number, number][] }) {
  const rope = useMemo(() => { const c = new THREE.CatmullRomCurve3(pts.flatMap(([x, z], i) => { const out = [new THREE.Vector3(x, 1.25, z)]; const n = pts[i + 1]; if (n) out.push(new THREE.Vector3((x + n[0]) / 2, 0.85, (z + n[1]) / 2)); return out })); return new THREE.TubeGeometry(c, 60, 0.07, 6, false) }, [pts])
  return (
    <group>
      {pts.map(([x, z], i) => <mesh key={i} position={[x, 0.7, z]}><cylinderGeometry args={[0.2, 0.24, 1.4, 8]} /><meshStandardMaterial color={WOOD} roughness={0.85} /></mesh>)}
      <mesh geometry={rope}><meshStandardMaterial color="#c9a477" roughness={0.9} /></mesh>
    </group>
  )
}

// ── Zen: the café's garden nook: a pergola with vines and blossom, a cushioned bench, a little table with a cup ──
function ZenNook() {
  const vines = useMemo(() => { const r = rng(5), out: [number, number, number, string, number][] = []
    for (let i = 0; i < 60; i++) { const onTop = r() < 0.6, x = (r() - 0.5) * 8.5, z = (r() - 0.5) * 5.5
      out.push(onTop ? [x, 5.3 + r() * 0.5, z, r() < 0.35 ? '#ffa8c8' : '#7fb36a', 0.35 + r() * 0.35] : [r() < 0.5 ? -4.2 : 4.2, 1 + r() * 4.2, z, r() < 0.3 ? '#ffffff' : '#78ad62', 0.3 + r() * 0.25]) }
    return out }, [])
  return (
    <group position={NOOK.toArray()} rotation={[0, 0.5, 0]}>
      {[[-4.2, -2.6], [4.2, -2.6], [-4.2, 2.6], [4.2, 2.6]].map(([x, z]) => <mesh key={`${x}${z}`} position={[x, 2.7, z]} castShadow><boxGeometry args={[0.45, 5.4, 0.45]} /><meshStandardMaterial color={WOOD} roughness={0.85} /></mesh>)}
      {[-2.6, 2.6].map((z) => <mesh key={z} position={[0, 5.5, z]}><boxGeometry args={[9.6, 0.4, 0.4]} /><meshStandardMaterial color={WOOD} /></mesh>)}
      {[-3.6, -1.8, 0, 1.8, 3.6].map((x) => <mesh key={x} position={[x, 5.8, 0]}><boxGeometry args={[0.3, 0.3, 6.4]} /><meshStandardMaterial color={WOOD_D} /></mesh>)}
      {vines.map(([x, y, z, c, s], i) => <mesh key={i} position={[x, y, z]} scale={s}><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color={c} roughness={0.8} /></mesh>)}
      <mesh position={[0, 0.7, -1.6]}><boxGeometry args={[5, 0.3, 1.4]} /><meshStandardMaterial color={WOOD} /></mesh>
      <mesh position={[0, 1.05, -1.6]}><boxGeometry args={[4.8, 0.45, 1.3]} /><meshStandardMaterial color="#f6b6cc" roughness={0.9} /></mesh>
      <mesh position={[0, 1.8, -2.25]}><boxGeometry args={[4.8, 1.2, 0.35]} /><meshStandardMaterial color="#f6b6cc" roughness={0.9} /></mesh>
      <mesh position={[0.2, 0.75, 0.9]}><cylinderGeometry args={[1.1, 1.1, 0.14, 24]} /><meshStandardMaterial color={WOOD} /></mesh>
      <mesh position={[0.2, 0.38, 0.9]}><cylinderGeometry args={[0.15, 0.25, 0.75, 8]} /><meshStandardMaterial color={WOOD_D} /></mesh>
      <mesh position={[0.2, 0.98, 0.9]}><cylinderGeometry args={[0.24, 0.19, 0.34, 16]} /><meshStandardMaterial color={CREAM} roughness={0.4} /></mesh>
      <Steam at={[0.2, 1.2, 0.9]} />
    </group>
  )
}
function Steam({ at }: { at: [number, number, number] }) {
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { const t = clock.elapsedTime; g.current?.children.forEach((m, i) => { const q = (t * 0.35 + i / 4) % 1; m.position.set(Math.sin(t * 1.3 + i) * 0.1 * q, q * 1.3, 0); m.scale.setScalar(0.08 + q * 0.18); ((m as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = Math.sin(q * Math.PI) * 0.35 }) })
  return <group ref={g} position={at}>{Array.from({ length: 4 }, (_, i) => <mesh key={i}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color="#fff" transparent opacity={0} depthWrite={false} /></mesh>)}</group>
}

// ── Story: the storybook tent: scalloped striped canopy, a pennant, warm bulbs, a door like an open book, books ──
function StoryTent() {
  const bulbs = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { const t = clock.elapsedTime; bulbs.current?.children.forEach((b, i) => { const m = (b as THREE.Mesh).material as THREE.MeshStandardMaterial; m.emissiveIntensity = 0.9 + Math.sin(t * 2.4 + i * 1.7) * 0.35 }) })
  const N = 12, R = 5.4, H = 4.4
  return (
    <group position={TENT.toArray()} rotation={[0, -0.35, 0]}>
      <mesh position={[0, 0.3, 0]} receiveShadow><cylinderGeometry args={[R * 0.92, R * 0.95, 0.6, 40]} /><meshStandardMaterial color="#e9d6c0" roughness={0.9} /></mesh>
      {Array.from({ length: N }, (_, i) => <mesh key={'w' + i} position={[0, H / 2 + 0.6, 0]}><cylinderGeometry args={[R * 0.8, R * 0.86, H, 8, 1, true, (i / N) * Math.PI * 2, (Math.PI * 2) / N]} /><meshStandardMaterial color={i % 2 ? '#f6d9e6' : CREAM} roughness={0.85} side={THREE.DoubleSide} /></mesh>)}
      {Array.from({ length: N }, (_, i) => <mesh key={i} position={[0, H + 0.6 + 2.4, 0]} castShadow><coneGeometry args={[R * 1.05, 4.8, 8, 1, true, (i / N) * Math.PI * 2, (Math.PI * 2) / N]} /><meshStandardMaterial color={i % 2 ? LILAC : PINK} roughness={0.8} side={THREE.DoubleSide} /></mesh>)}
      {Array.from({ length: N * 2 }, (_, i) => { const a = (i / (N * 2)) * Math.PI * 2; return <mesh key={'s' + i} position={[Math.sin(a) * R * 1.04, H + 0.55, Math.cos(a) * R * 1.04]} rotation={[0, a, Math.PI]}><circleGeometry args={[0.72, 16, 0, Math.PI]} /><meshStandardMaterial color={i % 2 ? PINK : LILAC} roughness={0.8} side={THREE.DoubleSide} /></mesh> })}
      <group ref={bulbs}>{Array.from({ length: N * 2 }, (_, i) => { const a = ((i + 0.5) / (N * 2)) * Math.PI * 2; return <mesh key={i} position={[Math.sin(a) * R * 1.07, H + 0.32, Math.cos(a) * R * 1.07]}><sphereGeometry args={[0.16, 10, 8]} /><meshStandardMaterial color="#fff1c4" emissive="#ffc861" emissiveIntensity={1} /></mesh> })}</group>
      <mesh position={[0, H + 0.6 + 5.4, 0]}><cylinderGeometry args={[0.05, 0.05, 1.8, 6]} /><meshStandardMaterial color={GOLD} metalness={0.5} roughness={0.35} /></mesh>
      <mesh position={[0.55, H + 0.6 + 5.95, 0]}><planeGeometry args={[1.1, 0.6]} /><meshStandardMaterial color={PINK} side={THREE.DoubleSide} /></mesh>
      <group position={[0, 0.6, R * 0.86]}>
        {[-1, 1].map((sd) => (
          <group key={sd} position={[sd * 0.05, 0, 0]} rotation={[0, sd * 0.42, 0]}>
            <mesh position={[sd * 1.25, 1.7, 0]} castShadow><boxGeometry args={[2.5, 3.4, 0.14]} /><meshStandardMaterial color={PLUM} roughness={0.7} /></mesh>
            <mesh position={[sd * 1.2, 1.7, 0.1]}><boxGeometry args={[2.3, 3.2, 0.06]} /><meshStandardMaterial color={CREAM} roughness={0.9} /></mesh>
            {[0, 1, 2, 3].map((k) => <mesh key={k} position={[sd * 1.2, 2.5 - k * 0.42, 0.14]}><planeGeometry args={[1.6, 0.05]} /><meshBasicMaterial color="#d9c3a8" /></mesh>)}
          </group>
        ))}
        <mesh position={[0, 1.6, -0.4]}><planeGeometry args={[1.6, 3]} /><meshBasicMaterial color="#ffcf86" /></mesh>
        <pointLight position={[0, 1.8, 0.6]} intensity={6} distance={7} color="#ffcf86" />
      </group>
      {[[-3.6, 5.2], [3.4, 5.4]].map(([x, z], i) => <group key={i} position={[x, 0, z]}>
        {[0, 1, 2, 3].map((k) => <mesh key={k} position={[((k * 37) % 5 - 2) * 0.05, 0.25 + k * 0.42, 0]} rotation={[0, k * 0.4 + i, 0]}><boxGeometry args={[1.4, 0.4, 1]} /><meshStandardMaterial color={['#c2324f', '#7a4a8c', '#3a7a6a', '#d98a3a'][(k + i) % 4]} roughness={0.8} /></mesh>)}
      </group>)}
    </group>
  )
}

// a little life: a neighbour strolling the path to the café, steam from the spout
function Life() {
  const walker = useRef<THREE.Group>(null), steam = useRef<THREE.Group>(null)
  const w = useMemo(() => folk('mallow', 3), [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, k = reduced ? 0.5 : (t * 0.04) % 1
    if (walker.current) { const z = 60 - k * 34, x = Math.sin((1 - (z - 26) / 50) * 3.2) * 4.5; walker.current.position.set(x + 1.2, 0, z); walker.current.rotation.y = Math.PI }
    steam.current?.children.forEach((m, i) => { const q = (t * 0.25 + i / 5) % 1; m.position.set(Math.sin(t + i) * 0.6 * q, q * 5, 0); m.scale.setScalar(0.6 + q * 1.6); ((m as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = Math.sin(q * Math.PI) * 0.35 })
  })
  return (
    <group>
      <group ref={walker} scale={2.3}><Townsperson spec={w} pose="walk" phase={2} /></group>
      <group ref={steam} position={[20.5, 15.5, 2]}>{Array.from({ length: 5 }, (_, i) => <mesh key={i}><sphereGeometry args={[0.6, 10, 8]} /><meshBasicMaterial color="#ffffff" transparent opacity={0} depthWrite={false} /></mesh>)}</group>
    </group>
  )
}

// wooden signs hanging over each place (overview); click or tap one to go there
function Signs() {
  const sel = useOpening((o) => o.sel), set = useOpening((o) => o.set)
  if (sel !== 'overview') return null
  const S = (at: [number, number, number], k: DioramaSel, title: string, sub?: string) => (
    <Html position={at} center zIndexRange={[35, 0]}>
      <button className={'dio-sign ' + k} onClick={() => set(k)} aria-label={`${title}${sub ? ', ' + sub : ''}`}><b>{title}</b>{sub && <small>{sub}</small>}</button>
    </Html>
  )
  return <>{S([NOOK.x, 8.4, NOOK.z], 'zen', 'Zen')}{S([-9.5, 6.4, 24], 'classic', 'Classic')}{S([TENT.x, 13.5, TENT.z + 2], 'story', 'Story', 'coming soon')}</>
}
