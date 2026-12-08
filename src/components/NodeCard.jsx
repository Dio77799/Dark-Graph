import { motion } from 'motion/react'
import { CATEGORIES, PORT_TYPES, STATUS } from '../lib/theme'
import { HEADER, ROW, PAD } from '../lib/layout'

function Port({ node, row, side, direction, connected, onPointerDown }) {
  const type = direction === 'in' ? row.in : row.out
  const color = PORT_TYPES[type]?.color || '#a78bfa'
  return (
    <button
      type="button"
      aria-label={`${direction === 'out' ? 'Output' : 'Input'} port ${row.label} on ${node.title}`}
      title={`Drag from ${row.label} ${direction === 'out' ? 'output' : 'input'} to a matching port`}
      data-port-node={node.id}
      data-port-label={row.label}
      data-port-direction={direction}
      data-port-type={type}
      onPointerDown={(event) => {
        event.stopPropagation()
        onPointerDown?.(event, node, row.label, direction, type)
      }}
      onClick={(event) => event.stopPropagation()}
      className="absolute top-1/2 z-10 h-4 w-4 -translate-y-1/2 cursor-pointer rounded-full border-0 bg-transparent p-0 outline-none focus-visible:ring-2 focus-visible:ring-white"
      style={{ [side]: -8 }}
    >
      <span className="absolute inset-[3px] rounded-full transition-transform hover:scale-150" style={{ background: connected ? color : '#0d0d10', boxShadow: `0 0 0 2px ${color}${connected ? '' : 'aa'}, 0 0 10px ${color}55` }} />
    </button>
  )
}

export default function NodeCard({ node, index, selected, connected, onPointerDown, onPortPointerDown, onFirewallRule, onContainerPort }) {
  const category = CATEGORIES[node.category] || CATEGORIES.logic
  const Icon = category.icon
  const status = STATUS[node.status] || STATUS.ok
  const isFirewall = node.category === 'security' && node.title.toLowerCase().includes('firewall')
  const isContainer = node.category === 'container'

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 + index * 0.06, duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
      data-node-card
      onPointerDown={onPointerDown}
      className={`absolute select-none rounded-[10px] ${isFirewall ? 'border border-rose-300/25' : ''} cursor-default`}
      style={{ left: node.x, top: node.y, width: isFirewall ? Math.min(node.w, 190) : node.w, background: 'rgba(17,17,20,0.96)', boxShadow: selected ? `0 0 0 1.5px ${category.color}, 0 12px 40px ${category.color}33` : '0 0 0 1px rgba(255,255,255,0.08), 0 10px 30px rgba(0,0,0,0.55)' }}
    >
      <div className="flex items-center gap-2 rounded-t-[10px] px-3" style={{ height: HEADER, background: `linear-gradient(90deg, ${category.color}30, ${category.color}0d)` }}>
        <Icon size={13} color={category.color} strokeWidth={2.2} />
        <span className="flex-1 truncate text-[12px] font-semibold tracking-tight">{node.title}</span>
        <span title={status.label} className="h-[7px] w-[7px] rounded-full" style={{ background: status.color, boxShadow: `0 0 8px ${status.color}` }} />
      </div>
      <div style={{ padding: `${PAD}px 0` }}>
        {(node.rows || []).map((row) => <div key={row.label} className="relative flex items-center justify-between px-3 text-[11px]" style={{ height: ROW }}>
          {row.in && <Port node={node} row={row} side="left" direction="in" connected={connected.has(`${node.id}:${row.label}`)} onPointerDown={onPortPointerDown} />}
          {row.out && <Port node={node} row={row} side="right" direction="out" connected={connected.has(`${node.id}:${row.label}`)} onPointerDown={onPortPointerDown} />}
          <span className="truncate text-[#9a9aa6]">{row.label}</span>
          {row.value && <span className="font-code ml-2 truncate rounded bg-white/[0.05] px-1.5 py-[1px] text-[10.5px] text-[#d6d6de]">{row.value}</span>}
        </div>)}
      </div>

      {(isFirewall || isContainer) && <div className="flex flex-col gap-1.5 border-t border-white/10 px-2.5 py-2">
        {isFirewall && <>
          <button type="button" onPointerDown={(event) => event.stopPropagation()} onClick={() => onFirewallRule?.(node.id, 'allow')} className="flex cursor-pointer items-center gap-1.5 rounded-md bg-emerald-400/10 px-2 py-1.5 text-left text-[10px] font-semibold text-emerald-200 hover:bg-emerald-400/20">＋ Allow port</button>
          <button type="button" onPointerDown={(event) => event.stopPropagation()} onClick={() => onFirewallRule?.(node.id, 'deny')} className="flex cursor-pointer items-center gap-1.5 rounded-md bg-rose-400/10 px-2 py-1.5 text-left text-[10px] font-semibold text-rose-200 hover:bg-rose-400/20">＋ Deny port</button>
        </>}
        {isContainer && <button type="button" onPointerDown={(event) => event.stopPropagation()} onClick={() => onContainerPort?.(node.id)} className="flex cursor-pointer items-center gap-1.5 rounded-md bg-blue-400/10 px-2 py-1.5 text-left text-[10px] font-semibold text-blue-200 hover:bg-blue-400/20">＋ Add port output</button>}
      </div>}
    </motion.div>
  )
}
