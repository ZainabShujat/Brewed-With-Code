import { test } from 'node:test'
import assert from 'node:assert/strict'
import { INGREDIENTS, USE } from '../src/data/ingredients'
import { RECIPES, score } from '../src/data/recipes'
import { byId, unlocked } from '../src/data/menu'
import { usePantry } from '../src/systems/pantry'
import { useShop } from '../src/systems/shop'
import { useDay } from '../src/systems/day'
import { useJournal, buildRecord } from '../src/systems/journal'
import { useTodayMenu, orderable } from '../src/systems/todaymenu'
import { menuOrder } from '../src/systems/orders'
import { currentProgress } from '../src/systems/progression'
import { resumeSession } from '../src/systems/session'
import { cafe } from '../src/world/Customers'

const resetPantry = () =>
  usePantry.setState({ stock: Object.fromEntries(Object.values(INGREDIENTS).map((i) => [i.id, i.start])) as never, note: null })

const makeAndServe = (recipeId: string, custom?: { syrup?: 'vanilla' | 'caramel'; drizzle?: 'caramel' | 'chocolate'; topping?: 'marshmallow' | 'cookieCrumbs' }) => {
  const r = RECIPES.find((x) => x.id === recipeId)!
  const want = { ...r.base, ...(custom ?? {}) }
  cafe.reset(); cafe.seed(0); cafe.fill(1)
  const front = cafe.line.peek()!
  useShop.getState().trash()
  useShop.setState({ orders: { [front.id]: { recipe: r, want, label: r.name } }, coins: 0, served: 0, last: null })

  const S = () => useShop.getState()
  S().takeCup(want.size)
  if (want.chocolate) S().choc()
  if (want.base && want.base !== 'none') S().addBase(want.base)
  if (want.shots > 0) {
    useShop.setState((st) => ({ ml: { ...st.ml, espresso: want.shots * 30 }, drink: { ...st.drink, shots: want.shots } }))
  }
  if (want.water) S().water()
  if (want.milk !== 'none') S().milk(want.milk)
  if (want.syrup && want.syrup !== 'none') S().addSyrup(want.syrup)
  if (want.drizzle && want.drizzle !== 'none') S().addDrizzle(want.drizzle)
  if (want.topping !== 'none') S().top(want.topping)

  const check = score(S().drink, want)
  assert.equal(check.pct, 100, `${recipeId} scored ${check.pct} (${check.misses.join(', ')})`)
  S().serve()
  assert.equal(S().last?.pct, 100)
  assert.ok((S().last?.coins ?? 0) >= r.price)
}

test('E2E drink flows: espresso, latte, matcha, chai, hot chocolate, strawberry milk + customisations', () => {
  resetPantry()
  useDay.setState({ day: 7, stars: 12, phase: 'open' })
  makeAndServe('espresso')
  makeAndServe('latte', { syrup: 'vanilla', topping: 'cookieCrumbs' })
  makeAndServe('matchalatte', { syrup: 'caramel' })
  makeAndServe('chailatte')
  makeAndServe('hotchocolate', { drizzle: 'caramel' })
  makeAndServe('strawberrymilk', { topping: 'marshmallow' })
  assert.ok(usePantry.getState().stock.matcha < INGREDIENTS.matcha.start)
  assert.ok(usePantry.getState().stock.chai < INGREDIENTS.chai.start)
  assert.ok(usePantry.getState().stock.strawberrySyrup < INGREDIENTS.strawberrySyrup.start)
  assert.ok(usePantry.getState().stock.vanilla < INGREDIENTS.vanilla.start)
  assert.ok(usePantry.getState().stock.cookieCrumbs < INGREDIENTS.cookieCrumbs.start)
  assert.ok(usePantry.getState().stock.marshmallow < INGREDIENTS.marshmallow.start)
})

test('Today Menu and orders exclude locked tiers and out-of-stock bases', () => {
  resetPantry()
  useDay.setState({ day: 1, stars: 0 })
  useTodayMenu.setState({ ids: ['espresso', 'hotchocolate', 'matchalatte', 'chailatte', 'strawberrymilk'] })
  const day1 = orderable(currentProgress(), usePantry.getState().stock).map((m) => m.id)
  assert.deepEqual(day1, ['espresso'])

  // Day 5 in Zen unlocks Tier 2 & 3, unless matcha is out of stock
  useDay.setState({ day: 5 })
  usePantry.setState({ stock: { ...usePantry.getState().stock, matcha: 0 } })
  const day5 = orderable(currentProgress({ mode: 'zen', day: 5 }), usePantry.getState().stock).map((m) => m.id)
  assert.equal(day5.includes('matchalatte'), false)
  assert.equal(day5.includes('chailatte'), true)
  assert.equal(day5.includes('hotchocolate'), true)
  assert.equal(day5.includes('strawberrymilk'), true)
})

test('Classic vs Zen progression and session resume compatibility', () => {
  const j = buildRecord({ served: 6, perfect: 6, coins: 30, tips: 5, happy: 6 }, 2, 'classic', 1, null, Date.now())
  useJournal.setState({ days: [j] })
  // Classic Day 3 with 35 Kozens earned and 4 stars -> Tier 2 unlocked
  assert.equal(unlocked(byId('hotchocolate')!, currentProgress({ mode: 'classic', day: 3, revenue: 35, stars: 4, journalCount: 1 })), true)
  // Classic Day 3 with 0 bank (spent) but 35 journal revenue -> STILL unlocked
  useDay.setState({ bank: 0, day: 3, stars: 4 })
  assert.equal(unlocked(byId('hotchocolate')!, currentProgress({ mode: 'classic', day: 3, revenue: 35, stars: 4, journalCount: 1 })), true)
  // Locked drinks never chosen by menuOrder
  useDay.setState({ day: 1, stars: 0 })
  useTodayMenu.setState({ ids: ['latte', 'matchalatte'] })
  for (let i = 0; i < 30; i++) assert.equal(menuOrder().recipe.id, 'latte')
  // resumeSession safely returns false when idle with no stored session
  useDay.setState({ phase: 'idle' })
  assert.equal(resumeSession(), false)
})
