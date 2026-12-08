import { useCallback, useRef, useState } from 'react'

const MAX_HISTORY = 100
const sameGraph = (left, right) => left.nodes === right.nodes && left.edges === right.edges

/** Keeps graph snapshots for reliable Undo/Redo across node and edge mutations. */
export function useGraphHistory(initialNodes, initialEdges) {
  const [graph, setGraph] = useState({ nodes: initialNodes, edges: initialEdges })
  const [past, setPast] = useState([])
  const [future, setFuture] = useState([])
  const presentRef = useRef(graph)

  const commit = useCallback((nextNodes, nextEdges = presentRef.current.edges) => {
    const current = presentRef.current
    const next = { nodes: nextNodes, edges: nextEdges }
    if (sameGraph(current, next)) return false
    setPast((history) => [...history, current].slice(-MAX_HISTORY))
    setFuture([])
    presentRef.current = next
    setGraph(next)
    return true
  }, [])

  // A drag produces many render frames but should be a single Undo step.
  const beginTransaction = useCallback(() => presentRef.current, [])
  const commitTransaction = useCallback((before, nextNodes, nextEdges = presentRef.current.edges) => {
    const next = { nodes: nextNodes, edges: nextEdges }
    if (!before || sameGraph(before, next)) return false
    setPast((history) => [...history, before].slice(-MAX_HISTORY))
    setFuture([])
    presentRef.current = next
    setGraph(next)
    return true
  }, [])
  const replacePresent = useCallback((nextNodes, nextEdges = presentRef.current.edges) => {
    const next = { nodes: nextNodes, edges: nextEdges }
    presentRef.current = next
    setGraph(next)
  }, [])

  const undo = useCallback(() => {
    setPast((history) => {
      if (!history.length) return history
      const previous = history[history.length - 1]
      setFuture((redo) => [presentRef.current, ...redo].slice(0, MAX_HISTORY))
      presentRef.current = previous
      setGraph(previous)
      return history.slice(0, -1)
    })
  }, [])

  const redo = useCallback(() => {
    setFuture((redo) => {
      if (!redo.length) return redo
      const next = redo[0]
      setPast((history) => [...history, presentRef.current].slice(-MAX_HISTORY))
      presentRef.current = next
      setGraph(next)
      return redo.slice(1)
    })
  }, [])

  return { graph, canUndo: past.length > 0, canRedo: future.length > 0, commit, beginTransaction, commitTransaction, replacePresent, undo, redo }
}
