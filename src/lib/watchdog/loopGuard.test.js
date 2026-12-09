import test from 'node:test'
import assert from 'node:assert/strict'
import { createLoopGuard, LoopGuardError } from './loopGuard.js'

test('guard allows up to the limit and then throws', () => {
  const tick = createLoopGuard('t', 3)
  tick(); tick(); tick()
  assert.throws(() => tick(), LoopGuardError)
})

test('a runaway while(true) is stopped instead of freezing', () => {
  const tick = createLoopGuard('runaway', 1000)
  let iterations = 0
  assert.throws(() => { for (;;) { tick(); iterations += 1 } }, /runaway/)
  assert.equal(iterations, 1000)
})
