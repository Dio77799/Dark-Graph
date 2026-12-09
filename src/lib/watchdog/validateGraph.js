import { createLoopGuard } from './loopGuard.js'

const isObject = (value) => value !== null && typeof value === 'object'

/**
 * Pure invariant checker for the node/edge graph.
 *
 * Returns a list of issues: { severity: 'error' | 'warn', code, message, nodeId?, edgeId?, hint? }.
 *  - 'error' = the graph is invalid (would crash rendering or is a nonsensical operation).
 *    The commit guard rejects any change that produces errors.
 *  - 'warn'  = legal but suspicious (cycles, several cables into one input, unknown category).
 *
 * options.categories / options.portTypes are optional Sets used to flag unknown values.
 */
export function validateGraph(nodes, edges, options = {}) {
  const { categories, portTypes } = options
  const issues = []
  const add = (severity, code, message, extra = {}) => issues.push({ severity, code, message, ...extra })

  if (!Array.isArray(nodes) || !Array.isArray(edges)) {
    add('error', 'graph-shape', 'Graph nodes and edges must be arrays.')
    return issues
  }

  // ---- nodes -------------------------------------------------------------
  const byId = new Map()
  nodes.forEach((node, index) => {
    if (!isObject(node)) {
      add('error', 'node-shape', `Node #${index} is not an object.`)
      return
    }
    const name = node.title || node.id || `#${index}`
    if (typeof node.id !== 'string' || !node.id) add('error', 'node-id', `Node ${name} has no valid id.`)
    else if (byId.has(node.id)) add('error', 'node-duplicate-id', `Duplicate node id "${node.id}".`, { nodeId: node.id })
    else byId.set(node.id, node)

    for (const key of ['x', 'y', 'w']) {
      if (!Number.isFinite(node[key])) add('error', 'node-coords', `${name}: "${key}" is not a finite number (${String(node[key])}).`, { nodeId: node.id })
    }
    if (!Array.isArray(node.rows)) {
      add('error', 'node-rows', `${name}: rows must be an array.`, { nodeId: node.id })
      return
    }
    if (categories && !categories.has(node.category)) add('warn', 'node-category', `${name}: unknown category "${node.category}".`, { nodeId: node.id })

    const labels = new Set()
    for (const row of node.rows) {
      if (!isObject(row) || typeof row.label !== 'string') {
        add('error', 'row-shape', `${name}: a row has no label.`, { nodeId: node.id })
        continue
      }
      if (labels.has(row.label)) add('error', 'row-duplicate-label', `${name}: duplicate row label "${row.label}".`, { nodeId: node.id })
      labels.add(row.label)
      if (row.in && row.out) add('error', 'row-both-directions', `${name}: row "${row.label}" is both input and output.`, { nodeId: node.id })
      const type = row.in || row.out
      if (type && portTypes && !portTypes.has(type)) add('warn', 'port-type', `${name}: row "${row.label}" has unknown port type "${type}".`, { nodeId: node.id })
    }
  })

  // ---- edges -------------------------------------------------------------
  const edgeIds = new Set()
  const inputUse = new Map()
  const adjacency = new Map()
  edges.forEach((edge, index) => {
    const ref = edge?.id ?? `#${index}`
    const wellFormed = isObject(edge) && Array.isArray(edge.from) && Array.isArray(edge.to) && edge.from.length === 2 && edge.to.length === 2
    if (!wellFormed) {
      add('error', 'edge-shape', `Connection ${ref} is malformed.`, { edgeId: edge?.id })
      return
    }
    if (typeof edge.id !== 'string' || !edge.id) add('error', 'edge-id', `Connection #${index} has no valid id.`)
    else if (edgeIds.has(edge.id)) add('error', 'edge-duplicate-id', `Duplicate connection id "${edge.id}".`, { edgeId: edge.id })
    edgeIds.add(edge.id)

    const [fromId, fromLabel] = edge.from
    const [toId, toLabel] = edge.to
    const a = byId.get(fromId)
    const b = byId.get(toId)
    if (!a) add('error', 'edge-dangling', `Connection ${ref} starts at missing node "${fromId}".`, { edgeId: edge.id })
    if (!b) add('error', 'edge-dangling', `Connection ${ref} ends at missing node "${toId}".`, { edgeId: edge.id })
    if (!a || !b) return

    if (fromId === toId) add('error', 'edge-self-loop', `Connection ${ref} connects "${fromId}" to itself.`, { edgeId: edge.id, nodeId: fromId })

    const outRow = Array.isArray(a.rows) ? a.rows.find((row) => row?.label === fromLabel) : undefined
    const inRow = Array.isArray(b.rows) ? b.rows.find((row) => row?.label === toLabel) : undefined
    let portsOk = true
    if (!outRow) { add('error', 'edge-missing-port', `Connection ${ref}: node "${fromId}" has no port "${fromLabel}".`, { edgeId: edge.id }); portsOk = false }
    else if (!outRow.out) { add('error', 'edge-direction', `Connection ${ref}: "${fromId}.${fromLabel}" is not an output port.`, { edgeId: edge.id }); portsOk = false }
    if (!inRow) { add('error', 'edge-missing-port', `Connection ${ref}: node "${toId}" has no port "${toLabel}".`, { edgeId: edge.id }); portsOk = false }
    else if (!inRow.in) { add('error', 'edge-direction', `Connection ${ref}: "${toId}.${toLabel}" is not an input port.`, { edgeId: edge.id }); portsOk = false }
    if (portsOk && outRow.out !== inRow.in) add('error', 'edge-type-mismatch', `Connection ${ref}: cannot connect ${outRow.out} to ${inRow.in}.`, { edgeId: edge.id })

    const inputKey = `${toId}:${toLabel}`
    inputUse.set(inputKey, (inputUse.get(inputKey) || 0) + 1)
    if (fromId !== toId) {
      if (!adjacency.has(fromId)) adjacency.set(fromId, new Set())
      adjacency.get(fromId).add(toId)
    }
  })

  for (const [key, count] of inputUse) {
    if (count > 1) {
      const [nodeId, label] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)]
      add('warn', 'port-multi-input', `Input "${nodeId}.${label}" receives ${count} connections.`, { nodeId, hint: 'Inputs normally take a single source; remove the extra cables.' })
    }
  }

  // ---- cycles ------------------------------------------------------------
  try {
    const members = findCycleMembers(adjacency)
    if (members.length) add('warn', 'graph-cycle', `Dependency cycle among: ${members.join(', ')}.`, { nodeIds: members, hint: 'Break the loop; code generation and start-up ordering need an acyclic graph.' })
  } catch (error) {
    add('warn', 'validator-failure', `Cycle check aborted: ${error.message}`)
  }

  return issues
}

export const hasErrors = (issues) => issues.some((issue) => issue.severity === 'error')

/**
 * Peels off nodes with no incoming or no outgoing edges until stable; whatever is
 * left lies on (or between) cycles. Bounded by a loop guard.
 */
function findCycleMembers(adjacency) {
  const guard = createLoopGuard('cycle-detection', 1_000_000)
  const outs = new Map()
  const ins = new Map()
  const ids = new Set()
  for (const [from, targets] of adjacency) {
    for (const to of targets) {
      ids.add(from)
      ids.add(to)
      if (!outs.has(from)) outs.set(from, new Set())
      if (!ins.has(to)) ins.set(to, new Set())
      outs.get(from).add(to)
      ins.get(to).add(from)
    }
  }
  const degree = (map, id) => map.get(id)?.size ?? 0
  const alive = new Set(ids)
  const queue = [...ids].filter((id) => degree(ins, id) === 0 || degree(outs, id) === 0)
  while (queue.length) {
    guard()
    const id = queue.pop()
    if (!alive.delete(id)) continue
    for (const to of outs.get(id) ?? []) {
      ins.get(to).delete(id)
      if (alive.has(to) && ins.get(to).size === 0) queue.push(to)
    }
    for (const from of ins.get(id) ?? []) {
      outs.get(from).delete(id)
      if (alive.has(from) && outs.get(from).size === 0) queue.push(from)
    }
  }
  return [...alive].sort()
}
