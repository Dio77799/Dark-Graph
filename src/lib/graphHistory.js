const HISTORY_LIMIT = 50

/** Pure graph-history operations keep undo/redo deterministic and independently testable. */
export function createGraphHistory(nodes, edges) {
  return { past: [], present: { nodes, edges }, future: [] }
}

export function commitGraphHistory(state, nextGraph) {
  const last = state.past[state.past.length - 1]
  if (last && last.nodes === state.present.nodes && last.edges === state.present.edges) return state
  return {
    past: [...state.past, state.present].slice(-HISTORY_LIMIT),
    present: nextGraph,
    future: [],
  }
}

export function undoGraphHistory(state) {
  if (!state.past.length) return state
  return {
    past: state.past.slice(0, -1),
    present: state.past[state.past.length - 1],
    future: [state.present, ...state.future].slice(0, HISTORY_LIMIT),
  }
}

export function redoGraphHistory(state) {
  if (!state.future.length) return state
  return {
    past: [...state.past, state.present].slice(-HISTORY_LIMIT),
    present: state.future[0],
    future: state.future.slice(1),
  }
}
