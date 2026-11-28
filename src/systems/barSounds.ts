import { useShop } from './shop'
import { loop, once, type Sample } from './sound'

// What the coffee bar sounds like (29 Nov): each held action has its recording, started when the action starts and
// faded out when it stops. Called every frame from the Bar; it only touches audio when something changes.
//   grinding         → the hand grinder
//   pulling a shot   → the espresso pump
//   steaming         → steam hiss
//   any pour         → pouring (the shot into the glass, hot water, chocolate, milk into the glass or the jug)
//   the cream can    → one short spray
const GO = 0.35, ACT: Record<string, number> = { shot: 1.1, milk: 1.1, water: 0.9, choc: 0.8 }
type Handle = ReturnType<typeof loop>
const on: Partial<Record<Sample, Handle>> = {}
const want = (k: Sample, yes: boolean, vol = 1) => {
  if (yes && !on[k]) on[k] = loop(k, vol)
  else if (!yes && on[k]) { on[k]!.stop(); delete on[k] }
}
let lastWhip = 0

export function barSoundsTick() {
  const s = useShop.getState(), t = performance.now() / 1000
  want('grind', s.grinding); want('shot', s.pulling)
  want('steam', s.steaming)
  // a pour is "pouring" between its tool arriving (GO) and its action ending (dur, or the kind's default)
  const pouring = s.filling || s.pouringMilk || s.pours.some((p) => p.kind in ACT && t - p.t0 > GO && t - p.t0 < GO + (p.dur ?? ACT[p.kind]))
  want('pour', pouring)
  const whip = [...s.pours].reverse().find((p) => p.kind === 'whip')
  if (whip && whip.t0 !== lastWhip) { lastWhip = whip.t0; setTimeout(() => once('spray'), GO * 1000) }
}
/** leaving the bar: silence anything still running */
export function barSoundsStop() { (Object.keys(on) as Sample[]).forEach((k) => want(k, false)) }

// the café's own murmur (29 Nov): a real café recording, only while you're inside, and only as busy as the room is.
// Replaces the synthesised murmurs, which sounded like glitching and were switched off.
let room: Handle | null = null, roomVol = 0
export function cafeAmbienceTick(inside: boolean, guests: number) {
  const target = inside ? Math.min(1, guests / 6) : 0
  roomVol += (target - roomVol) * 0.05
  if (roomVol > 0.04 && !room) room = loop('cafe', 1)
  if (room) { room.gain(roomVol); if (roomVol < 0.02) { room.stop(); room = null } }
}
