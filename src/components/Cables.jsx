import { motion } from 'motion/react'
import { PORT_TYPES } from '../lib/theme'
import { portPos, cablePath } from '../lib/layout'

export default function Cables({ nodes, edges, selectedId }) {
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]))
  return (
    <svg className="pointer-events-none absolute left-0 top-0 overflow-visible" width="1" height="1">
      {edges.map((e, i) => {
        const a = byId[e.from?.[0]], b = byId[e.to?.[0]]
        const outRow = a?.rows?.find((r) => r.label === e.from[1])
        const inRow = b?.rows?.find((r) => r.label === e.to[1])
        // A broken connection must never take the canvas down: skip it (the watchdog validator reports it).
        if (!outRow?.out || !inRow?.in) return null
        const color = PORT_TYPES[outRow.out]?.color ?? '#a78bfa'
        const d = cablePath(portPos(a, e.from[1], 'out'), portPos(b, e.to[1], 'in'))
        const active = !selectedId || e.from[0] === selectedId || e.to[0] === selectedId
        return (
          <g key={e.id} opacity={active ? 1 : 0.22} style={{ transition: 'opacity .2s' }}>
            <motion.path
              d={d} fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round"
              style={{ filter: `drop-shadow(0 0 5px ${color}66)` }}
              initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
              transition={{ delay: 0.5 + i * 0.07, duration: 0.7, ease: 'easeOut' }}
            />
            <path d={d} fill="none" stroke="#fff" strokeOpacity={0.55} strokeWidth={1.4}
              strokeLinecap="round" strokeDasharray="2 14" className="cable-flow" />
          </g>
        )
      })}
    </svg>
  )
}
