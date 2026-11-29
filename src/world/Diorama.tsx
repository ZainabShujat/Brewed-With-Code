import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { useOpening, dioTouch, type DioramaSel, type Place } from '../ui/opening/store'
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
  overview: { p: [1, 12.5, 86], l: [1, 11.5, 8], f: 44 },  // a touch above the door lamps, so the signboard reads in full   // eye level in the garden: café centre (the sky above it for the title), nook left, tent right
  classic: { p: [0, 6, 50], l: [0, 9.5, 12], f: 40 },     // up the path to the café's door
  zen: { p: [-11, 4.6, 60], l: [-21, 3.2, 40], f: 40 },   // into the garden nook: bench, cup, blossom
  story: { p: [21, 5, 42], l: [29, 5.5, 14], f: 40 },     // the tent's book-door
}
const LEAN: Record<Place, number> = { zen: -3.2, classic: 0, story: 3.2 } // how far the overview leans toward a focused place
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
    scene.fog = new THREE.Fog('#f4cfd8', 110, 260) // depth without washing the garden out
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
  const h = useRef(HOUR.overview), sun = useRef<THREE.DirectionalLight>(null), fill = useRef<THREE.HemisphereLight>(null)
  useFrame((_, dt) => {
    const want = HOUR[useOpening.getState().sel]
    h.current += (want - h.current) * (reduced ? 1 : 1 - Math.exp(-dt * 2.4)) // a smooth change of mood, one world
    previewHour(h.current)
    // a warm low sun from the left and a soft sky fill: it separates the pink teapot from the green garden
    const k = Math.min(1, Math.max(0, (18.8 - h.current) / 4))
    if (sun.current) { sun.current.intensity = 0.55 + 0.35 * k; sun.current.color.setRGB(1, 0.86 + 0.08 * k, 0.72 + 0.14 * k) }
    if (fill.current) fill.current.intensity = 0.28 + 0.12 * k
  })
  useEffect(() => () => previewHour(null), [])
  return <><directionalLight ref={sun} position={[-60, 40, 70]} intensity={0.8} color="#ffdcb8" /><hemisphereLight ref={fill} args={['#ffe8f0', '#7a9a62', 0.35]} /></>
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
  const leanNow = useRef(0)
  const cur = useMemo(() => ({ p: new THREE.Vector3(...DIORAMA_SHOTS.overview.p), l: new THREE.Vector3(...DIORAMA_SHOTS.overview.l), f: DIORAMA_SHOTS.overview.f }), [])
  useFrame(({ camera, clock }) => {
    const sel = useOpening.getState().sel, t = clock.elapsedTime
    if (sel !== last.current) { from.current = { p: cur.p.toArray() as Shot['p'], l: cur.l.toArray() as Shot['l'], f: cur.f }; to.current = DIORAMA_SHOTS[sel]; t0.current = t; last.current = sel }
    const u = reduced ? 1 : ease(Math.min(1, (t - t0.current) / 0.9)), a = from.current, b = to.current
    cur.p.set(a.p[0] + (b.p[0] - a.p[0]) * u, a.p[1] + (b.p[1] - a.p[1]) * u, a.p[2] + (b.p[2] - a.p[2]) * u)
    cur.l.set(a.l[0] + (b.l[0] - a.l[0]) * u, a.l[1] + (b.l[1] - a.l[1]) * u, a.l[2] + (b.l[2] - a.l[2]) * u)
    cur.f = a.f + (b.f - a.f) * u
    const f = useOpening.getState().focus, lean = sel === 'overview' && f ? LEAN[f] : 0
    leanNow.current += (lean - leanNow.current) * (reduced ? 1 : 0.05)
    cur.l.x += leanNow.current
    const sway = reduced ? 0 : Math.sin(t * 0.25) * 0.6
    const cam = camera as THREE.PerspectiveCamera, back = Math.max(1, Math.min(1.3, Math.pow(1.75 / cam.aspect, 0.5))) // gentle: the signs must stay readable
    cam.position.set(cur.l.x + (cur.p.x - cur.l.x) * back + sway, cur.l.y + (cur.p.y - cur.l.y) * back + (reduced ? 0 : Math.sin(t * 0.33) * 0.15), cur.l.z + (cur.p.z - cur.l.z) * back); cam.lookAt(cur.l)
    if (Math.abs(cam.fov - cur.f) > 0.01) { cam.fov = cur.f; cam.updateProjectionMatrix() }
  }) // no priority (a positive one would stop the game's render); mounted after the world, so this runs last
  return null
}

const PINK = '#f4a9c4', LILAC = '#c9b2ea', CREAM = '#fff3e4', GOLD = '#f2c34e', PLUM = '#5e2a75', WOOD = '#8a5a3c', WOOD_D = '#5d3a26'

// ── the garden: stone path, rope fences, lanterns, flowers, blossom trees ──
function Garden() {
  // three routes from the garden gate: up the middle to the café (Classic), left under the arch to the nook (Zen),
  // right to the tent (Story). Each route has its own material, so the one you point at can warm.
  const stones = useMemo(() => { const r = rng(7), out: [number, number, number, number, Place][] = []
    for (let i = 0; i < 38; i++) { const k = i / 37, z = 76 - k * 52, x = Math.sin(k * 3.2) * 3.5 + (r() - 0.5) * 2; out.push([x, z, 0.9 + r() * 0.7, r() * 3, 'classic']) }
    for (let i = 0; i < 14; i++) { const k = i / 13; out.push([-3 - k * 17 + (r() - 0.5), 56 - k * 15 + (r() - 0.5), 0.8 + r() * 0.5, r() * 3, 'zen']) }
    for (let i = 0; i < 18; i++) { const k = i / 17; out.push([4 + k * 21 + (r() - 0.5), 50 - k * 28 + (r() - 0.5), 0.8 + r() * 0.5, r() * 3, 'story']) }
    return out }, [])
  const stoneMat = useMemo(() => ({ classic: stoneMaterial(), zen: stoneMaterial(), story: stoneMaterial() }), [])
  useFrame((_, dt) => { const f = useOpening.getState().focus
    for (const k of ['classic', 'zen', 'story'] as Place[]) { const m = stoneMat[k], on = f === k ? 1 : 0; m.emissiveIntensity += (on * 0.32 - m.emissiveIntensity) * Math.min(1, dt * 6) } })
  const flowers = useMemo(() => { const r = rng(42), cols = ['#ff9cc4', '#ffffff', '#c9a8ee', '#ffd36b', '#ff7fb0'], out: { p: [number, number, number]; c: string; s: number }[] = []
    const patch = (cx: number, cz: number, n: number, rad: number) => { for (let i = 0; i < n; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * rad; out.push({ p: [cx + Math.cos(a) * d, 0.35 + r() * 0.5, cz + Math.sin(a) * d], c: cols[Math.floor(r() * cols.length)], s: 0.22 + r() * 0.2 }) } }
    patch(-14, 62, 70, 7); patch(18, 62, 70, 7); patch(-30, 48, 40, 5); patch(14, 40, 40, 5); patch(-34, 30, 50, 6); patch(38, 28, 40, 5); patch(-6, 28, 25, 3); patch(8, 28, 25, 3)
    return out }, [])
  const fMat = useMemo(() => new Map<string, THREE.MeshStandardMaterial>(), [])
  const fm = (c: string) => { let m = fMat.get(c); if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, emissive: c, emissiveIntensity: 0.08 }); fMat.set(c, m) } return m }
  const leaf = useMemo(() => new THREE.MeshStandardMaterial({ color: '#6fa35a', roughness: 0.9 }), [])
  return (
    <group>
      {/* one instanced mesh per kind (stones per route, bushes, flowers per colour): a handful of draw calls, shared geometry */}
      {(['classic', 'zen', 'story'] as Place[]).map((k) => <Many key={k} geo={GEO.stone} mat={stoneMat[k]} items={stones.filter((st) => st[4] === k).map(([x, z, sc, r]) => ({ p: [x, 0.06, z], r, s: [sc * 1.3, 0.12, sc] }))} />)}
      <Many geo={GEO.bush} mat={leaf} items={flowers.filter((_, i) => i % 6 === 0).map((f) => ({ p: [f.p[0], 0.25, f.p[2]], r: 0, s: [1.3, 0.7, 1.3] }))} />
      {[...new Set(flowers.map((f) => f.c))].map((c) => <Many key={c} geo={GEO.bloom} mat={fm(c)} items={flowers.filter((f) => f.c === c).map((f) => ({ p: f.p, r: 0, s: [f.s, f.s, f.s] }))} />)}
      <RopeFence pts={[[-5.5, 76], [-6.8, 69], [-7.6, 63]]} />
      <RopeFence pts={[[7.5, 76], [8.6, 69], [9.2, 63]]} />
      <Lantern at={[-6.6, 0, 61]} h={2.2} /><Lantern at={[8.8, 0, 61]} h={2.2} /><Lantern at={[-14, 0, 40]} h={2} /><Lantern at={[19, 0, 30]} h={2} />
      {/* blossom trees frame the scene (the game's own tree models, tinted pink) */}
      <NiceTree x={-40} z={44} h={15} kind={2} tint="#ffb3cf" /><NiceTree x={-46} z={14} h={17} kind={3} tint="#f7a6c6" />
      <NiceTree x={44} z={40} h={13} kind={1} tint="#ffc2d6" /><NiceTree x={47} z={6} h={16} kind={4} tint="#9dc483" />
      <NiceTree x={-34} z={66} h={11} kind={0} tint="#ffbcd4" />
    </group>
  )
}
// shared geometry for the garden's many small pieces, and one instanced mesh per kind
const GEO = { stone: new THREE.CylinderGeometry(1, 1.05, 1, 9), bush: new THREE.SphereGeometry(0.7, 10, 8), bloom: new THREE.IcosahedronGeometry(1, 0) }
type Item = { p: [number, number, number]; r: number; s: [number, number, number] }
function Many({ geo, mat, items }: { geo: THREE.BufferGeometry; mat: THREE.Material; items: Item[] }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useEffect(() => { const m = ref.current; if (!m) return; const o = new THREE.Object3D()
    items.forEach((it, i) => { o.position.set(...it.p); o.rotation.set(0, it.r, 0); o.scale.set(...it.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix) })
    m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere() }, [items])
  return <instancedMesh ref={ref} args={[geo, mat, items.length]} receiveShadow />
}
const stoneMaterial = () => new THREE.MeshStandardMaterial({ color: '#dccbbb', roughness: 0.95, emissive: '#ffb86b', emissiveIntensity: 0 })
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

// ── the signs: painted wooden boards in the garden, each where its route begins. Classic: a coffee cup, by the main path to
//    the café (not on the café: its own signboard stays clear). Zen: a leaf, on an arch of vines over the path to the nook.
//    Story: a book, on a post by the tent's path, with a ribbon saying Coming soon. Point to read; click / Enter to choose. ──
const SIGN: Record<Place, { at: [number, number, number]; rot: number; title: string; sub: string }> = {
  classic: { at: [5.8, 0, 52], rot: -0.1, title: 'Classic', sub: 'run the busy café' },
  zen: { at: [-11, 0, 48], rot: 0.5, title: 'Zen', sub: 'your café, your pace' },
  story: { at: [15, 0, 40], rot: -0.45, title: 'Story', sub: 'coming soon' },
}
function boardTexture(place: Place) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d')!, d = SIGN[place]
  // planks of warm wood with a darker rim
  x.fillStyle = '#e9cfa3'; x.beginPath(); x.roundRect(8, 8, 496, 240, 40); x.fill()
  x.strokeStyle = '#d8b884'; x.lineWidth = 3; for (const y of [88, 168]) { x.beginPath(); x.moveTo(30, y); x.lineTo(482, y); x.stroke() }
  x.lineWidth = 14; x.strokeStyle = '#5d3a26'; x.beginPath(); x.roundRect(8, 8, 496, 240, 40); x.stroke()
  // the motif, painted on the left
  x.save(); x.translate(104, 128); x.lineWidth = 9; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#5d3a26'
  if (place === 'classic') { x.fillStyle = '#fff6ee'; x.beginPath(); x.moveTo(-42, -26); x.lineTo(30, -26); x.lineTo(24, 30); x.quadraticCurveTo(-6, 44, -36, 30); x.closePath(); x.fill(); x.stroke()
    x.beginPath(); x.arc(38, 0, 16, -1.4, 1.4); x.stroke(); x.strokeStyle = '#a9805a'; x.lineWidth = 6; for (const dx of [-16, 4]) { x.beginPath(); x.moveTo(dx, -40); x.quadraticCurveTo(dx + 10, -52, dx, -64); x.stroke() } }
  if (place === 'zen') { x.fillStyle = '#86b86c'; x.beginPath(); x.moveTo(-40, 34); x.quadraticCurveTo(-46, -40, 40, -44); x.quadraticCurveTo(36, 30, -40, 34); x.fill(); x.stroke()
    x.beginPath(); x.moveTo(-40, 34); x.quadraticCurveTo(-4, -2, 30, -34); x.stroke() }
  if (place === 'story') { x.fillStyle = '#fff6ee'; for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(0, -30); x.quadraticCurveTo(sd * 24, -42, sd * 48, -34); x.lineTo(sd * 48, 30); x.quadraticCurveTo(sd * 24, 22, 0, 34); x.closePath(); x.fill(); x.stroke() }
    x.strokeStyle = '#c9a8d8'; x.lineWidth = 5; for (const sd of [-1, 1]) for (const y of [-12, 4, 18]) { x.beginPath(); x.moveTo(sd * 10, y); x.lineTo(sd * 38, y - 4); x.stroke() } }
  x.restore()
  // the name, hand-lettered feel, and the line under it
  x.fillStyle = '#4a2a18'; x.textAlign = 'left'; x.textBaseline = 'middle'
  x.font = '700 82px Georgia, serif'; x.fillText(d.title, 190, 112)
  x.fillStyle = '#7a4a2c'; x.font = '700 30px "Trebuchet MS", sans-serif'; x.fillText(d.sub, 194, 182)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
}
function Signpost({ place }: { place: Place }) {
  const d = SIGN[place], tex = useMemo(() => boardTexture(place), [place]), board = useRef<THREE.Group>(null), mat = useRef<THREE.MeshStandardMaterial>(null)
  const set = useOpening((o) => o.set), setFocus = useOpening((o) => o.setFocus), wood = '#7a4e30'
  useFrame(({ clock }, dt) => { const f = useOpening.getState().focus === place, g = board.current
    if (g) { const want = f ? 1.08 : 1; g.scale.setScalar(g.scale.x + (want - g.scale.x) * Math.min(1, dt * 8)); g.rotation.z = f && !reduced ? Math.sin(clock.elapsedTime * 2.2) * 0.025 : 0 }
    if (mat.current) mat.current.emissiveIntensity += ((f ? 0.28 : 0) - mat.current.emissiveIntensity) * Math.min(1, dt * 8) })
  const over = (e: { stopPropagation: () => void }) => { e.stopPropagation(); setFocus(place); document.body.style.cursor = 'pointer' }
  const out = () => { if (useOpening.getState().focus === place) setFocus(null); document.body.style.cursor = '' }
  const H = place === 'zen' ? 5.6 : 3.8
  return (
    <group position={d.at} rotation={[0, d.rot, 0]}>
      {place === 'zen' ? (
        // a garden arch: two posts, a beam, vines and blossom along it; the sign hangs from the beam
        <group>{[-2.6, 2.6].map((x) => <mesh key={x} position={[x, 3, 0]}><boxGeometry args={[0.32, 6, 0.32]} /><meshStandardMaterial color={wood} roughness={0.85} /></mesh>)}
          <mesh position={[0, 6.05, 0]}><boxGeometry args={[6.2, 0.36, 0.42]} /><meshStandardMaterial color={WOOD_D} /></mesh>
          {Array.from({ length: 16 }, (_, i) => { const t = i / 15, x = -2.9 + t * 5.8; return <mesh key={i} position={[x, 6.3 + Math.sin(i * 1.7) * 0.12, Math.cos(i * 2.3) * 0.2]} scale={0.3 + (i % 3) * 0.08}><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color={i % 4 === 0 ? '#ffa8c8' : i % 5 === 0 ? '#ffffff' : '#7fb36a'} roughness={0.8} /></mesh> })}
          {[-2.6, 2.6].map((x) => Array.from({ length: 6 }, (_, i) => <mesh key={`${x}${i}`} position={[x + Math.sin(i * 2) * 0.18, 1 + i * 0.85, 0.15]} scale={0.24}><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color={i % 3 === 0 ? '#ffa8c8' : '#78ad62'} /></mesh>))}
          {[-0.9, 0.9].map((x) => <mesh key={x} position={[x, 5.45, 0]}><cylinderGeometry args={[0.03, 0.03, 0.9, 5]} /><meshStandardMaterial color="#c9a477" /></mesh>)}
        </group>
      ) : (
        <group><mesh position={[0, H / 2, -0.05]}><boxGeometry args={[0.3, H, 0.3]} /><meshStandardMaterial color={wood} roughness={0.85} /></mesh>
          <mesh position={[0, H + 0.12, -0.05]}><coneGeometry args={[0.28, 0.3, 4]} /><meshStandardMaterial color={WOOD_D} /></mesh></group>
      )}
      <group ref={board} position={[0, place === 'zen' ? 4.6 : H - 0.2, 0.14]}>
        <mesh onPointerOver={over} onPointerOut={out} onClick={(e) => { e.stopPropagation(); if (dioTouch.dragging || performance.now() - dioTouch.lastUp < 140) return; set(place) }}>
          <boxGeometry args={[4.4, 2.2, 0.18]} />
          <meshStandardMaterial attach="material-0" color={WOOD_D} /><meshStandardMaterial attach="material-1" color={WOOD_D} />
          <meshStandardMaterial attach="material-2" color={WOOD_D} /><meshStandardMaterial attach="material-3" color={WOOD_D} />
          <meshStandardMaterial ref={mat} attach="material-4" map={tex} roughness={0.85} emissive="#ffcf8a" emissiveIntensity={0} />
          <meshStandardMaterial attach="material-5" color={WOOD_D} />
        </mesh>
        {place === 'story' && (
          // the Coming soon ribbon across the board's corner
          <group position={[0.95, -0.72, 0.1]} rotation={[0, 0, 0.18]}>
            <mesh><planeGeometry args={[1.9, 0.42]} /><meshStandardMaterial color="#c9a8ee" /></mesh>
            <Html center transform position={[0, 0, 0.01]} scale={0.22} zIndexRange={[0, 0]} style={{ pointerEvents: 'none' }}><div className="dio-ribbon">COMING SOON</div></Html>
          </group>
        )}
      </group>
    </group>
  )
}
function Signs() {
  const sel = useOpening((o) => o.sel)
  if (sel !== 'overview') return null
  return <><Signpost place="zen" /><Signpost place="classic" /><Signpost place="story" /></>
}
