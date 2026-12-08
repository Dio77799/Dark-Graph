import test from 'node:test'
import assert from 'node:assert/strict'
import { commitGraphHistory, createGraphHistory, redoGraphHistory, undoGraphHistory } from './graphHistory.js'

const baseNodes = [{ id: 'api', x: 0 }]
const baseEdges = []

test('undo restores an added node and redo restores it again', () => {
  let history = createGraphHistory(baseNodes, baseEdges)
  const withDatabase = [...baseNodes, { id: 'database', x: 200 }]
  history = commitGraphHistory(history, { nodes: withDatabase, edges: baseEdges })
  assert.equal(history.present.nodes.length, 2)
  history = undoGraphHistory(history)
  assert.deepEqual(history.present.nodes, baseNodes)
  history = redoGraphHistory(history)
  assert.deepEqual(history.present.nodes, withDatabase)
})

test('undo and redo preserve the node and edge snapshot together', () => {
  const edge = { id: 'api-db', from: ['api', 'Database'], to: ['database', 'Network'] }
  let history = createGraphHistory(baseNodes, baseEdges)
  history = commitGraphHistory(history, { nodes: [...baseNodes, { id: 'database', x: 200 }], edges: [edge] })
  history = undoGraphHistory(history)
  assert.equal(history.present.edges.length, 0)
  history = redoGraphHistory(history)
  assert.deepEqual(history.present.edges, [edge])
})

test('a new edit after undo clears the redo branch', () => {
  let history = createGraphHistory(baseNodes, baseEdges)
  history = commitGraphHistory(history, { nodes: [...baseNodes, { id: 'cache' }], edges: baseEdges })
  history = undoGraphHistory(history)
  history = commitGraphHistory(history, { nodes: [...history.present.nodes, { id: 'worker' }], edges: baseEdges })
  assert.equal(history.future.length, 0)
  assert.equal(redoGraphHistory(history).present.nodes.some((node) => node.id === 'worker'), true)
})

test('undo and redo at the ends are safe no-ops', () => {
  const history = createGraphHistory(baseNodes, baseEdges)
  assert.equal(undoGraphHistory(history), history)
  assert.equal(redoGraphHistory(history), history)
})
