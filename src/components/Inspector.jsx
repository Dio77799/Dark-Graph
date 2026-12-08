import { AnimatePresence, motion } from 'motion/react'
import { MousePointer2, TriangleAlert } from 'lucide-react'
import { CATEGORIES, PORT_TYPES, STATUS } from '../lib/theme'

export default function Inspector({ node, edges }) {
  return (
    <aside className="h-full w-full overflow-y-auto border-l" style={{ background: 'var(--panel)', borderColor: 'var(--line)', backdropFilter: 'blur(14px)' }}>
      <AnimatePresence mode="wait">
        {!node ? <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center">
          <MousePointer2 size={21} className="text-[#8b7cf6]" />
          <p className="text-[12.5px] leading-relaxed text-[#9a9aa6]">Select a node to edit properties and inspect its connections.</p>
        </motion.div> : <motion.div key={node.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="p-4">
          {(() => {
            const category = CATEGORIES[node.category] || CATEGORIES.logic
            const Icon = category.icon
            const status = STATUS[node.status] || STATUS.ok
            const linked = (label) => edges.some((edge) => (edge.from[0] === node.id && edge.from[1] === label) || (edge.to[0] === node.id && edge.to[1] === label))
            return <>
              <div className="flex items-center gap-2.5"><span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: `${category.color}22` }}><Icon size={16} color={category.color} /></span><div className="min-w-0"><div className="truncate text-[14px] font-semibold">{node.title}</div><div className="text-[11.5px] text-[#9a9aa6]">{category.label}</div></div></div>
              <h3 className="mb-2 mt-5 text-[12px] font-semibold text-[#9a9aa6]">Properties</h3>
              <div className="space-y-2">{(node.rows || []).filter((row) => row.value).map((row) => <label key={row.label} className="block"><span className="mb-1 block text-[11.5px] text-[#9a9aa6]">{row.label}</span><input defaultValue={row.value} className="font-code w-full rounded-md bg-black/40 px-2.5 py-1.5 text-[11.5px] ring-1 ring-white/10 focus:ring-[#8b7cf6]" /></label>)}</div>
              <h3 className="mb-2 mt-5 text-[12px] font-semibold text-[#9a9aa6]">Ports</h3>
              <ul className="space-y-1">{(node.rows || []).filter((row) => row.in || row.out).map((row) => { const type = PORT_TYPES[row.in || row.out] || PORT_TYPES.network; return <li key={row.label} className="flex items-center gap-2 rounded-md bg-white/[0.03] px-2.5 py-1.5 text-[12px]"><span className="h-2 w-2 rounded-full" style={{ background: type.color, boxShadow: `0 0 6px ${type.color}` }} /><span className="flex-1">{row.label}</span><span className="text-[11px] text-[#5f5f6b]">{row.in ? 'input' : 'output'} · {type.label}</span><span className={`text-[11px] ${linked(row.label) ? 'text-emerald-400' : 'text-[#5f5f6b]'}`}>{linked(row.label) ? 'connected' : 'available'}</span></li>})}</ul>
              <h3 className="mb-2 mt-5 text-[12px] font-semibold text-[#9a9aa6]">Validation</h3>
              {node.issues?.length ? node.issues.map((message) => <div key={message} className="mb-2 flex gap-2 rounded-md bg-amber-400/10 p-2.5 text-[12px] leading-snug text-amber-200"><TriangleAlert size={14} className="mt-0.5 shrink-0" />{message}</div>) : <div className="rounded-md bg-emerald-400/10 p-2.5 text-[12px] text-emerald-300">{status.label}. No issues detected.</div>}
              <p className="font-code mt-5 text-[10.5px] text-[#5f5f6b]">id: {node.id}</p>
            </>
          })()}
        </motion.div>}
      </AnimatePresence>
    </aside>
  )
}
