import { test } from 'node:test'
import assert from 'node:assert/strict'
import { moodOf, payFactor, badReview, satisfaction, dayScore, customersToday, type ServiceStats } from '../src/systems/classic/service'
import { LEARNING_DAYS, MOOD_PAY, SCORE } from '../src/systems/classic/config'

// Classic Mode, stage 2: moods, pay, reviews, satisfaction and the daily score.
const day = LEARNING_DAYS + 1
const S = (p: Partial<ServiceStats>): ServiceStats => ({ served: 0, perfect: 0, coins: 0, tips: 0, happy: 0, neutral: 0, unhappy: 0, leftEarly: 0, abandoned: 0, ...p })
const T = { day, customers: 5, avgPrice: 5, revenue: 20, satisfaction: 60 }

test('mood: the worse of the wait and the order', () => {
  assert.equal(moodOf(0.9, 100), 'happy')
  assert.equal(moodOf(0.9, 60), 'neutral')   // a quick but half-right drink
  assert.equal(moodOf(0.2, 100), 'unhappy')  // a perfect drink after far too long
  assert.equal(moodOf(0.5, 100), 'neutral')
})

test('pay: full price on learning days and in Zen; mood-based from Day 3 in Classic', () => {
  assert.equal(payFactor('unhappy', LEARNING_DAYS, true), 1)
  assert.equal(payFactor('unhappy', day, false), 1)
  assert.equal(payFactor('unhappy', day, true), MOOD_PAY.unhappy)
  assert.equal(payFactor('happy', day, true), 1)
})

test('reviews: rare, Classic only, never on learning days', () => {
  assert.equal(badReview('unhappy', 0.1, 100, day, true), true)
  assert.equal(badReview('unhappy', 0.25, 90, day, true), false) // unhappy, but not the worst case: no review
  assert.equal(badReview('neutral', 0.1, 40, day, true), false)
  assert.equal(badReview('unhappy', 0.1, 100, LEARNING_DAYS, true), false)
  assert.equal(badReview('unhappy', 0.1, 100, day, false), false)
})

test('satisfaction: everyone counted once; walk-outs count as unhappy', () => {
  assert.equal(satisfaction(S({})), null)
  const s = S({ happy: 2, neutral: 2, unhappy: 0, leftEarly: 1, abandoned: 1 })
  assert.equal(customersToday(s), 6)
  assert.equal(satisfaction(s), 50) // (2 + 1) / 6
})

test('score: a perfect day is 100; revenue alone can never get there', () => {
  const perfect = S({ served: 6, perfect: 6, coins: 30, happy: 6 })
  assert.equal(dayScore(perfect, T).score, 100)
  const richButRude = S({ served: 6, perfect: 0, coins: 500, unhappy: 6 })
  const sc = dayScore(richButRude, T)
  assert.ok(sc.score <= SCORE.revenue + SCORE.customers + SCORE.service / 2, `got ${sc.score}`)
  assert.equal(sc.weakest.key, 'satisfaction')
})

test('score: clamped, and an empty day is 0', () => {
  const sc = dayScore(S({}), T)
  assert.equal(sc.score, 0)
  assert.ok(dayScore(S({ served: 99, perfect: 99, coins: 9999, happy: 99 }), T).score <= 100)
})
