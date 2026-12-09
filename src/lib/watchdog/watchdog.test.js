import test from 'node:test'
import assert from 'node:assert/strict'
import { clearLog, countEvent, describePreviousSession, getEntries, getSnapshot, log } from './watchdog.js'

test('consecutive identical entries collapse into one with a counter', () => {
  clearLog()
  log('warn', 'src', 'same')
  log('warn', 'src', 'same')
  log('warn', 'src', 'same')
  log('error', 'src', 'other')
  assert.equal(getEntries().length, 2)
  assert.equal(getEntries()[0].count, 3)
})

test('snapshot exposes level counts after the microtask flush', async () => {
  clearLog()
  log('warn', 's', 'a')
  log('error', 's', 'b')
  log('info', 's', 'c')
  await Promise.resolve()
  assert.deepEqual(getSnapshot().counts, { info: 1, warn: 1, error: 1 })
})

test('log keeps at most 300 entries', () => {
  clearLog()
  for (let i = 0; i < 350; i += 1) log('info', 's', `m${i}`)
  assert.equal(getEntries().length, 300)
  assert.equal(getEntries().at(-1).message, 'm349')
})

test('countEvent warns once when the rate limit is exceeded, errors past the hard limit', () => {
  clearLog()
  for (let i = 0; i < 10; i += 1) countEvent('t1', { limit: 3, message: 'too many' })
  assert.deepEqual(getEntries().map((entry) => entry.level), ['warn'])
  clearLog()
  for (let i = 0; i < 10; i += 1) countEvent('t2', { limit: 3, errorLimit: 6, message: 'way too many' })
  assert.deepEqual(getEntries().map((entry) => entry.level), ['warn', 'error'])
})

test('previous-session report only appears for sessions that never closed', () => {
  assert.equal(describePreviousSession(null), null)
  assert.equal(describePreviousSession({ running: false }), null)
  const message = describePreviousSession({ running: true, lastBeat: 1000, lastAction: 'addEdge' }, 9000)
  assert.match(message, /8s/)
  assert.match(message, /addEdge/)
})
