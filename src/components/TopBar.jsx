import { motion } from 'motion/react'
import { Undo2, Redo2, ShieldCheck, FileCode2, TriangleAlert } from 'lucide-react'

function Glyph() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
      <path d="M6 7 C13 7 11 17 18 17" stroke="#8b7cf6" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="6" cy="7" r="3" fill="#0a0a0b" stroke="#22d3ee" strokeWidth="1.8" />
      <circle cx="18" cy="17" r="3" fill="#0a0a0b" stroke="#fbbf24" strokeWidth="1.8" />
    </svg>
  )
}

const ghost = 'rounded-md p-1.5 text-[#9a9aa6] transition-colors hover:bg-white/10 hover:text-white'

export default function TopBar({ warnings, errors, onExport }) {
  return (
    <header className="flex h-12 items-center gap-3 border-b px-4"
      style={{ background: 'var(--panel)', borderColor: 'var(--line)', backdropFilter: 'blur(14px)' }}>
      <Glyph />
      <span className="text-[13px] font-semibold tracking-tight">Terraform Visual Designer</span>
      <span className="mx-1 h-4 w-px bg-white/10" />
      <span className="text-[12.5px] text-[#9a9aa6]">backend-demo</span>
      <span className="font-code text-[10.5px] text-[#5f5f6b]">guardado</span>

      <div className="ml-4 flex items-center">
        <button aria-label="Deshacer" className={ghost}><Undo2 size={15} /></button>
        <button aria-label="Rehacer" className={ghost}><Redo2 size={15} /></button>
      </div>

      <div className="flex-1" />

      <div className="flex items-center gap-1.5 rounded-full bg-amber-400/10 px-2.5 py-1 text-[11.5px] text-amber-300">
        <TriangleAlert size={12} />
        {warnings} advertencias · {errors} errores
      </div>
      <button className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] text-[#d6d6de] ring-1 ring-white/10 transition-colors hover:bg-white/10">
        <ShieldCheck size={14} /> Validar
      </button>
      <motion.button whileHover={{ y: -1 }} whileTap={{ scale: 0.97 }} onClick={onExport}
        className="flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-[12.5px] font-semibold text-white"
        style={{ background: 'linear-gradient(135deg,#8b7cf6,#6d5ce0)', boxShadow: '0 4px 18px #6d5ce055' }}>
        <FileCode2 size={14} /> Exportar a Terraform
      </motion.button>
    </header>
  )
}
