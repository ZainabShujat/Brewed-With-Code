import { test } from 'node:test'
import assert from 'node:assert/strict'
import { useBin, discardable } from '../src/systems/bin'
import { useShop } from '../src/systems/shop'
import { useKitchen } from '../src/systems/kitchen'
import { useCake } from '../src/systems/cake'

test('empty cup, empty bowl, and empty cake tin dispose immediately without confirmation', () => {
  useShop.getState().trash()
  useKitchen.getState().tip()
  useCake.getState().reset()
  useBin.getState().cancelDiscard()

  assert.equal(useBin.getState().requestDiscard(), 'empty')

  useShop.getState().takeCup('medium')
  assert.equal(useBin.getState().requestDiscard('drink'), 'disposed')
  assert.equal(useShop.getState().cup, false)

  useKitchen.getState().choose('vanilla')
  assert.equal(useBin.getState().requestDiscard('bowl'), 'disposed')
  assert.equal(useKitchen.getState().bowl.flavour, null)

  useCake.getState().setTin('round')
  assert.equal(useBin.getState().requestDiscard('cake'), 'disposed')
  assert.equal(useCake.getState().cake.tin, 'none')
})

test('valuable drink, batter bowl, and layered cake require confirmation before disposal', () => {
  useShop.getState().trash()
  useKitchen.getState().tip()
  useCake.getState().reset()
  useBin.getState().cancelDiscard()

  // Valuable drink
  useShop.getState().takeCup('large')
  useShop.setState((s) => ({ ml: { ...s.ml, espresso: 30 }, drink: { ...s.drink, shots: 1 } }))
  assert.equal(useBin.getState().requestDiscard('drink'), 'confirm')
  assert.equal(useShop.getState().cup, true, 'must not dispose before confirm')
  assert.equal(useBin.getState().confirmDiscard(), true)
  assert.equal(useShop.getState().cup, false, 'disposed after confirm')
  assert.equal(discardable('drink'), null)

  // Cancel safeguard
  useShop.getState().takeCup('medium')
  useShop.setState((s) => ({ ml: { ...s.ml, milk: 100 }, drink: { ...s.drink, milk: 'steamed' } }))
  assert.equal(useBin.getState().requestDiscard('drink'), 'confirm')
  useBin.getState().cancelDiscard()
  assert.equal(useShop.getState().cup, true)
  useShop.getState().trash()
})

test('disposing one item (drink, bowl, or cake) never deletes unrelated progress', () => {
  useShop.getState().trash()
  useKitchen.getState().tip()
  useCake.getState().reset()
  useBin.getState().cancelDiscard()

  // Set up all three in progress simultaneously
  useShop.getState().takeCup('medium')
  useShop.setState((s) => ({ ml: { ...s.ml, espresso: 30 }, drink: { ...s.drink, shots: 1 } }))
  useKitchen.getState().choose('chocolate')
  useKitchen.setState((s) => ({ bowl: { ...s.bowl, added: { ...s.bowl.added, flour: 100 } } }))
  useCake.getState().setTin('round')
  useCake.setState((s) => ({ cake: { ...s.cake, layers: [{ sponge: 'vanilla', filling: 'none' }] } }))

  // Confirm-discarding drink leaves bowl and cake intact
  assert.equal(useBin.getState().requestDiscard('drink'), 'confirm')
  assert.equal(useBin.getState().confirmDiscard(), true)
  assert.equal(useShop.getState().cup, false)
  assert.equal(useKitchen.getState().bowl.flavour, 'chocolate')
  assert.equal(useCake.getState().cake.layers.length, 1)

  // Confirm-discarding bowl leaves cake intact
  assert.equal(useBin.getState().requestDiscard('bowl'), 'confirm')
  assert.equal(useBin.getState().confirmDiscard(), true)
  assert.equal(useKitchen.getState().bowl.flavour, null)
  assert.equal(useCake.getState().cake.layers.length, 1)

  // Confirm-discarding cake clears cake cleanly
  assert.equal(useBin.getState().requestDiscard('cake'), 'confirm')
  assert.equal(useBin.getState().confirmDiscard(), true)
  assert.equal(useCake.getState().cake.layers.length, 0)
  assert.equal(useCake.getState().cake.tin, 'none')
})
