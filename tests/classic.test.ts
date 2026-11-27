import { test } from 'node:test'
import assert from 'node:assert/strict'
import { targetsFor, avgPrice } from '../src/systems/classic/targets'
import { CUSTOMERS, LEARNING_DAYS, REVENUE_FACTOR, SATISFACTION } from '../src/systems/classic/config'
import { rules } from '../src/systems/modes'

// Classic Mode foundations: mode rules and daily targets.
test('modes: only Classic switches on stakes; Zen and Story stay calm', () => {
  assert.deepEqual(rules('zen'), { targets: false, moodPay: false, reviews: false, score: false, day3Notice: false })
  assert.equal(rules('story').targets, false)
  const c = rules('classic'); assert.ok(c.targets && c.moodPay && c.reviews && c.score && c.day3Notice)
})

test('targets: none on the learning days', () => {
  for (let d = 1; d <= LEARNING_DAYS; d++) assert.equal(targetsFor(d, [3, 4, 5]), null)
})

test('targets: first graded day uses the base values and the real menu prices', () => {
  const t = targetsFor(LEARNING_DAYS + 1, [4, 6])! // average price 5
  assert.equal(t.customers, CUSTOMERS.firstGradedDay)
  assert.equal(t.avgPrice, 5)
  assert.equal(t.revenue, Math.round(CUSTOMERS.firstGradedDay * 5 * REVENUE_FACTOR.start))
  assert.equal(t.satisfaction, SATISFACTION.start)
})

test('targets: a pricier menu means a higher revenue target (same customers)', () => {
  const cheap = targetsFor(5, [3, 3, 4])!, dear = targetsFor(5, [6, 9, 9])!
  assert.equal(cheap.customers, dear.customers); assert.ok(dear.revenue > cheap.revenue)
})

test('targets: grow gradually and stop at their caps', () => {
  let last = targetsFor(LEARNING_DAYS + 1, [5])!
  for (let d = LEARNING_DAYS + 2; d < 60; d++) {
    const t = targetsFor(d, [5])!
    assert.ok(t.customers - last.customers <= CUSTOMERS.perDay, 'customers grow by at most one step a day')
    assert.ok(t.customers <= CUSTOMERS.max && t.satisfaction <= SATISFACTION.max)
    assert.ok(t.revenue <= Math.round(CUSTOMERS.max * 5 * REVENUE_FACTOR.max), 'revenue capped')
    last = t
  }
})

test('targets: an empty or broken menu still gives a sane target', () => {
  assert.equal(avgPrice([]), avgPrice([NaN, -1, 0]))
  assert.ok(targetsFor(4, [])!.revenue > 0)
})
