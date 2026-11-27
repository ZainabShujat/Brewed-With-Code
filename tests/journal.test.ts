import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildRecord, addOnce, overview, JOURNAL_KEY } from '../src/systems/journal'
import { PROGRESS_KEYS } from '../src/systems/saves'

// The Café Journal: one snapshot per completed day, per save slot.
const T = { day: 3, customers: 5, avgPrice: 5, revenue: 20, satisfaction: 60 }
const today = { served: 5, perfect: 3, coins: 19.5, tips: 3, happy: 3, neutral: 2, unhappy: 0, leftEarly: 1, abandoned: 0, cakes: 1, badReviews: 0, walkouts: 1 }

test('journal: each save slot keeps its own history', () => {
  assert.ok((PROGRESS_KEYS as readonly string[]).includes(JOURNAL_KEY))
})

test('journal: a Classic day records targets, achievement and the score', () => {
  const r = buildRecord(today, 3, 'classic', 2, T, 1000)
  assert.equal(r.id, '2-3'); assert.equal(r.revenue, 22.5); assert.equal(r.satisfaction, 67) // (3 + 1) / 6
  assert.deepEqual(r.met, { revenue: true, customers: true, satisfaction: true })
  assert.equal(typeof r.score, 'number'); assert.ok(r.strongest && r.weakest)
})

test('journal: a Zen day is a recap (no targets, no pass/fail, no score)', () => {
  const r = buildRecord(today, 3, 'zen', 1, null, 1000)
  assert.equal(r.targets, null); assert.equal(r.met, null); assert.equal(r.score, null)
})

test('journal: a day is written exactly once, and records stay in day order', () => {
  const d3 = buildRecord(today, 3, 'zen', 1, null, 1), d1 = buildRecord(today, 1, 'zen', 1, null, 2)
  let list = addOnce([], d3); list = addOnce(list, d1)
  assert.deepEqual(list.map((r) => r.day), [1, 3])
  const again = addOnce(list, buildRecord({ ...today, coins: 999 }, 3, 'zen', 1, null, 3))
  assert.equal(again, list) // unchanged: the first snapshot of Day 3 stands
})

test('journal: an older save without the new counts still makes a sane record', () => {
  const r = buildRecord({ served: 2, coins: 8, tips: 0 }, 1, 'zen', null, null, 0)
  assert.equal(r.happy, 0); assert.equal(r.satisfaction, null); assert.equal(r.revenue, 8)
})

test('journal: overview totals and bests', () => {
  const a = buildRecord(today, 1, 'zen', 1, null, 0), b = buildRecord({ ...today, coins: 40 }, 2, 'zen', 1, null, 0)
  const o = overview([a, b])
  assert.equal(o.completed, 2); assert.equal(o.customers, 10); assert.equal(o.bestDay?.day, 2); assert.equal(o.revenue, 22.5 + 43)
})
