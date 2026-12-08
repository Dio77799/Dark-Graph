import { AnimatePresence, motion } from 'motion/react'
import { MousePointer2, TriangleAlert } from 'lucide-react'
import { CATEGORIES, PORT_TYPES, STATUS } from '../lib/theme'

export default function Inspector({ node, edges }) {
  return (
    <aside className="w-72 shrink-0 overflow-y-auto border-l"
      style={{ background: 'var(--panel)', borderColor: 'var(--line)', backdropFilter: 'blur(14px)' }}>
      <AnimatePresence mode="wait">
        {!node ? (
          <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center">
            <MousePointer2 size={20} className="text-[#5f5f6b]" />
            <p className="text-[12.5px] leading-relaxed text-[#9a9aa6]">
              Selecciona un nodo para editar sus propiedades y revisar sus conexiones.
            </p>
          </motion.div>
        ) : (
          <motion.div key={node.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }} className="p-4">
            {(() => {
              const cat = CATEGORIES[node.category], Icon = cat.icon, st = STATUS[node.status]
              const linked = (label) => edges.some((e) =>
                (e.from[0] === node.id && e.from[1] === label) || (e.to[0] === node.id && e.to[1] === label))
              return (
                <>
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: `${cat.color}22` }}>
                      <Icon size={16} color={cat.color} />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-[14px] font-semibold">{node.title}</div>
                      <div className="text-[11.5px] text-[#9a9aa6]">{cat.label}</div>
                    </div>
                  </div>

                  <h3 className="mb-2 mt-5 text-[12px] font-semibold text-[#9a9aa6]">Propiedades</h3>
                  <div className="space-y-2">
                    {node.rows.filter((r) => r.value).map((r) => (
                      <label key={r.label} className="block">
                        <span className="mb-1 block text-[11.5px] text-[#9a9aa6]">{r.label}</span>
                        <input defaultValue={r.value}
                          className="font-code w-full rounded-md bg-black/40 px-2.5 py-1.5 text-[11.5px] ring-1 ring-white/10 focus:ring-[#8b7cf6]" />
                      </label>
                    ))}
                  </div>

                  <h3 className="mb-2 mt-5 text-[12px] font-semibold text-[#9a9aa6]">Puertos</h3>
                  <ul className="space-y-1">
                    {node.rows.filter((r) => r.in || r.out).map((r) => {
                      const t = PORT_TYPES[r.in || r.out]
                      return (
                        <li key={r.label} className="flex items-center gap-2 rounded-md bg-white/[0.03] px-2.5 py-1.5 text-[12px]">
                          <span className="h-2 w-2 rounded-full" style={{ background: t.color, boxShadow: `0 0 6px ${t.color}` }} />
                          <span className="flex-1">{r.label}</span>
                          <span className="text-[11px] text-[#5f5f6b]">{r.in ? 'entrada' : 'salida'} · {t.label}</span>
                          <span className={`text-[11px] ${linked(r.label) ? 'text-emerald-400' : 'text-[#5f5f6b]'}`}>
                            {linked(r.label) ? 'conectado' : 'libre'}
                          </span>
                        </li>
                      )
                    })}
                  </ul>

                  <h3 className="mb-2 mt-5 text-[12px] font-semibold text-[#9a9aa6]">Validación</h3>
                  {node.issues ? node.issues.map((m) => (
                    <div key={m} className="flex gap-2 rounded-md bg-amber-400/10 p-2.5 text-[12px] leading-snug text-amber-200">
                      <TriangleAlert size={14} className="mt-0.5 shrink-0" /> {m}
                    </div>
                  )) : (
                    <div className="rounded-md bg-emerald-400/10 p-2.5 text-[12px] text-emerald-300">{st.label}. Sin problemas.</div>
                  )}

                  <p className="font-code mt-5 text-[10.5px] text-[#5f5f6b]">id: {node.id}</p>
                </>
              )
            })()}
          </motion.div>
        )}
      </AnimatePresence>
    </aside>
  )
}
