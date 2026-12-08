import { useEffect, useRef, useState } from 'react'
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react'
import NodeCard from './NodeCard'
import Cables from './Cables'
import MiniMap from './MiniMap'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

export default function Canvas({ nodes, edges, selectedId, onSelect, onMove, view, setView }) {
  const ref = useRef(null)
  const drag = useRef(null)
  const [size, setSize] = useState({ w: 900, h: 600 })

  useEffect(() => {
    const el = ref.current
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    const onWheel = (e) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      const mx = e.clientX - r.left, my = e.clientY - r.top
      setView((v) => {
        const k = clamp(v.k * (e.deltaY < 0 ? 1.1 : 0.9), 0.3, 2)
        return { k, x: mx - (mx - v.x) * (k / v.k), y: my - (my - v.y) * (k / v.k) }
      })
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => { ro.disconnect(); el.removeEventListener('wheel', onWheel) }
  }, [setView])

  const zoom = (f) => setView((v) => {
    const k = clamp(v.k * f, 0.3, 2), cx = size.w / 2, cy = size.h / 2
    return { k, x: cx - (cx - v.x) * (k / v.k), y: cy - (cy - v.y) * (k / v.k) }
  })

  const down = (e) => {
    drag.current = { type: 'pan', sx: e.clientX, sy: e.clientY, ox: view.x, oy: view.y }
    ref.current.setPointerCapture(e.pointerId)
    onSelect(null)
  }
  const nodeDown = (e, n) => {
    e.stopPropagation()
    onSelect(n.id)
    drag.current = { type: 'node', id: n.id, sx: e.clientX, sy: e.clientY, ox: n.x, oy: n.y }
    ref.current.setPointerCapture(e.pointerId)
  }
  const move = (e) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.sx, dy = e.clientY - d.sy
    if (d.type === 'pan') setView((v) => ({ ...v, x: d.ox + dx, y: d.oy + dy }))
    else onMove(d.id, d.ox + dx / view.k, d.oy + dy / view.k)
  }

  const connected = new Set(edges.flatMap((e) => [`${e.from[0]}:${e.from[1]}`, `${e.to[0]}:${e.to[1]}`]))
  const gap = 24 * view.k

  return (
    <div ref={ref} className="relative h-full w-full cursor-default overflow-hidden"
      onPointerDown={down} onPointerMove={move} onPointerUp={() => (drag.current = null)}>
      <div className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.13) 1px, transparent 1.2px)',
          backgroundSize: `${gap}px ${gap}px`,
          backgroundPosition: `${view.x}px ${view.y}px`,
        }} />
      <div className="absolute left-0 top-0 origin-top-left"
        style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}>
        <Cables nodes={nodes} edges={edges} selectedId={selectedId} />
        {nodes.map((n, i) => (
          <NodeCard key={n.id} node={n} index={i} selected={n.id === selectedId}
            connected={connected} onPointerDown={(e) => nodeDown(e, n)} />
        ))}
      </div>

      <div className="absolute bottom-4 left-4 flex overflow-hidden rounded-lg bg-black/55 backdrop-blur"
        style={{ boxShadow: '0 0 0 1px rgba(255,255,255,0.08)' }}
        onPointerDown={(e) => e.stopPropagation()}>
        <button aria-label="Alejar" onClick={() => zoom(0.85)} className="p-2 text-[#9a9aa6] hover:bg-white/10 hover:text-white"><ZoomOut size={15} /></button>
        <span className="font-code flex w-12 items-center justify-center text-[11px] text-[#9a9aa6]">{Math.round(view.k * 100)}%</span>
        <button aria-label="Acercar" onClick={() => zoom(1.18)} className="p-2 text-[#9a9aa6] hover:bg-white/10 hover:text-white"><ZoomIn size={15} /></button>
        <button aria-label="Restablecer vista" onClick={() => setView({ x: 30, y: 20, k: 0.9 })} className="border-l border-white/10 p-2 text-[#9a9aa6] hover:bg-white/10 hover:text-white"><Maximize2 size={15} /></button>
      </div>

      <MiniMap nodes={nodes} view={view} size={size} />
    </div>
  )
}
