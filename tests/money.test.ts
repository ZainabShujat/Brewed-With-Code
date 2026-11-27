import { test } from 'node:test'
import assert from 'node:assert/strict'
import { kozens, amount, toRose, CURRENCY } from '../src/systems/money'

// Kozens and roses: 1.00 Kozen = 100 roses
test('money: 100 roses to the Kozen', () => { assert.equal(CURRENCY.subPerUnit, 100) })
test('money: amounts in words', () => {
  assert.equal(kozens(4.5), '4.50 Kozens')
  assert.equal(kozens(1), '1.00 Kozen')
  assert.equal(kozens(0), '0.00 Kozens')
  assert.equal(kozens(0.5), '50 roses')
  assert.equal(kozens(0.01), '1 rose')
  assert.equal(kozens(12), '12.00 Kozens')
})
test('money: never a fraction of a rose, never float drift', () => {
  assert.equal(toRose(0.1 + 0.2), 0.3)
  assert.equal(toRose(3.756), 3.76)
  assert.equal(amount(NaN), '0.00')
  let bank = 0; for (let i = 0; i < 100; i++) bank = toRose(bank + 0.1); assert.equal(bank, 10)
})
