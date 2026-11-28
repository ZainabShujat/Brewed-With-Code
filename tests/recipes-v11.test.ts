import { test } from 'node:test'
import assert from 'node:assert/strict'
import { RECIPES, EMPTY, score } from '../src/data/recipes'
import { byId } from '../src/data/menu'
import { useShop } from '../src/systems/shop'
import { usePantry } from '../src/systems/pantry'
import { INGREDIENTS, USE } from '../src/data/ingredients'
import { drinkSvg } from '../src/ui/drinkSvg'

const resetPantry = () =>
  usePantry.setState({ stock: Object.fromEntries(Object.values(INGREDIENTS).map((i) => [i.id, i.start])) as never, note: null })

test('existing 6 espresso recipes remain unchanged in RECIPES and MENU', () => {
  for (const id of ['espresso', 'americano', 'latte', 'cappuccino', 'flatwhite', 'mocha']) {
    const r = RECIPES.find((x) => x.id === id)
    assert.ok(r, id)
    assert.equal(byId(id)?.unlockDay, 1)
  }
})

test('4 new drink families exist with expected tiers and SVG rendering', () => {
  assert.equal(byId('hotchocolate')?.tier, 2)
  assert.equal(byId('matchalatte')?.tier, 3)
  assert.equal(byId('chailatte')?.tier, 3)
  assert.equal(byId('strawberrymilk')?.tier, 3)

  for (const id of ['hotchocolate', 'matchalatte', 'chailatte', 'strawberrymilk']) {
    const r = RECIPES.find((x) => x.id === id)!
    const svg = drinkSvg(r.base)
    assert.ok(svg.includes('<svg'), id)
  }
})

test('syrups, drizzles, and tea bases consume pantry stock and are scored accurately', () => {
  resetPantry()
  useShop.getState().trash()
  useShop.getState().takeCup('medium')

  const vBefore = usePantry.getState().stock.vanilla
  const mBefore = usePantry.getState().stock.matcha
  const dBefore = usePantry.getState().stock.caramelDrizzle

  useShop.getState().addBase('matcha')
  useShop.getState().addSyrup('vanilla')
  useShop.getState().addDrizzle('caramel')

  assert.equal(usePantry.getState().stock.matcha, mBefore - USE.matchaPerDrink)
  assert.equal(usePantry.getState().stock.vanilla, vBefore - USE.syrupPerDrink)
  assert.equal(usePantry.getState().stock.caramelDrizzle, dBefore - USE.drizzlePerDrink)

  const want = { ...EMPTY, size: 'medium' as const, base: 'matcha' as const, syrup: 'vanilla' as const, drizzle: 'caramel' as const }
  assert.equal(score(useShop.getState().drink, want).pct, 100)
  assert.ok(score(useShop.getState().drink, { ...want, syrup: 'hazelnut' }).pct < 100)
  useShop.getState().trash()
})
