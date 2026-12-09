import { Component } from 'react'
import { TriangleAlert } from 'lucide-react'
import { error as logError } from '../lib/watchdog/watchdog'

/**
 * Keeps a render crash from blanking the whole app. Logs to the watchdog and offers recovery.
 * `resetKey` changes (e.g. the graph after an undo) clear the error automatically.
 */
export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    logError('react', `${error.name}: ${error.message}`, { stack: error.stack, componentStack: info?.componentStack })
  }

  componentDidUpdate(previous) {
    if (this.state.error && previous.resetKey !== this.props.resetKey) this.clear()
  }

  clear = () => {
    this.props.onReset?.()
    this.setState({ error: null })
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    const { label = 'this area', onUndo, fullPage = false } = this.props
    const button = 'cursor-pointer rounded-md px-3 py-1.5 text-[12px] font-semibold ring-1 ring-white/10 hover:bg-white/10'
    return (
      <div role="alert" className={`${fullPage ? 'fixed inset-0' : 'absolute inset-0'} z-50 grid place-items-center bg-[#0a0a0b]/95 p-6`}>
        <div className="w-full max-w-md rounded-xl border border-rose-300/25 bg-[#141419] p-5 shadow-2xl">
          <div className="flex items-center gap-2 text-rose-300"><TriangleAlert size={16} /><h2 className="text-sm font-semibold">Something broke in {label}</h2></div>
          <p className="font-code mt-3 break-words rounded-md bg-black/40 p-2.5 text-[11px] text-[#d6d6de]">{error.name}: {error.message}</p>
          <p className="mt-2 text-[11px] text-[#9a9aa6]">The error was recorded in the Activity tab. Your graph data is untouched.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={this.clear} className={`${button} text-white`}>Retry</button>
            {onUndo && <button onClick={() => { onUndo(); this.clear() }} className={`${button} text-violet-200`}>Undo last change</button>}
            {fullPage && <button onClick={() => window.location.reload()} className={`${button} text-[#c8c8d2]`}>Reload page</button>}
          </div>
        </div>
      </div>
    )
  }
}
