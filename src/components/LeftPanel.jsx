import { useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Search, ChevronRight, Plus } from 'lucide-react'
import { CATEGORIES } from '../lib/theme'
import { catalog } from '../data/graph'

export default function LeftPanel() {
  const [q, setQ] = useState('')
  const [closed, setClosed] = useState({})

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r"
      style={{ background: 'var(--panel)', borderColor: 'var(--line)', backdropFilter: 'blur(14px)' }}>
      <div className="p-3">
        <label className="flex items-center gap-2 rounded-md bg-black/40 px-2.5 py-2 ring-1 ring-white/10 focus-within:ring-[#8b7cf6]">
          <Search size={14} className="text-[#5f5f6b]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar nodo"
            className="w-full bg-transparent text-[12.5px] outline-none placeholder:text-[#5f5f6b]" />
          <kbd className="font-code rounded bg-white/10 px-1.5 text-[10px] text-[#9a9aa6]">⇧A</kbd>
        </label>
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-3">
        {Object.entries(CATEGORIES).map(([key, cat]) => {
          const items = catalog[key].filter((i) => i.toLowerCase().includes(q.toLowerCase()))
          if (!items.length) return null
          const open = q ? true : !closed[key]
          const Icon = cat.icon
          return (
            <div key={key} className="mb-1">
              <button onClick={() => setClosed((c) => ({ ...c, [key]: !c[key] }))}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12.5px] font-medium hover:bg-white/5">
                <ChevronRight size={13} className="text-[#5f5f6b] transition-transform" style={{ transform: open ? 'rotate(90deg)' : 'none' }} />
                <Icon size={14} color={cat.color} />
                <span className="flex-1">{cat.label}</span>
                <span className="font-code text-[10.5px] text-[#5f5f6b]">{items.length}</span>
              </button>
              <AnimatePresence initial={false}>
                {open && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.18 }} className="overflow-hidden">
                    {items.map((name) => (
                      <div key={name} draggable
                        className="group ml-[22px] flex cursor-grab items-center gap-2 rounded-md border-l-2 py-1.5 pl-3 pr-2 text-[12px] text-[#b8b8c2] hover:bg-white/5 hover:text-white"
                        style={{ borderColor: `${cat.color}55` }}>
                        <span className="flex-1">{name}</span>
                        <Plus size={13} className="opacity-0 transition-opacity group-hover:opacity-100" style={{ color: cat.color }} />
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )
        })}
      </div>
    </aside>
  )
}
