import { useSyncExternalStore } from 'react'
import { getSnapshot, subscribe } from './watchdog.js'

/** Live watchdog log: { entries, counts: { info, warn, error } }. */
export const useWatchdogLog = () => useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
