import { Suspense, useMemo } from 'react'
import { SceneGuard } from '../ui/Crash'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'

// Real models: CC0 from Poly Haven (public/assets/<name>/model.gltf) and CC-BY from Sketchfab
// (public/assets/sketchfab/<name>/scene.gltf, credited in src/data/credits.ts).
// Each use gets its own clone. `fit` = scale the model so it is exactly this tall, sitting on y = 0,
// centred in x/z (Sketchfab models arrive in all sorts of units and offsets).
type V3 = [number, number, number]
const BASE = (import.meta as unknown as { env: { BASE_URL: string } }).env.BASE_URL
// fk:<name> = Kenney Food Kit (CC0, public/assets/foodkit): tiny low-poly props sharing one 512 px palette texture
// tt:<pack>/<name> = Tiny Treats by Isa Lousberg (CC0, public/assets/tinytreats/{bakery,goods}): soft stylised props, one
// 1024 px gradient atlas per pack (21 Nov: the kitchen props upgrade, the Kenney ones read too plain up close)
const url = (n: string) => n.startsWith('sf:') ? `${BASE}assets/sketchfab/${n.slice(3)}/scene.gltf` : n.startsWith('fk:') ? `${BASE}assets/foodkit/${n.slice(3)}.glb` : n.startsWith('tt:') ? `${BASE}assets/tinytreats/${n.slice(3)}.gltf` : `${BASE}assets/${n}/model.gltf`
const BIG = new Set(['coffee_table_round_01', 'bar_chair_round_01', 'potted_plant_01', 'sf:espresso', 'sf:table'])
const _b = new THREE.Box3(), _s = new THREE.Vector3(), _c = new THREE.Vector3()
// RAM (21 Nov): every Tiny Treats glTF points at its own copy of the pack's 1024 px atlas, so 20 props = 20 uploads of the
// same picture (~5 MB of GPU memory each). Keep ONE texture per pack and point every tt: material at it.
const TT_TEX = new Map<string, THREE.Texture>()
function shareTT(name: string, root: THREE.Object3D) {
  const pack = name.slice(3).split('/')[0]
  root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (!m || !m.map) return
    const t = TT_TEX.get(pack); if (!t) { TT_TEX.set(pack, m.map); return }
    if (m.map !== t) { m.map.dispose(); m.map = t; m.needsUpdate = true } })
}

type P = { name: string; scale?: number | V3; pos?: V3; rot?: V3; fit?: number }
function Inner({ name, scale = 1, pos = [0, 0, 0], rot = [0, 0, 0], fit }: P) {
  const { scene } = useGLTF(url(name))
  const obj = useMemo(() => {
    if (name.startsWith('tt:')) shareTT(name, scene) // (on the cached scene: its clones share these materials)
    const c = scene.clone(true)
    if (name === 'sf:syrup') {
      const drop: THREE.Object3D[] = []
      c.traverse((o) => {
        const m = o as THREE.Mesh
        if (!m.isMesh) return
        m.geometry.computeBoundingBox()
        const bb = m.geometry.boundingBox
        if (bb && bb.max.y - bb.min.y < 0.05 && Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) > 1.2) drop.push(m)
      })
      drop.forEach((m) => m.removeFromParent())
    }
    c.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = BIG.has(name); m.receiveShadow = BIG.has(name) } })
    // the espresso machine is all metal in its texture, and with no environment map (the game skips it to save the
    // GPU) metal has nothing to reflect, so it rendered almost black: make it a glossy non-metal, a touch lifted
    if (name === 'sf:espresso') c.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial, k = src.clone(); k.metalnessMap = null; k.metalness = 0.15; k.roughness = 0.42
      // and NO transmission: the model ships as 'glass' (transmission 1), which made three.js render the whole bar a second time
      // every frame and compile shaders mid-pour: the freeze at the espresso machine / milk (19 Nov)
      ; (k as THREE.MeshPhysicalMaterial).transmission = 0; k.transparent = false; k.opacity = 1
      k.emissive = new THREE.Color('#3a2a33'); k.emissiveMap = src.map; k.emissiveIntensity = 0.55; m.material = k })
    if (!fit) return c
    // normalise: measure, then wrap so the model is `fit` tall with its base at 0 and centred
    c.updateMatrixWorld(true); _b.setFromObject(c); _b.getSize(_s); _b.getCenter(_c)
    const k = fit / Math.max(1e-6, _s.y)
    const wrap = new THREE.Group(); c.position.set(-_c.x, -_b.min.y, -_c.z); wrap.add(c); wrap.scale.setScalar(k)
    return wrap
  }, [scene, name, fit])
  return <group position={pos} rotation={rot} scale={scale}><primitive object={obj} /></group>
}

export function Model(p: P) {
  return <SceneGuard name={`model ${p.name}`} retry={3000} onRetry={() => useGLTF.clear(url(p.name))}><Suspense fallback={null}><Inner {...p} /></Suspense></SceneGuard>
}
