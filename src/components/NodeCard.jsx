import { motion } from 'motion/react'
import { CATEGORIES, PORT_TYPES, STATUS } from '../lib/theme'
import { HEADER, ROW, PAD } from '../lib/layout'

function Port({ type, side, connected }) {
  const c = PORT_TYPES[type].color
  return (
    <span
      title={PORT_TYPES[type].label}
      className="absolute top-1/2 h-[11px] w-[11px] -translate-y-1/2 rounded-full transition-transform hover:scale-125"
      style={{
        [side]: -5.5,
        background: connected ? c : '#0d0d10',
        boxShadow: `0 0 0 2px ${c}${connected ? '' : 'aa'}, 0 0 10px ${c}55`,
      }}
    />
  )
}

export default function NodeCard({ node, index, selected, connected, onPointerDown }) {
  const cat = CATEGORIES[node.category]
  const Icon = cat.icon
  const st = STATUS[node.status]

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 + index * 0.06, duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
      onPointerDown={onPointerDown}
      className="absolute cursor-grab select-none rounded-[10px] active:cursor-grabbing"
      style={{
        left: node.x,
        top: node.y,
        width: node.w,
        background: 'rgba(17,17,20,0.94)',
        boxShadow: selected
          ? `0 0 0 1.5px ${cat.color}, 0 12px 40px ${cat.color}33`
          : '0 0 0 1px rgba(255,255,255,0.08), 0 10px 30px rgba(0,0,0,0.55)',
      }}
    >
      <div
        className="flex items-center gap-2 rounded-t-[10px] px-3"
        style={{ height: HEADER, background: `linear-gradient(90deg, ${cat.color}30, ${cat.color}0d)` }}
      >
        <Icon size={13} color={cat.color} strokeWidth={2.2} />
        <span className="flex-1 truncate text-[12px] font-semibold tracking-tight">{node.title}</span>
        <span
          title={st.label}
          className="h-[7px] w-[7px] rounded-full"
          style={{ background: st.color, boxShadow: `0 0 8px ${st.color}` }}
        />
      </div>

      <div style={{ padding: `${PAD}px 0` }}>
        {node.rows.map((r) => (
          <div
            key={r.label}
            className="relative flex items-center justify-between px-3 text-[11px]"
            style={{ height: ROW }}
          >
            {r.in && <Port type={r.in} side="left" connected={connected.has(`${node.id}:${r.label}`)} />}
            {r.out && <Port type={r.out} side="right" connected={connected.has(`${node.id}:${r.label}`)} />}
            <span className="text-[#9a9aa6]">{r.label}</span>
            {r.value && (
              <span className="font-code rounded bg-white/[0.05] px-1.5 py-[1px] text-[10.5px] text-[#d6d6de]">
                {r.value}
              </span>
            )}
          </div>
        ))}
      </div>
    </motion.div>
  )
}
