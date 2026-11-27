import type { Camera } from 'three'
import { useGame } from './store'
import { WORLD, RR } from '../world/layout'

// Speech bubbles and name tags are HTML drawn on top of everything, so they showed straight through walls:
// café chatter floating over the outside of the teapot, and street / park chatter floating over the café's
// interior. Rule: a bubble shows only when its speaker and the camera are on the same side of the café wall
// (both inside, or both outside). Menus show none.
// 28 Nov (playtest: "so many boxes on screen"): bubbles only show for people NEAR YOU. On foot that's measured from
// your character, at the bar from the bar. None at all in the Dollhouse or the town overview / title screen.
// Speaker positions are layout units; the camera is in world units.
export const NEAR = 7          // how close someone must be for you to "hear" them (layout units)
const AT_STATION = 10          // at the bar / cake bench: the whole queue is in earshot
const inCafe = (x: number, z: number) => Math.hypot(x, z) < RR + 0.4
export function bubbleShows(camera: Camera, x: number, z: number, maxDist = NEAR) {
  if ((window as unknown as { __menuIdle?: boolean }).__menuIdle) return false
  const g = useGame.getState(), mode = g.mode, cx = camera.position.x / WORLD, cz = camera.position.z / WORLD
  if (mode === 'dollhouse' || mode === 'exterior') return false
  const station = mode === 'pov' || mode === 'cake' || mode === 'kitchen'
  const camIn = station || inCafe(cx, cz)
  if (camIn !== inCafe(x, z)) return false
  const [px, pz] = station ? [cx, cz] : [g.player.x, g.player.z] // on foot: distance from YOU, not the camera
  return Math.hypot(px - x, pz - z) < (station ? Math.max(maxDist, AT_STATION) : maxDist)
}
/** hide / show a bubble without fighting drei (it resets its own wrapper's display every frame) */
export function setShown(el: HTMLElement | null | undefined, on: boolean) {
  if (!el) return; const v = on ? '' : 'hidden'; if (el.style.visibility !== v) el.style.visibility = v
}
