import { useCallback, useRef, useState } from 'react'

const MAX_HISTORY = 100
const sameGraph = (left, right) => left.nodes === right.nodes && left.edges === right.edges

/**
 * Undo/redo history. All transitions are computed outside React's state updaters
 * (they must stay pure: StrictMode runs them twice and used to corrupt the redo stack).
 */
export function useGraphHistory(initialNodes, initialEdges) {
  const [state, setState] = useState({ graph: { nodes: initialNodes, edges: initialEdges }, past: [], future: [] })
  const ref = useRef(state)

  const apply = useCallback((next) => {
    ref.current = next
    setState(next)
  }, [])

  const commit = useCallback((nextNodes, nextEdges = ref.current.graph.edges) => {
    const current = ref.current
    const next = { nodes: nextNodes, edges: nextEdges }
    if (sameGraph(current.graph, next)) return false
    apply({ graph: next, past: [...current.past, current.graph].slice(-MAX_HISTORY), future: [] })
    return true
  }, [apply])

  // A drag produces many render frames but should be a single Undo step.
  const beginTransaction = useCallback(() => ref.current.graph, [])
  const commitTransaction = useCallback((before, nextNodes, nextEdges = ref.current.graph.edges) => {
    const current = ref.current
    const next = { nodes: nextNodes, edges: nextEdges }
    if (!before || sameGraph(before, next)) return false
    apply({ graph: next, past: [...current.past, before].slice(-MAX_HISTORY), future: [] })
    return true
  }, [apply])

  const replacePresent = useCallback((nextNodes, nextEdges = ref.current.graph.edges) => {
    apply({ ...ref.current, graph: { nodes: nextNodes, edges: nextEdges } })
  }, [apply])

  const undo = useCallback(() => {
    const current = ref.current
    if (!current.past.length) return
    apply({
      graph: current.past[current.past.length - 1],
      past: current.past.slice(0, -1),
      future: [current.graph, ...current.future].slice(0, MAX_HISTORY),
    })
  }, [apply])

  const redo = useCallback(() => {
    const current = ref.current
    if (!current.future.length) return
    apply({
      graph: current.future[0],
      past: [...current.past, current.graph].slice(-MAX_HISTORY),
      future: current.future.slice(1),
    })
  }, [apply])

  return { graph: state.graph, canUndo: state.past.length > 0, canRedo: state.future.length > 0, commit, beginTransaction, commitTransaction, replacePresent, undo, redo }
}
