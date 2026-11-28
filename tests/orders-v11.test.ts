import { test } from 'node:test'
import assert from 'node:assert/strict'
import { RECIPES, randomOrder } from '../src/data/recipes'
import { unlockedCustomOpts, menuOrder } from '../src/systems/orders'
import { useDay } from '../src/systems/day'
import { usePantry } from '../src/systems/pantry'
import { useTodayMenu } from '../src/systems/todaymenu'
import { INGREDIENTS } from '../src/data/ingredients'
import type { UnlockProgress } from '../src/systems/progression'

const fullStock = () => Object.fromEntries(Object.values(INGREDIENTS).map((i) => [i.id, i.start])) as never
const lcg = (s = 13) => () => (s = (s * 16807) % 2147483647) / 2147483647

test('locked tier ingredients never appear in Day 1 customisations', () => {
  const day1: UnlockProgress = { mode: 'zen', day: 1, revenue: 0, stars: 0, journalCount: 0 }
  const opts = unlockedCustomOpts(day1, fullStock())
  assert.deepEqual(opts.syrups, [])
  assert.deepEqual(opts.drizzles, ['chocolate']) // chocSauce is Tier 1
  assert.equal(opts.toppings?.includes('marshmallow'), false)
  assert.equal(opts.toppings?.includes('cookieCrumbs'), false)
})

test('out-of-stock optional ingredients are excluded from unlockedCustomOpts', () => {
  const day7: UnlockProgress = { mode: 'zen', day: 7, revenue: 0, stars: 0, journalCount: 0 }
  const stock = { ...fullStock(), vanilla: 0, caramelDrizzle: 0, cookieCrumbs: 0 }
  const opts = unlockedCustomOpts(day7, stock)
  assert.equal(opts.syrups?.includes('vanilla'), false)
  assert.equal(opts.drizzles?.includes('caramel'), false)
  assert.equal(opts.toppings?.includes('cookieCrumbs'), false)
})

test('randomOrder includes at most one syrup and at most one topping or drizzle', () => {
  const day7: UnlockProgress = { mode: 'zen', day: 7, revenue: 0, stars: 0, journalCount: 0 }
  const opts = unlockedCustomOpts(day7, fullStock())
  const r = lcg()
  for (let i = 0; i < 400; i++) {
    const o = randomOrder(r, RECIPES, opts)
    const hasTop = o.want.topping !== 'none'
    const hasDriz = (o.want.drizzle ?? 'none') !== 'none'
    assert.equal(hasTop && hasDriz, false, 'never both topping and drizzle')
  }
})

test('menuOrder respects Day 1 locks when generating orders', () => {
  useDay.setState({ day: 1, stars: 0 })
  usePantry.setState({ stock: fullStock(), note: null })
  useTodayMenu.setState({ ids: ['latte', 'hotchocolate', 'matchalatte'] })
  const r = lcg(29)
  for (let i = 0; i < 100; i++) {
    const o = menuOrder(r)
    assert.equal(o.recipe.id, 'latte')
    assert.equal(o.want.syrup ?? 'none', 'none')
  }
})
