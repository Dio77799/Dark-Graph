import { CATEGORIES } from '../lib/theme'
import { nodeHeight } from '../lib/layout'

const W = 168, H = 108

export default function MiniMap({ nodes, view, size }) {
  // Math.min()/Math.max() of an empty list give +-Infinity and turn every SVG attribute into NaN.
  if (!nodes.length) return null
  const pad = 60
  const x0 = Math.min(...nodes.map((n) => n.x)) - pad
  const y0 = Math.min(...nodes.map((n) => n.y)) - pad
  const x1 = Math.max(...nodes.map((n) => n.x + n.w)) + pad
  const y1 = Math.max(...nodes.map((n) => n.y + nodeHeight(n))) + pad
  const s = Math.min(W / (x1 - x0), H / (y1 - y0))
  const vp = { x: -view.x / view.k, y: -view.y / view.k, w: size.w / view.k, h: size.h / view.k }

  return (
    <div className="absolute bottom-4 right-4 overflow-hidden rounded-lg bg-black/55 backdrop-blur"
      style={{ width: W, height: H, boxShadow: '0 0 0 1px rgba(255,255,255,0.08)' }}>
      <svg width={W} height={H}>
        {nodes.map((n) => (
          <rect key={n.id} x={(n.x - x0) * s} y={(n.y - y0) * s} width={n.w * s} height={nodeHeight(n) * s}
            rx={2} fill={(CATEGORIES[n.category] ?? CATEGORIES.logic).color} fillOpacity={0.55} />
        ))}
        <rect x={(vp.x - x0) * s} y={(vp.y - y0) * s} width={vp.w * s} height={vp.h * s}
          fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.45)" strokeWidth={1} />
      </svg>
    </div>
  )
}
