import { useState } from 'react'
import { motion } from 'motion/react'
import { ChevronUp, Copy } from 'lucide-react'
import { terraformSample, logSample } from '../data/graph'

const tabs = ['Terraform', 'Validaciones', 'Registro']

function Line({ text }) {
  const parts = text.split(/("[^"]*"|#.*$|\b(?:resource|variable|terraform)\b)/)
  return parts.map((p, i) =>
    p.startsWith('"') ? <span key={i} className="text-emerald-300">{p}</span>
    : p.startsWith('#') ? <span key={i} className="text-[#5f5f6b]">{p}</span>
    : /^(resource|variable|terraform)$/.test(p) ? <span key={i} className="text-violet-300">{p}</span>
    : <span key={i}>{p}</span>)
}

export default function BottomPanel({ open, setOpen, tab, setTab, nodes }) {
  const issues = nodes.filter((n) => n.issues).flatMap((n) => n.issues.map((m) => [n.title, m]))
  return (
    <motion.section animate={{ height: open ? 240 : 36 }} transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
      className="flex shrink-0 flex-col overflow-hidden border-t"
      style={{ background: 'var(--panel)', borderColor: 'var(--line)', backdropFilter: 'blur(14px)' }}>
      <div className="flex h-9 shrink-0 items-center gap-1 px-2">
        {tabs.map((t) => (
          <button key={t} onClick={() => { setTab(t); setOpen(true) }}
            className={`relative rounded-md px-3 py-1 text-[12px] transition-colors ${tab === t && open ? 'text-white' : 'text-[#9a9aa6] hover:text-white'}`}>
            {t}
            {t === 'Validaciones' && <span className="font-code ml-1.5 rounded bg-amber-400/15 px-1 text-[10px] text-amber-300">{issues.length}</span>}
            {tab === t && open && <motion.span layoutId="tab-line" className="absolute inset-x-2 -bottom-[1px] h-[2px] rounded bg-[#8b7cf6]" />}
          </button>
        ))}
        <div className="flex-1" />
        <button aria-label="Copiar" className="rounded-md p-1.5 text-[#9a9aa6] hover:bg-white/10 hover:text-white"><Copy size={14} /></button>
        <button aria-label={open ? 'Contraer panel' : 'Expandir panel'} onClick={() => setOpen(!open)}
          className="rounded-md p-1.5 text-[#9a9aa6] hover:bg-white/10 hover:text-white">
          <ChevronUp size={15} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
        </button>
      </div>

      <div className="font-code min-h-0 flex-1 overflow-auto px-4 pb-3 text-[11.5px] leading-[1.65]">
        {tab === 'Terraform' && terraformSample.split('\n').map((l, i) => (
          <div key={i} className="flex">
            <span className="w-8 shrink-0 select-none pr-3 text-right text-[#3d3d46]">{i + 1}</span>
            <pre className="whitespace-pre text-[#d6d6de]"><Line text={l} /></pre>
          </div>
        ))}
        {tab === 'Validaciones' && issues.map(([who, msg]) => (
          <div key={msg} className="mb-1.5 flex gap-3 font-[Instrument_Sans] text-[12.5px]">
            <span className="w-28 shrink-0 text-amber-300">{who}</span><span className="text-[#c8c8d2]">{msg}</span>
          </div>
        ))}
        {tab === 'Registro' && logSample.map(([t, m]) => (
          <div key={t + m} className="flex gap-3"><span className="text-[#5f5f6b]">{t}</span><span>{m}</span></div>
        ))}
      </div>
    </motion.section>
  )
}
