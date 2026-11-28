import { test } from 'node:test'
import assert from 'node:assert/strict'
import { INGREDIENTS, LOW, USE, packAmount, packPrice, type IngredientId } from '../src/data/ingredients'
import { usePantry } from '../src/systems/pantry'
import { useDay } from '../src/systems/day'

const V1_IDS: IngredientId[] = [
  'beans', 'chocSauce', 'milkWhole', 'milkOat', 'milkAlmond', 'cream', 'butter',
  'flour', 'sugar', 'eggs', 'jam', 'sprinkles', 'cocoa', 'cinnamon', 'strawberries', 'cherries', 'candles',
]

const V1_1_IDS: IngredientId[] = [
  'vanilla', 'caramel', 'hazelnut', 'brownSugar', 'strawberrySyrup',
  'matcha', 'chai',
  'caramelDrizzle', 'marshmallow', 'cookieCrumbs', 'nutCrumble',
]

test('all V1 and V1.1 ingredients exist with valid store, unit, pack, price, and LOW threshold', () => {
  for (const id of [...V1_IDS, ...V1_1_IDS]) {
    const ing = INGREDIENTS[id]
    assert.ok(ing, id)
    assert.ok(['coffee', 'dairy', 'baking', 'sweets'].includes(ing.store), `${id} store`)
    assert.ok(ing.pack > 0 && ing.price > 0 && ing.start > 0, `${id} numbers`)
    assert.ok(LOW[id] > 0, `${id} LOW`)
  }
})

test('new ingredients have expected unlock tiers and usage amounts', () => {
  assert.equal(INGREDIENTS.vanilla.tier, 2)
  assert.equal(INGREDIENTS.caramel.tier, 2)
  assert.equal(INGREDIENTS.hazelnut.tier, 2)
  assert.equal(INGREDIENTS.caramelDrizzle.tier, 2)
  assert.equal(INGREDIENTS.marshmallow.tier, 2)

  assert.equal(INGREDIENTS.brownSugar.tier, 3)
  assert.equal(INGREDIENTS.strawberrySyrup.tier, 3)
  assert.equal(INGREDIENTS.matcha.tier, 3)
  assert.equal(INGREDIENTS.chai.tier, 3)

  assert.equal(INGREDIENTS.cookieCrumbs.tier, 4)
  assert.equal(INGREDIENTS.nutCrumble.tier, 4)

  assert.ok(USE.syrupPerDrink > 0 && USE.drizzlePerDrink > 0 && USE.matchaPerDrink > 0 && USE.chaiPerDrink > 0)
  assert.ok(USE.topping.cookieCrumbs > 0 && USE.topping.nutCrumble > 0 && USE.topping.marshmallow > 0)
})

test('new ingredients can be bought from their shops and preserve V1 pantry behavior', () => {
  useDay.setState({ bank: 100, stars: 0 })
  usePantry.setState({ stock: Object.fromEntries(Object.values(INGREDIENTS).map((i) => [i.id, i.start])) as never, note: null })
  const before = usePantry.getState().stock.vanilla
  assert.equal(usePantry.getState().buy('vanilla', 'regular'), '')
  assert.equal(usePantry.getState().stock.vanilla, before + packAmount('vanilla', 'regular'))
  assert.equal(useDay.getState().bank, 100 - packPrice('vanilla', 'regular'))
})
