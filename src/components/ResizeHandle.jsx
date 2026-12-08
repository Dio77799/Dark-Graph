import { useRef } from 'react'
import { GripVertical, GripHorizontal } from 'lucide-react'

/** Pointer-captured splitter that reports incremental pixel deltas. */
export default function ResizeHandle({ axis = 'x', onResize, label }) {
  const start = useRef(null)
  const vertical = axis === 'x'
  const Icon = vertical ? GripVertical : GripHorizontal

  const onPointerDown = (event) => {
    if (event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    start.current = vertical ? event.clientX : event.clientY
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const onPointerMove = (event) => {
    if (start.current === null || (event.buttons & 1) !== 1) return
    const current = vertical ? event.clientX : event.clientY
    const delta = current - start.current
    start.current = current
    onResize(delta)
  }
  const onPointerUp = (event) => {
    start.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
  }

  return <div role="separator" aria-label={label} aria-orientation={vertical ? "vertical" : "horizontal"} aria-valuemin={vertical ? 200 : 36} aria-valuemax={vertical ? 440 : 560} tabIndex={0} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onKeyDown={(event) => {
    const delta = event.shiftKey ? 32 : 12
    if (vertical && event.key === "ArrowRight") onResize(delta)
    else if (vertical && event.key === "ArrowLeft") onResize(-delta)
    else if (!vertical && event.key === "ArrowUp") onResize(delta)
    else if (!vertical && event.key === "ArrowDown") onResize(-delta)
    else return
    event.preventDefault()
  }} className={vertical ? "group relative z-20 flex w-2 shrink-0 cursor-col-resize touch-none items-center justify-center hover:bg-violet-400/10" : "group relative z-20 flex h-2 shrink-0 cursor-row-resize touch-none items-center justify-center hover:bg-violet-400/10"} title="Drag to resize; double-click to reset">
    <span className={vertical ? "absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-white/10 group-hover:bg-violet-400" : "absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-white/10 group-hover:bg-violet-400"} />
    <Icon size={vertical ? 12 : 18} className="relative rounded bg-[#18181d] text-[#777783] group-hover:text-violet-200" />
  </div>
}
