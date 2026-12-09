import test from 'node:test'
import assert from 'node:assert/strict'
import { validateGraph, hasErrors } from './validateGraph.js'
import { initialNodes, initialEdges } from '../../data/graph.js'

const options = {
  categories: new Set(['container', 'networking', 'security', 'database', 'storage', 'app', 'io', 'logic']),
  portTypes: new Set(['network', 'volume', 'secret', 'rule', 'connection', 'service', 'port']),
}
const codes = (issues) => issues.map((issue) => issue.code)
const node = (id, rows) => ({ id, title: id, category: 'logic', x: 0, y: 0, w: 200, rows })
const relay = (id) => node(id, [{ label: 'In', in: 'service' }, { label: 'Out', out: 'service' }])
const edge = (id, from, to) => ({ id, from, to })

test('the bundled demo graph is clean', () => {
  assert.deepEqual(validateGraph(initialNodes, initialEdges, options), [])
})

test('empty graph is valid', () => {
  assert.deepEqual(validateGraph([], [], options), [])
})

test('non-array input is rejected without throwing', () => {
  assert.deepEqual(codes(validateGraph(null, undefined, options)), ['graph-shape'])
})

test('edge to a missing node is dangling', () => {
  const issues = validateGraph(initialNodes, [...initialEdges, edge('bad', ['ghost', 'Network'], ['api', 'Network'])], options)
  assert.ok(codes(issues).includes('edge-dangling'))
  assert.ok(hasErrors(issues))
})

test('edge to a missing port is reported', () => {
  const issues = validateGraph(initialNodes, [edge('bad', ['network', 'Network'], ['api', 'Nope'])], options)
  assert.ok(codes(issues).includes('edge-missing-port'))
})

test('edge starting at an input port has the wrong direction', () => {
  const issues = validateGraph(initialNodes, [edge('bad', ['postgres', 'Network'], ['api', 'Network'])], options)
  assert.ok(codes(issues).includes('edge-direction'))
})

test('incompatible port types are rejected', () => {
  const issues = validateGraph(initialNodes, [edge('bad', ['secret', 'Secret'], ['postgres', 'Network'])], options)
  assert.deepEqual(codes(issues), ['edge-type-mismatch'])
})

test('self connection is an error', () => {
  const nodes = [node('a', [{ label: 'In', in: 'service' }, { label: 'Out', out: 'service' }])]
  assert.ok(codes(validateGraph(nodes, [edge('loop', ['a', 'Out'], ['a', 'In'])], options)).includes('edge-self-loop'))
})

test('duplicate node ids, duplicate row labels and bad coordinates are errors', () => {
  const dup = [relay('a'), relay('a')]
  assert.ok(codes(validateGraph(dup, [], options)).includes('node-duplicate-id'))
  const rows = [node('a', [{ label: 'X' }, { label: 'X' }])]
  assert.ok(codes(validateGraph(rows, [], options)).includes('row-duplicate-label'))
  const nan = [{ ...relay('a'), x: NaN }, { ...relay('b'), y: Infinity }]
  assert.equal(codes(validateGraph(nan, [], options)).filter((code) => code === 'node-coords').length, 2)
})

test('malformed and duplicate edges are errors', () => {
  const nodes = [relay('a'), relay('b')]
  assert.ok(codes(validateGraph(nodes, [{ id: 'x', from: ['a'] }], options)).includes('edge-shape'))
  const twice = [edge('e', ['a', 'Out'], ['b', 'In']), edge('e', ['a', 'Out'], ['b', 'In'])]
  assert.ok(codes(validateGraph(nodes, twice, options)).includes('edge-duplicate-id'))
})

test('cycles are warnings and only list the nodes inside the cycle', () => {
  const nodes = [relay('a'), relay('b'), relay('c')]
  const edges = [edge('1', ['a', 'Out'], ['b', 'In']), edge('2', ['b', 'Out'], ['c', 'In']), edge('3', ['c', 'Out'], ['b', 'In'])]
  const issues = validateGraph(nodes, edges, options)
  const cycle = issues.find((issue) => issue.code === 'graph-cycle')
  assert.equal(cycle.severity, 'warn')
  assert.deepEqual(cycle.nodeIds, ['b', 'c'])
  assert.equal(hasErrors(issues), false)
})

test('an acyclic chain reports no cycle', () => {
  const nodes = [relay('a'), relay('b'), relay('c')]
  const edges = [edge('1', ['a', 'Out'], ['b', 'In']), edge('2', ['b', 'Out'], ['c', 'In'])]
  assert.deepEqual(validateGraph(nodes, edges, options), [])
})

test('several cables into one input is only a warning', () => {
  const nodes = [relay('a'), relay('b'), relay('c')]
  const edges = [edge('1', ['a', 'Out'], ['c', 'In']), edge('2', ['b', 'Out'], ['c', 'In'])]
  const issues = validateGraph(nodes, edges, options)
  assert.deepEqual(codes(issues), ['port-multi-input'])
  assert.equal(hasErrors(issues), false)
})

test('unknown category / port type are warnings', () => {
  const nodes = [{ ...node('a', [{ label: 'P', out: 'weird' }]), category: 'alien' }]
  const issues = validateGraph(nodes, [], options)
  assert.deepEqual(codes(issues).sort(), ['node-category', 'port-type'])
  assert.equal(hasErrors(issues), false)
})
