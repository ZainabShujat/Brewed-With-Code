import { COUNTER } from './layout'

// ONE place for every coffee-bar position (counter-local units ≈ metres), built from measurements of the real models,
// so the shot glass, streams, wand and tools can never drift out of line with the machine again.
//
// Measured 18 Nov in the running game: the espresso machine is the Willoughsby lever machine (Sketchfab, fit 0.85,
// rotated π). Its two brew heads ("flasks") sit side by side along z, ±0.275 from the model's centre, and the bottom
// of the spout is 0.28 above the counter top. The grinder is 0.46 wide.
export const TOP = COUNTER.top + 0.1
export const BZ = COUNTER.z - 0.32   // front row (the barista's side)
export const RZ = COUNTER.z + 0.22   // back row (the customer's side)
type V3 = [number, number, number]

export const MACHINE = { x: -0.95, z: COUNTER.z - 0.15 }
export const SPOUT_Y = TOP + 0.28                     // bottom of the brew head's spout
const HEAD_Z = MACHINE.z - 0.275                      // the front brew head (nearest the barista)

export const BAR = {
  machine: [MACHINE.x, TOP, MACHINE.z] as V3,
  grinder: [MACHINE.x - 0.85, TOP, MACHINE.z + 0.05] as V3, // beside the machine with a gap (it used to peek out from behind it and the two read as one shape)
  shot: [MACHINE.x, TOP + 0.06, HEAD_Z] as V3,        // the shot glass, right under the front brew head
  wand: [MACHINE.x + 0.36, TOP, MACHINE.z - 0.2] as V3, // the steam wand off the machine's side; the pitcher sits under it
  cup: [-0.1, TOP + 0.06, COUNTER.z - 0.3] as V3,     // your glass on its coaster
  pitcher: [0.42, TOP + 0.12, BZ] as V3,
  milks: [0.66, 0.88, 1.1], // (20 Nov) shifted left: with all three always out, the third covered the glass rack                           // milk bottles (x), front row
  choc: [-0.34, TOP + 0.14, RZ] as V3,
  kettle: [-0.66, TOP + 0.12, RZ] as V3, // 29 Nov: was at -0.16, straight behind your glass from the bar camera; now by the machine
  shakers: { cocoa: 0.2, cinnamon: 0.44, sprinkles: 0.68 } as Record<string, number>, // back row (x)
  whip: [0.93, TOP + 0.17, RZ] as V3,
  syrups: [1.1, 1.24],
  shelf: { x: 1.66, stacks: [1.44, 1.66, 1.88] },
  pass: [2.40, TOP + 0.06, BZ] as V3,                // inner L-corner: reachable from both prep and finish views
  bin: [-2.25, TOP + 0.08, BZ] as V3,                // counter-top café bin on the far left, clear of grinder (-1.80)
}
// the barista's camera frames this workstation (not the whole 5.6 m counter)
export const BAR_VIEW = { x: 0.1, eyeY: 2.85, eyeZ: -9.6, lookY: 1.3, lookZ: -6.95 } // 28 Nov: shifted toward the espresso machine and back a touch, so the machine (shot + steam) is in the view, not off its edge // 19 Nov: back + up a touch, so the customer you're serving shows over the (lowered) pastry case
// the 90-degree finishing wing (barista stands in the back aisle and pivots +x, framing all 5 syrups through shakers)
export const BAR_FINISH_VIEW = { eyeX: 0.15, eyeY: 3.0, eyeZ: -8.35, lookX: 3.15, lookY: 1.25, lookZ: -8.35 }
// finishing wing coaster & stations (counter-local space)
export const FINISH_CUP: V3 = [2.88, TOP + 0.06, -4.3]
export const WING_SYRUPS = [
  { id: 'vanilla', label: 'vanilla', color: '#f3e2b8', z: -5.35 },
  { id: 'caramel', label: 'caramel', color: '#c98038', z: -5.09 },
  { id: 'hazelnut', label: 'hazelnut', color: '#a67449', z: -4.83 },
  { id: 'brownSugar', label: 'b. sugar', color: '#8c4c24', z: -4.57 },
  { id: 'strawberry', label: 'berry', color: '#f082a4', z: -4.31 },
] as const
export const WING_SHAKERS = [
  { id: 'cocoa', label: 'cocoa', color: '#5b2e1c', z: -3.95 },
  { id: 'cinnamon', label: 'cinnamon', color: '#b0602a', z: -3.70 },
  { id: 'sprinkles', label: 'sprinkles', color: '#ff7fb6', z: -3.45 },
  { id: 'cookieCrumbs', label: 'cookies', color: '#5a3424', z: -3.20 },
  { id: 'nutCrumble', label: 'nuts', color: '#c79557', z: -2.95 },
] as const
export const WING_MID = {
  caramelDrizzle: [3.28, TOP + 0.14, -4.75] as V3,
  chocDrizzle: [3.28, TOP + 0.14, -4.45] as V3,
  whipped: [3.28, TOP + 0.17, -4.05] as V3,
  marshmallow: [3.28, TOP + 0.13, -3.72] as V3,
}
export const PREP_BASES = {
  matcha: [0.22, TOP + 0.13, RZ] as V3,
  chai: [0.48, TOP + 0.13, RZ] as V3,
}
