/**
 * Iteration budget for any loop whose termination depends on data (graph walks,
 * future Terraform generation, ...). Call the returned function once per
 * iteration; it throws instead of letting the tab freeze.
 */
export class LoopGuardError extends Error {
  constructor(label, limit) {
    super(`Loop guard "${label}" exceeded ${limit} iterations`)
    this.name = 'LoopGuardError'
    this.label = label
    this.limit = limit
  }
}

export function createLoopGuard(label, limit = 100000) {
  let count = 0
  return () => {
    count += 1
    if (count > limit) throw new LoopGuardError(label, limit)
    return count
  }
}
