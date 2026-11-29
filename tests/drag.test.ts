import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { clampToBounds, intersectDragPlane } from '../src/systems/drag'
import { BAR_DRAG_BOUNDS, glassTop } from '../src/world/Bar'
import { BAR, TOP } from '../src/world/barLayout'

test('clampToBounds keeps counter points and clamps distant table/chair coordinates to the L-counter', () => {
  // Inside main prep counter
  assert.deepEqual(clampToBounds(0, -3.2, BAR_DRAG_BOUNDS), [0, -3.2])
  // Inside finishing wing
  assert.deepEqual(clampToBounds(3.2, -4.5, BAR_DRAG_BOUNDS), [3.2, -4.5])

  // Distant table/chair coordinates must clamp onto the counter
  const [tx, tz] = clampToBounds(-10, 5, BAR_DRAG_BOUNDS)
  assert.equal(tx, -2.65)
  assert.equal(tz, -2.55)

  const [wx, wz] = clampToBounds(8, -10, BAR_DRAG_BOUNDS)
  assert.equal(wx, 3.85)
  assert.equal(wz, -5.85)
})

test('intersectDragPlane guards shallow horizon rays against shooting across the room', () => {
  const ray = new THREE.Ray(new THREE.Vector3(0, 2.85, -9.6), new THREE.Vector3(0, 0.05, 1).normalize())
  const out = new THREE.Vector3()
  const ok = intersectDragPlane(ray, 1.9, out)
  assert.equal(ok, true)
  assert.equal(out.y, 1.9)
  assert.ok(out.distanceTo(ray.origin) <= 12.01)
})

test('cup rim height increases with cup size and sits above the coaster', () => {
  const base = BAR.cup[1]
  const smallRim = base + glassTop('small')
  const mediumRim = base + glassTop('medium')
  const largeRim = base + glassTop('large')
  assert.ok(smallRim > TOP + 0.3)
  assert.ok(mediumRim > smallRim)
  assert.ok(largeRim > mediumRim)
})
