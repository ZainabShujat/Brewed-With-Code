import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { currentAct } from '../ui/Interact'

// The pink ring: whatever "E" (or the prompt button) will do right now, this marks WHICH thing it's about: the guest
// to say goodnight to, the cup to clear, the table to wipe, the door sign. One at a time, so it's never a guess.
// Lives in the café floor's space (layout units), like the customers and the cups.
export function ActMarker() {
  const g = useRef<THREE.Group>(null), arrow = useRef<THREE.Mesh>(null)
  let next = 0, at: [number, number] | undefined
  useFrame(({ clock }) => {
    const o = g.current; if (!o) return
    const t = clock.elapsedTime
    if (t > next) { next = t + 0.15; at = currentAct()?.at }
    o.visible = !!at; if (!at) return
    o.position.set(at[0], 0.03, at[1])
    o.scale.setScalar(1 + Math.sin(t * 3) * 0.06)
    if (arrow.current) arrow.current.position.y = 2.55 + Math.sin(t * 3.2) * 0.12
  })
  return (
    <group ref={g} visible={false}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.62, 0.8, 40]} /><meshBasicMaterial color="#ff7fb6" transparent opacity={0.85} depthWrite={false} /></mesh>
      <mesh ref={arrow} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.16, 0.3, 4]} /><meshBasicMaterial color="#ff7fb6" /></mesh>
    </group>
  )
}
