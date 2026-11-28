import { test } from 'node:test'
import assert from 'node:assert/strict'
import { useShop, canSwitchBarSide } from '../src/systems/shop'

test('switching barSide preserves unfinished drink state', () => {
  useShop.getState().trash()
  useShop.setState({ barSide: 'prep', pulling: false, steaming: false, pouringMilk: false, shaking: null, filling: false })
  useShop.getState().takeCup('large')
  useShop.setState((s) => ({ ml: { ...s.ml, espresso: 60 }, drink: { ...s.drink, shots: 2 } }))

  useShop.getState().setBarSide('finish')
  assert.equal(useShop.getState().barSide, 'finish')
  assert.equal(useShop.getState().cup, true)
  assert.equal(useShop.getState().drink.size, 'large')
  assert.equal(useShop.getState().ml.espresso, 60)

  useShop.getState().setBarSide('prep')
  assert.equal(useShop.getState().barSide, 'prep')
  assert.equal(useShop.getState().cup, true)
  assert.equal(useShop.getState().ml.espresso, 60)
  useShop.getState().trash()
})

test('switching barSide is blocked during continuous interactions', () => {
  useShop.setState({ barSide: 'prep', pulling: false, steaming: false, pouringMilk: false, shaking: null, filling: false })
  assert.equal(canSwitchBarSide(), true)

  for (const field of ['pulling', 'steaming', 'pouringMilk', 'filling'] as const) {
    useShop.setState({ [field]: true })
    assert.equal(canSwitchBarSide(), false, field)
    useShop.getState().setBarSide('finish')
    assert.equal(useShop.getState().barSide, 'prep', `${field} must block switch`)
    useShop.setState({ [field]: false })
  }

  useShop.setState({ shaking: 'cocoa' })
  assert.equal(canSwitchBarSide(), false)
  useShop.getState().setBarSide('finish')
  assert.equal(useShop.getState().barSide, 'prep')
  useShop.setState({ shaking: null })
})
