import { createLoopGuard } from './loopGuard.js'

/**
 * Watchdog core: a small observable event log + runtime monitors.
 * Pure log/rate/journal helpers work in Node (tests); monitors only start in a browser.
 */

const MAX_ENTRIES = 300
const JOURNAL_KEY = 'dark-graph:watchdog-journal'

// ---------------------------------------------------------------- event log
const listeners = new Set()
let entries = []
let nextId = 1
let snapshot = buildSnapshot()
let flushQueued = false

function buildSnapshot() {
  const counts = { info: 0, warn: 0, error: 0 }
  for (const entry of entries) counts[entry.level] += 1
  return { entries, counts }
}

// Notify in a microtask: log() can be called while React is rendering (console.error hook),
// and updating subscribed components at that moment would raise its own warning.
function flush() {
  flushQueued = false
  snapshot = buildSnapshot()
  listeners.forEach((listener) => listener())
}
function scheduleFlush() {
  if (flushQueued) return
  flushQueued = true
  queueMicrotask(flush)
}

export function log(level, source, message, detail) {
  const now = Date.now()
  const last = entries[entries.length - 1]
  if (last && last.level === level && last.source === source && last.message === message) {
    entries = [...entries.slice(0, -1), { ...last, count: last.count + 1, time: now }]
  } else {
    entries = [...entries, { id: nextId++, time: now, level, source, message, detail, count: 1 }].slice(-MAX_ENTRIES)
  }
  scheduleFlush()
}
export const info = (source, message, detail) => log('info', source, message, detail)
export const warn = (source, message, detail) => log('warn', source, message, detail)
export const error = (source, message, detail) => log('error', source, message, detail)

export const getEntries = () => entries
export const getSnapshot = () => snapshot
export const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
export function clearLog() {
  entries = []
  flush()
}

// ---------------------------------------------------------------- rate limiter
const buckets = new Map()

/** Counts occurrences per time window; logs once per window when `limit` (warn) / `errorLimit` (error) is exceeded. */
export function countEvent(name, { limit, errorLimit = Infinity, windowMs = 1000, message }) {
  const now = performance.now()
  let bucket = buckets.get(name)
  if (!bucket || now - bucket.start >= windowMs) {
    bucket = { start: now, count: 0, warned: false, errored: false }
    buckets.set(name, bucket)
  }
  bucket.count += 1
  if (bucket.count > errorLimit && !bucket.errored) {
    bucket.errored = true
    error('rate', `${message} (>${errorLimit} in ${windowMs} ms)`)
  } else if (bucket.count > limit && !bucket.warned) {
    bucket.warned = true
    warn('rate', `${message} (>${limit} in ${windowMs} ms)`)
  }
}

// ---------------------------------------------------------------- crash journal
// A session that never wrote running=false (tab killed, frozen, crashed) is reported next load.
const session = { running: true, startedAt: Date.now(), lastBeat: Date.now(), lastAction: null, lastActionAt: null }

function persist() {
  try { globalThis.localStorage?.setItem(JOURNAL_KEY, JSON.stringify(session)) } catch { /* storage unavailable */ }
}
export function readJournal() {
  try {
    const raw = globalThis.localStorage?.getItem(JOURNAL_KEY)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}
export function describePreviousSession(journal, now = Date.now()) {
  if (!journal || journal.running !== true) return null
  const silentFor = Math.max(0, Math.round((now - (journal.lastBeat ?? now)) / 1000))
  return `Previous session did not close cleanly (last heartbeat ${silentFor}s before this load; last action: ${journal.lastAction ?? 'none'}). It may have frozen or crashed.`
}
export function recordAction(name) {
  session.lastAction = name
  session.lastActionAt = Date.now()
  persist()
}

// ---------------------------------------------------------------- monitors
const formatValue = (value) => {
  if (value instanceof Error) return `${value.name}: ${value.message}`
  if (typeof value === 'string') return value
  try { return JSON.stringify(value) } catch { return String(value) }
}

export function startWatchdog() {
  if (typeof window === 'undefined' || window.__dgWatchdogStarted) return
  window.__dgWatchdogStarted = true

  const previous = describePreviousSession(readJournal())
  if (previous) {
    // Only trust it if that heartbeat is stale: a second open tab keeps beating.
    const journal = readJournal()
    if (Date.now() - (journal?.lastBeat ?? 0) > 5000) warn('journal', previous)
  }
  persist()

  // 1. Uncaught errors, failed resources and unhandled promise rejections.
  window.addEventListener('error', (event) => {
    if (event instanceof ErrorEvent) {
      error('window', event.message || 'Uncaught error', { file: event.filename, line: event.lineno, column: event.colno, stack: event.error?.stack })
    } else if (event.target?.src || event.target?.href) {
      warn('resource', `Failed to load ${event.target.src || event.target.href}`)
    }
  }, true)
  window.addEventListener('unhandledrejection', (event) => {
    error('promise', `Unhandled rejection: ${formatValue(event.reason)}`, { stack: event.reason?.stack })
  })

  // 2. console.error (React logs its own warnings and caught render errors here).
  const originalConsoleError = console.error
  let inside = false
  console.error = (...args) => {
    originalConsoleError.apply(console, args)
    if (inside) return
    inside = true
    try { error('console', args.map(formatValue).join(' ').slice(0, 400)) } finally { inside = false }
  }

  // 3. Main-thread stalls: Long Tasks API (Chromium) + event-loop drift heartbeat.
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.duration >= 400) warn('longtask', `Main thread busy for ${Math.round(entry.duration)} ms`)
      }
    }).observe({ entryTypes: ['longtask'] })
  } catch { /* unsupported browser */ }

  const INTERVAL = 500
  let expected = performance.now() + INTERVAL
  window.setInterval(() => {
    const now = performance.now()
    const lag = now - expected
    expected = now + INTERVAL
    if (document.hidden) return // background tabs are throttled on purpose
    if (lag > 1500) log(lag > 5000 ? 'error' : 'warn', 'event-loop', `Event loop stalled ~${Math.round(lag)} ms (possible infinite or very slow loop)`)
    session.lastBeat = Date.now()
    persist()
  }, INTERVAL)
  document.addEventListener('visibilitychange', () => { expected = performance.now() + INTERVAL })

  // 4. Clean exit marker for the crash journal.
  const markClosed = () => { session.running = false; persist() }
  window.addEventListener('pagehide', markClosed)
  window.addEventListener('beforeunload', markClosed)
}

// ---------------------------------------------------------------- dev tooling
/** window.__watchdog.simulate.* lets you trigger each failure class on purpose (dev only). */
export function installDevTools() {
  if (typeof window === 'undefined') return
  window.__watchdog = {
    getEntries: () => entries,
    clear: clearLog,
    simulate: {
      throwError: () => setTimeout(() => { throw new Error('Simulated uncaught error') }, 0),
      rejectPromise: () => { Promise.reject(new Error('Simulated unhandled rejection')) },
      blockMainThread: (ms = 2500) => { const end = performance.now() + ms; while (performance.now() < end) { /* busy wait */ } },
      runawayLoop: () => {
        const tick = createLoopGuard('simulated-runaway-loop', 50000)
        try { for (;;) tick() } catch (loopError) { error('loop-guard', loopError.message) }
      },
    },
  }
}
export function registerSimulations(extra) {
  if (typeof window !== 'undefined' && window.__watchdog) Object.assign(window.__watchdog.simulate, extra)
}
