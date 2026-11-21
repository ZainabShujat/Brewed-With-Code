import { useMemo } from 'react'
import * as THREE from 'three'
import { mat } from './mats'
import { RBox } from './Soft'
import { Model } from './Models'
import { C } from '../data/palette'

// ── The prep kitchen, dressed like a cosy-game kitchen (21 Nov: "go research how game kitchens actually look") ──
// What the references all share (80.lv kitchen breakdowns, cosy-game art): the WALL is the star (a tiled backsplash,
// open shelves crowded with jars and mugs, a rail of hanging utensils, a window with light coming in, herbs), the counter
// changes material (a wood top over painted cupboards), and the light is layered and warm (a pendant, a glow under the
// shelf, a sunbeam). Gameplay is untouched: every ingredient station stays exactly where it was (KitchenRoom.tsx);
// this file only adds the room around them. Memory: one 256 px canvas texture for the tiles, one for the wood, the
// Tiny Treats atlas already loaded for the props, and no extra shadow-casting lights.
const TOP = 1.0, WALL_Z = -9.86, X0 = 4.6, X1 = 8.75 // the wall's face is at ~-9.9

function canvasTex(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, repeat: [number, number]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 4
  return t
}
// mint square tiles, cream grout, a soft highlight on each tile's top-left edge
function useTiles() {
  return useMemo(() => canvasTex(256, 256, (x) => {
    x.fillStyle = '#f6efe2'; x.fillRect(0, 0, 256, 256)
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const px = c * 64 + 3, py = r * 64 + 3, shade = ((r * 7 + c * 3) % 5) * 3
      x.fillStyle = `rgb(${150 - shade},${214 - shade},${192 - shade})`; x.fillRect(px, py, 58, 58)
      x.fillStyle = 'rgba(255,255,255,.28)'; x.fillRect(px, py, 58, 5); x.fillRect(px, py, 5, 58)
      x.fillStyle = 'rgba(40,90,75,.12)'; x.fillRect(px, py + 53, 58, 5)
    }
  }, [(X1 - X0) / 0.64, 0.78 / 0.64]), []) // 4x4 tiles per repeat: 16 cm tiles
}
// warm wood planks for the counter top
function useWood() {
  return useMemo(() => canvasTex(256, 64, (x) => {
    for (let i = 0; i < 4; i++) { x.fillStyle = ['#c9905e', '#bf8555', '#cf9a68', '#c48a59'][i]; x.fillRect(i * 64, 0, 64, 64) }
    x.strokeStyle = 'rgba(90,50,25,.18)'; x.lineWidth = 1
    for (let i = 0; i < 18; i++) { x.beginPath(); const y = (i * 37) % 64; x.moveTo(0, y); x.bezierCurveTo(80, y + 4, 170, y - 4, 256, y + 2); x.stroke() }
    x.fillStyle = 'rgba(60,30,15,.35)'; for (let i = 1; i < 4; i++) x.fillRect(i * 64 - 1, 0, 2, 64)
  }, [3, 1]), [])
}

// a little hanging utensil: a hook on the rail, then the tool
function Hang({ x, children }: { x: number; children: React.ReactNode }) {
  return (
    <group position={[x, 1.6, WALL_Z + 0.09]}>
      <mesh position={[0, -0.04, 0]} material={mat('#8d8698')}><torusGeometry args={[0.025, 0.007, 6, 12, Math.PI]} /></mesh>
      <group position={[0, -0.07, 0]}>{children}</group>
    </group>
  )
}

export function KitchenDressing() {
  const tiles = useTiles(), wood = useWood()
  const tileMat = useMemo(() => new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.45 }), [tiles])
  const woodMat = useMemo(() => new THREE.MeshStandardMaterial({ map: wood, roughness: 0.6 }), [wood])
  const steel = mat('#cfc8d8', { rough: 0.35 }), handle = mat('#e98fa6'), woodH = mat('#9a6b3c')
  return (
    <group name="kitchen-dressing">
      {/* the backsplash: mint tiles from the counter up to the shelf rail */}
      <mesh position={[(X0 + X1) / 2, TOP + 0.42, WALL_Z + 0.07]} material={tileMat}><planeGeometry args={[X1 - X0, 0.78]} /></mesh>
      {/* the counter top: warm wood planks (laid just over the old pale top) with a rounded front edge */}
      <mesh position={[(X0 + X1) / 2 + 0.05, TOP + 0.045, -9.45]} rotation={[-Math.PI / 2, 0, 0]} material={woodMat}><planeGeometry args={[X1 - X0 + 0.05, 0.98]} /></mesh>
      <mesh position={[(X0 + X1) / 2 + 0.05, TOP + 0.02, -8.95]} rotation={[0, 0, Math.PI / 2]} material={mat('#b97f4f')}><cylinderGeometry args={[0.035, 0.035, X1 - X0 + 0.05, 10]} /></mesh>

      {/* a warm glow strip under the top shelf (emissive, no extra light) */}
      <mesh position={[6.6, 2.11, WALL_Z + 0.16]} material={mat('#fff1c9', { emissive: '#ffd98a' })}><boxGeometry args={[2.5, 0.02, 0.04]} /></mesh>

      {/* a second open shelf, lower, crowded like a real kitchen: jars, mugs, stacked plates */}
      <RBox size={[1.55, 0.05, 0.3]} pos={[6.78, 1.98 - 0.25, WALL_Z + 0.16]} color={C.wood} r={0.02} shadow={false} />
      {[6.1, 7.46].map((x) => <RBox key={x} size={[0.04, 0.12, 0.22]} pos={[x, 1.68, WALL_Z + 0.1]} color="#8a5a3a" r={0.01} shadow={false} />)}
      <Model name="tt:bakery/tin_B_beige" pos={[6.18, 1.76, WALL_Z + 0.16]} fit={0.17} />
      <Model name="tt:bakery/tin_A_grey" pos={[6.38, 1.76, WALL_Z + 0.16]} fit={0.13} />
      <Model name="tt:bakery/mug_A_pink" pos={[6.57, 1.76, WALL_Z + 0.18]} rot={[0, 0.6, 0]} fit={0.1} />
      <Model name="tt:bakery/mug_A_yellow" pos={[6.74, 1.76, WALL_Z + 0.16]} rot={[0, -0.3, 0]} fit={0.1} />
      <Model name="tt:bakery/mug_A_blue" pos={[6.91, 1.76, WALL_Z + 0.18]} rot={[0, 0.9, 0]} fit={0.1} />
      <Model name="tt:bakery/plate_stacked" pos={[7.12, 1.76, WALL_Z + 0.16]} fit={0.09} />
      <Model name="tt:bakery/tin_B_brown" pos={[7.36, 1.76, WALL_Z + 0.16]} fit={0.15} />

      {/* the utensil rail under it: a steel rod, hooks, tools hanging */}
      <mesh position={[6.78, 1.62, WALL_Z + 0.09]} rotation={[0, 0, Math.PI / 2]} material={steel}><cylinderGeometry args={[0.012, 0.012, 1.5, 8]} /></mesh>
      {[6.06, 7.5].map((x) => <mesh key={x} position={[x, 1.62, WALL_Z + 0.04]} rotation={[Math.PI / 2, 0, 0]} material={steel}><cylinderGeometry args={[0.018, 0.018, 0.1, 8]} /></mesh>)}
      <Hang x={6.2}>{/* ladle */}<mesh position={[0, -0.12, 0]} material={steel}><cylinderGeometry args={[0.008, 0.008, 0.24, 6]} /></mesh><mesh position={[0, -0.27, 0.02]} material={steel}><sphereGeometry args={[0.055, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /></mesh></Hang>
      <Hang x={6.45}>{/* spatula */}<mesh position={[0, -0.1, 0]} material={handle}><cylinderGeometry args={[0.012, 0.012, 0.2, 6]} /></mesh><RBox size={[0.09, 0.11, 0.012]} pos={[0, -0.26, 0]} color="#f4b6c8" r={0.02} shadow={false} /></Hang>
      <Hang x={6.7}><group rotation={[0, 0, Math.PI]}><Model name="tt:bakery/whisk" fit={0.26} pos={[0, 0, 0]} /></group></Hang>
      <Hang x={6.95}>{/* wooden spoon */}<mesh position={[0, -0.12, 0]} material={woodH}><cylinderGeometry args={[0.01, 0.01, 0.24, 6]} /></mesh><mesh position={[0, -0.27, 0]} scale={[1, 1.4, 0.4]} material={woodH}><sphereGeometry args={[0.04, 10, 8]} /></mesh></Hang>
      <Hang x={7.18}>{/* measuring cups */}{[0, 1, 2].map((i) => <mesh key={i} position={[(i - 1) * 0.045, -0.06 - i * 0.03, 0.01 * i]} material={mat(['#9fe1cb', '#fac775', '#f4c0d1'][i])}><cylinderGeometry args={[0.03 + i * 0.006, 0.024 + i * 0.006, 0.04, 12]} /></mesh>)}</Hang>
      <Hang x={7.4}>{/* sieve */}<mesh position={[0, -0.12, 0]} material={handle}><cylinderGeometry args={[0.01, 0.01, 0.16, 6]} /></mesh><mesh position={[0, -0.24, 0]} rotation={[Math.PI / 2, 0, 0]} material={steel}><torusGeometry args={[0.07, 0.01, 6, 18]} /></mesh></Hang>

      {/* the window at the right end: a sky pane, a frame and cross bars, herbs on the sill, a soft sunbeam */}
      <group position={[8.1, 1.95, WALL_Z + 0.02]}>
        <mesh material={mat('#cfe8f2', { emissive: '#bfe2f5' })}><planeGeometry args={[0.95, 0.75]} /></mesh>
        <mesh position={[0, -0.06, 0.005]} material={mat('#e9f6ea', { emissive: '#d9f2df' })}><planeGeometry args={[0.95, 0.2]} /></mesh>
        {[[0, 0.4, 1.05, 0.06], [0, -0.4, 1.05, 0.06], [-0.5, 0, 0.06, 0.86], [0.5, 0, 0.06, 0.86], [0, 0, 0.035, 0.75], [0, 0.03, 0.95, 0.035]].map(([x, y, w, h], i) =>
          <RBox key={i} size={[w, h, 0.05]} pos={[x, y, 0.03]} color="#fff6ee" r={0.01} shadow={false} />)}
        <RBox size={[1.15, 0.05, 0.16]} pos={[0, -0.43, 0.07]} color="#fff6ee" r={0.015} shadow={false} />
        {[-0.3, 0, 0.3].map((x, i) => <group key={x} position={[x, -0.4, 0.09]}>
          <mesh position={[0, 0.045, 0]} material={mat('#c9784f')}><cylinderGeometry args={[0.05, 0.04, 0.09, 12]} /></mesh>
          {[0, 1, 2, 3].map((k) => <mesh key={k} position={[Math.sin(k * 1.7 + i) * 0.03, 0.12 + (k % 2) * 0.03, Math.cos(k * 1.7 + i) * 0.02]} material={mat(['#6fae6a', '#7fbf6e', '#5e9f5c'][(k + i) % 3])}><sphereGeometry args={[0.045, 8, 6]} /></mesh>)}
        </group>)}
      </group>
      {/* the sunbeam: a pale, see-through wedge from the window down onto the counter */}
      <mesh position={[7.75, 1.45, -9.55]} rotation={[0.55, -0.35, 0.15]} material={mat('#fff3c4', { opacity: 0.05, emissive: '#fff3c4' })}><planeGeometry args={[0.6, 1.2]} /></mesh>

      {/* the pendant lamp over the bowl: cord, shade, a warm bulb (the room's existing warm point light sits here) */}
      <mesh position={[6.6, 3.05, -9.2]} material={mat('#5b4a66')}><cylinderGeometry args={[0.008, 0.008, 0.6, 6]} /></mesh>
      <mesh position={[6.6, 2.7, -9.2]} material={mat('#e98fa6')}><coneGeometry args={[0.2, 0.18, 20, 1, true]} /></mesh>
      <mesh position={[6.6, 2.62, -9.2]} material={mat('#fff1c9', { emissive: '#ffe2a8' })}><sphereGeometry args={[0.06, 12, 10]} /></mesh>

      {/* a tea towel over the cupboard door, and a rug at the counter */}
      <mesh position={[6.2, 0.7, -8.98]} material={mat('#f4c0d1')}><planeGeometry args={[0.26, 0.38]} /></mesh>
      {[0.62, 0.66, 0.8].map((y, i) => <mesh key={y} position={[6.2, y, -8.975]} material={mat(i < 2 ? '#e98fa6' : '#fff6ee')}><planeGeometry args={[0.26, i < 2 ? 0.015 : 0.03]} /></mesh>)}
      <Model name="tt:bakery/rug" pos={[6.5, 0.0, -8.15]} scale={[0.95, 0.3, 0.55]} />
    </group>
  )
}
