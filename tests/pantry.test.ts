import { test } from 'node:test'
import assert from 'node:assert/strict'
import { usePantry } from '../src/systems/pantry'
import { useShop } from '../src/systems/shop'
import { useKitchen } from '../src/systems/kitchen'
import { useCake } from '../src/systems/cake'
import { useDay } from '../src/systems/day'
import { INGREDIENTS, packPrice, packAmount, levelFromStars } from '../src/data/ingredients'

const Pn = () => usePantry.getState(), S = () => useShop.getState()
const fresh = () => usePantry.setState({ stock: Object.fromEntries(Object.values(INGREDIENTS).map((i) => [i.id, i.start])) as never, note: null })
const hold = (fn: (dt: number) => void, secs: number) => { for (let t = 0; t < secs; t += 0.05) fn(0.05) }

test('buying a regular pack takes coins from the bank and fills the pantry', () => {
  fresh(); useDay.setState({ bank: 100, stars: 0 })
  const before = Pn().stock.beans
  assert.equal(Pn().buy('beans', 'regular'), '')
  assert.equal(Pn().stock.beans, before + packAmount('beans', 'regular'))
  assert.equal(useDay.getState().bank, 100 - packPrice('beans', 'regular'))
})
test('bulk is locked until level 3, cheaper per unit once unlocked; no coins, no sale', () => {
  fresh(); useDay.setState({ bank: 1000, stars: 0 })
  assert.match(Pn().buy('flour', 'bulk'), /level 3/)
  useDay.setState({ stars: 12 }); assert.equal(levelFromStars(12), 3)
  assert.equal(Pn().buy('flour', 'bulk'), '')
  assert.ok(packPrice('flour', 'bulk') / packAmount('flour', 'bulk') < packPrice('flour', 'regular') / packAmount('flour', 'regular'))
  useDay.setState({ bank: 0 }); assert.match(Pn().buy('flour', 'regular'), /Kozens/)
})
test('beans are used at the grinder (18 g a shot); the machine pulls only what was ground; no beans, no grounds', () => {
  fresh(); useShop.setState({ shotGlass: 0, grounds: 0 })
  const b = Pn().stock.beans; hold(S().grindTick, 1.5)
  assert.ok(Math.abs((b - Pn().stock.beans) - S().grounds) < 0.01, 'beans used = grounds made')
  assert.ok(Math.abs(S().grounds - 18) < 0.5, `12 g/s for 1.5 s ≈ one shot's dose (${S().grounds})`)
  hold(S().pullTick, 3); assert.ok(Math.abs(S().shotGlass - 30) < 1, `one dose pulls one 30 ml shot (${S().shotGlass})`)
  assert.ok(S().grounds < 0.01, 'the grounds are used up')
  usePantry.setState({ stock: { ...Pn().stock, beans: 0 } }); useShop.setState({ shotGlass: 0, grounds: 0 })
  hold(S().grindTick, 1); assert.equal(S().grounds, 0)
  assert.match(Pn().note?.text ?? '', /Daily Grind/)
})
test('pulling with nothing ground pulls nothing and says to grind first', () => {
  fresh(); useShop.setState({ shotGlass: 0, grounds: 0, hint: '' })
  hold(S().pullTick, 1); assert.equal(S().shotGlass, 0); assert.match(S().hint, /grinder/)
})
test('a cake layer pours kitchen batter and takes nothing more from the pantry', () => {
  fresh(); useCake.getState().reset(); useCake.getState().setTin('round'); useKitchen.setState({ batter: { vanilla: 1, chocolate: 0, strawberry: 0 } })
  const st = { ...Pn().stock }; useCake.getState().addLayer('vanilla')
  assert.equal(useCake.getState().cake.layers.length, 1); assert.equal(useKitchen.getState().batter.vanilla, 0)
  assert.equal(Pn().stock.eggs, st.eggs); assert.equal(Pn().stock.flour, st.flour)
  useCake.getState().addFilling('cream'); useCake.getState().addLayer('vanilla')
  assert.equal(useCake.getState().cake.layers.length, 1, 'no batter, no layer'); assert.match(useCake.getState().why!.text, /kitchen/)
})
