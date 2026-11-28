import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isTierUnlocked, unlockStatus, TIERS, type UnlockProgress } from '../src/systems/progression'
import { byId, unlocked, preparable } from '../src/data/menu'
import { usePantry } from '../src/systems/pantry'

const p = (over: Partial<UnlockProgress>): UnlockProgress => ({
  mode: 'zen', day: 1, revenue: 0, stars: 0, journalCount: 0, ...over,
})

test('Zen mode unlocks strictly by day, ignoring revenue and stars', () => {
  assert.equal(isTierUnlocked(1, p({ mode: 'zen', day: 1 })), true)
  assert.equal(isTierUnlocked(2, p({ mode: 'zen', day: 2 })), false)
  assert.equal(isTierUnlocked(2, p({ mode: 'zen', day: 3, revenue: 0, stars: 0 })), true)
  assert.equal(isTierUnlocked(3, p({ mode: 'zen', day: 5, revenue: 0, stars: 0 })), true)
  assert.equal(isTierUnlocked(4, p({ mode: 'zen', day: 7, revenue: 0, stars: 0 })), true)
})

test('Classic mode gates tiers by day, cumulative journal revenue, and stars', () => {
  const { revenue: r2, stars: s2 } = TIERS[2].classic
  // Day 3 reached, but neither revenue nor stars met yet (with journal history present)
  const locked = unlockStatus({ tier: 2 }, p({ mode: 'classic', day: 3, revenue: r2 - 1, stars: s2 - 1, journalCount: 2 }))
  assert.equal(locked.unlocked, false)
  assert.ok(locked.reason.includes(`${r2} Kozens`))
  assert.ok(locked.reason.includes(`${s2} stars`))

  // Both met -> unlocked
  assert.equal(isTierUnlocked(2, p({ mode: 'classic', day: 3, revenue: r2, stars: s2, journalCount: 2 })), true)
  // Day not met even with high revenue/stars -> still locked
  assert.equal(isTierUnlocked(3, p({ mode: 'classic', day: 4, revenue: 500, stars: 30, journalCount: 3 })), false)
  // Day 5 + Tier 3 thresholds -> unlocked
  assert.equal(isTierUnlocked(3, p({ mode: 'classic', day: 5, revenue: TIERS[3].classic.revenue, stars: TIERS[3].classic.stars, journalCount: 4 })), true)
})

test('Legacy V1 saves at Day 7+ (no journal history) preserve all unlocked tiers in Classic', () => {
  assert.equal(isTierUnlocked(2, p({ mode: 'classic', day: 7, revenue: 0, stars: 0, journalCount: 0 })), true)
  assert.equal(isTierUnlocked(3, p({ mode: 'classic', day: 7, revenue: 0, stars: 0, journalCount: 0 })), true)
  assert.equal(isTierUnlocked(4, p({ mode: 'classic', day: 7, revenue: 0, stars: 0, journalCount: 0 })), true)
  assert.equal(unlocked(byId('cake-vanilla')!, p({ mode: 'classic', day: 7, revenue: 0, stars: 0, journalCount: 0 })), true)
})

test('Existing 6 drinks and cakes integrate cleanly with authoritative progression', () => {
  const stock = usePantry.getState().stock
  assert.equal(preparable(byId('espresso')!, p({ mode: 'classic', day: 1, journalCount: 0 }), stock), true)
  assert.equal(preparable(byId('cake-chocolate')!, p({ mode: 'classic', day: 7, revenue: 50, stars: 4, journalCount: 6 }), stock), false)
  assert.equal(preparable(byId('cake-chocolate')!, p({ mode: 'classic', day: 7, revenue: TIERS[4].classic.revenue, stars: TIERS[4].classic.stars, journalCount: 6 }), stock), true)
})
