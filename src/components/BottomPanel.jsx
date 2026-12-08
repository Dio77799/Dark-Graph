import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { ChevronUp, Copy, GripHorizontal } from 'lucide-react'
import { terraformSample, logSample } from '../data/graph'

const tabs = ['Terraform', 'Security', 'Activity']
const MIN_HEIGHT = 36
const MAX_HEIGHT = 560

function Line({ text }) {
  const parts = text.split(/("[^"]*"|#.*$|\b(?:resource|variable|terraform)\b)/)
  return parts.map((part, index) => part.startsWith('"')
    ? <span key={index} className="text-emerald-300">{part}</span>
    : part.startsWith('#')
      ? <span key={index} className="text-[#5f5f6b]">{part}</span>
      : /^(resource|variable|terraform)$/.test(part)
        ? <span key={index} className="text-violet-300">{part}</span>
        : <span key={index}>{part}</span>)
}

export default function BottomPanel({ height, setHeight, tab, setTab, nodes, issues }) {
  const [dragStart, setDragStart] = useState(null)
  const [copied, setCopied] = useState(false)
  const open = height > MIN_HEIGHT + 4

  useEffect(() => {
    if (dragStart === null) return undefined
    const move = (event) => setHeight(Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, dragStart.height - (event.clientY - dragStart.y))))
    const up = () => setDragStart(null)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up, { once: true })
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
  }, [dragStart, setHeight])

  const resize = (event) => {
    event.preventDefault()
    setDragStart({ y: event.clientY, height })
  }

  const copyCode = async () => {
    await navigator.clipboard?.writeText(terraformSample)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1400)
  }

  return (
    <section className="relative flex shrink-0 flex-col overflow-hidden border-t" style={{ height, background: 'var(--panel)', borderColor: 'var(--line)', backdropFilter: 'blur(14px)' }}>
      <button aria-label="Drag to resize code and review panel" title="Drag to resize" onPointerDown={resize} className="group absolute inset-x-0 top-0 z-10 flex h-2 cursor-row-resize touch-none items-center justify-center bg-transparent hover:bg-violet-400/10">
        <GripHorizontal size={16} className="rounded bg-[#18181d] text-[#777783] group-hover:text-violet-200" />
      </button>
      <div className="flex h-9 shrink-0 items-center gap-1 px-2 pt-1">
        {tabs.map((item) => <button key={item} onClick={() => setTab(item)} className={`relative rounded-md px-3 py-1 text-[12px] transition-colors ${tab === item && open ? 'text-white' : 'text-[#9a9aa6] hover:text-white'}`}>
          {item}{item === 'Security' && <span className="font-code ml-1.5 rounded bg-amber-400/15 px-1 text-[10px] text-amber-300">{issues.length}</span>}
          {tab === item && open && <motion.span layoutId="tab-line" className="absolute inset-x-2 -bottom-[1px] h-[2px] rounded bg-[#8b7cf6]" />}
        </button>)}
        <div className="flex-1" />
        <button aria-label={copied ? 'Copied' : 'Copy Terraform'} onClick={copyCode} className="rounded-md p-1.5 text-[#9a9aa6] hover:bg-white/10 hover:text-white"><Copy size={14} /><span className="sr-only">{copied ? 'Copied' : 'Copy'}</span></button>
        <button aria-label={open ? 'Collapse panel' : 'Expand panel'} onClick={() => setHeight(open ? MIN_HEIGHT : 260)} className="rounded-md p-1.5 text-[#9a9aa6] hover:bg-white/10 hover:text-white"><ChevronUp size={15} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} /></button>
      </div>
      {open && <div className="font-code min-h-0 flex-1 overflow-auto px-4 pb-3 pt-1 text-[11.5px] leading-[1.65]">
        {tab === 'Terraform' && terraformSample.split('\n').map((line, index) => <div key={index} className="flex"><span className="w-8 shrink-0 select-none pr-3 text-right text-[#3d3d46]">{index + 1}</span><pre className="whitespace-pre text-[#d6d6de]"><Line text={line} /></pre></div>)}
        {tab === 'Security' && (issues.length ? issues.map((issue) => <div key={`${issue.node}-${issue.title}`} className="mb-2 rounded-md bg-amber-400/10 p-2.5 font-sans text-[12px] text-amber-100"><b>{issue.severity.toUpperCase()} · {issue.node}</b><p className="mt-1">{issue.title}</p><p className="mt-1 text-amber-100/70">{issue.suggestion}</p></div>) : <p className="font-sans text-emerald-300">No architecture or security findings in the current graph.</p>)}
        {tab === 'Activity' && logSample.map(([time, message]) => <div key={time + message} className="flex gap-3"><span className="text-[#5f5f6b]">{time}</span><span>{message}</span></div>)}
      </div>}
    </section>
  )
}
