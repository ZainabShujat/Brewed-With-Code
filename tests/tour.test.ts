import { test } from 'node:test'
import assert from 'node:assert/strict'
import { useTour, TOUR_STEPS } from '../src/systems/tour'
import { useLearned, knows } from '../src/systems/learned'
import { useDay } from '../src/systems/day'

test('Day 1 Kozie café tour walks prep -> left turn -> finish -> right turn and marks completion', () => {
  useLearned.getState().reset()
  useDay.setState({ day: 1 })
  useTour.setState({ active: false, step: 0 })

  useTour.getState().startIfNeeded()
  assert.equal(useTour.getState().active, true)
  assert.equal(TOUR_STEPS[useTour.getState().step].id, 'glasses')

  // Advance through the 6 main-counter items
  for (let i = 0; i < 6; i++) useTour.getState().next()
  assert.equal(TOUR_STEPS[useTour.getState().step].id, 'goLeft')

  // Waiting for left turn: Next button must not bypass physical turn
  useTour.getState().next()
  assert.equal(TOUR_STEPS[useTour.getState().step].id, 'goLeft')

  // Switching to finishing counter advances into finishing tools
  useTour.getState().onBarSideChange('finish')
  assert.equal(TOUR_STEPS[useTour.getState().step].id, 'syrups')

  // Advance through finishing tools to goRight
  for (let i = 0; i < 3; i++) useTour.getState().next()
  assert.equal(TOUR_STEPS[useTour.getState().step].id, 'goRight')

  // Returning to prep counter completes and saves tour
  useTour.getState().onBarSideChange('prep')
  assert.equal(useTour.getState().active, false)
  assert.equal(knows('barTour'), true)

  // Should not restart once completed
  useTour.getState().startIfNeeded()
  assert.equal(useTour.getState().active, false)
})
