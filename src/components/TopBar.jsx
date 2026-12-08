import { motion } from 'motion/react'
import { Undo2, Redo2, ShieldCheck, FileCode2, TriangleAlert, Github, Settings2, Search } from 'lucide-react'
import BrandIcon from './BrandIcon'

const ghost = 'rounded-md p-1.5 text-[#9a9aa6] transition-colors hover:bg-white/10 hover:text-white'

export default function TopBar({ warnings, errors, onExport, onNavigate, onUndo, onRedo, canUndo, canRedo }) {
  return (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b px-3" style={{ background: 'var(--panel)', borderColor: 'var(--line)', backdropFilter: 'blur(14px)' }}>
      <BrandIcon size={32} />
      <span className="whitespace-nowrap text-[13px] font-semibold tracking-tight">Dark Graph</span>
      <span className="mx-1 h-4 w-px bg-white/10" />
      <span className="hidden text-[12px] text-[#9a9aa6] sm:inline">Docker architecture workspace</span>

      <div className="ml-2 flex items-center gap-1">
        <button aria-label="Undo" title="Undo (Ctrl+Z)" onClick={onUndo} disabled={!canUndo} className={`${ghost} disabled:cursor-not-allowed disabled:opacity-30`}><Undo2 size={15} /></button>
        <button aria-label="Redo" title="Redo (Ctrl+Y or Ctrl+Shift+Z)" onClick={onRedo} disabled={!canRedo} className={`${ghost} disabled:cursor-not-allowed disabled:opacity-30`}><Redo2 size={15} /></button>
      </div>
      <div className="flex-1" />

      <button onClick={() => onNavigate("integrations")} className="hidden items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] text-[#c8c8d2] ring-1 ring-white/10 hover:bg-white/10 md:flex"><Github size={14} /> Integrations</button>
      <button onClick={() => onNavigate("security")} className="hidden items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] text-[#c8c8d2] ring-1 ring-white/10 hover:bg-white/10 sm:flex"><Settings2 size={14} /> Security</button>
      <button onClick={() => onNavigate("assistant")} className="hidden items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] text-[#c8c8d2] ring-1 ring-white/10 hover:bg-white/10 lg:flex"><Search size={14} /> AI Review</button>
      <div className="flex items-center gap-1 rounded-full bg-amber-400/10 px-2.5 py-1 text-[11px] text-amber-300"><TriangleAlert size={12} />{warnings} warnings · {errors} errors</div>
      <button onClick={() => onNavigate("security")} className="hidden items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] text-[#d6d6de] ring-1 ring-white/10 transition-colors hover:bg-white/10 sm:flex"><ShieldCheck size={14} /> Review</button>
      <motion.button whileHover={{ y: -1 }} whileTap={{ scale: 0.97 }} onClick={onExport} className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-semibold text-white" style={{ background: 'linear-gradient(135deg,#8b7cf6,#6d5ce0)', boxShadow: '0 4px 18px #6d5ce055' }}><FileCode2 size={14} /> Export Terraform</motion.button>
    </header>
  )
}
