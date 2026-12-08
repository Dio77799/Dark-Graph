import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Bot, RefreshCw, ShieldAlert, Sparkles, X } from 'lucide-react'

/** Lightweight local review that re-checks the graph every 15 seconds. */
export default function ArchitectureAssistant({ nodes, edges, onOpenSecurity, onClose }) {
  const [index, setIndex] = useState(0)
  const [lastChecked, setLastChecked] = useState(new Date())

  const findings = []
  const publishedPorts = nodes.filter((node) => node.category === 'container').flatMap((node) => node.rows.filter((row) => row.label.toLowerCase().includes('port') && row.value).map((row) => ({ node, value: row.value })))
  const databases = nodes.filter((node) => node.category === 'database')
  const firewalls = nodes.filter((node) => node.title.toLowerCase().includes('firewall') || node.category === 'security' && node.rows.some((row) => row.out === 'rule'))
  const secrets = nodes.filter((node) => node.category === 'security' && node.title.toLowerCase().includes('secret'))

  if (publishedPorts.some(({ value }) => /0\.0\.0\.0|\*/.test(value))) findings.push({ title: 'A port may be exposed to every network interface.', suggestion: 'Bind public ports deliberately and place internal services on a private network.' })
  if (databases.length && !firewalls.length) findings.push({ title: 'Database access has no firewall rule node.', suggestion: 'Add an allow rule from the application tier only; keep database ports private.' })
  if (databases.length && !secrets.length) findings.push({ title: 'No secret node is connected to database credentials.', suggestion: 'Use a secret manager or runtime secret injection instead of plaintext environment values.' })
  if (nodes.some((node) => node.category === 'container' && !node.rows.some((row) => /memory|cpu|limit/i.test(row.label)))) findings.push({ title: 'A container has no resource limits.', suggestion: 'Set memory and CPU limits to reduce noisy-neighbor and denial-of-service risk.' })
  if (!findings.length) findings.push({ title: 'No obvious high-priority issue detected.', suggestion: 'Keep reviewing network exposure, secrets, backups, resource limits, and image provenance.' })

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % findings.length)
      setLastChecked(new Date())
    }, 15000)
    return () => window.clearInterval(timer)
  }, [nodes, edges, findings.length])

  const finding = findings[index % findings.length]
  return (
    <aside className="absolute bottom-12 left-3 z-30 w-[min(380px,calc(100%-24px))] rounded-xl border border-violet-300/20 bg-[#101014]/95 p-3 shadow-xl backdrop-blur">
      <div className="flex items-center gap-2">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-violet-400/15 text-violet-200"><Bot size={15} /></span>
        <div className="min-w-0 flex-1"><p className="text-xs font-semibold text-white">Architecture assistant</p><p className="text-[10px] text-[#858591]">Local graph review · checks every 15 sec</p></div>
        <RefreshCw size={13} className="text-violet-200" aria-label="Refreshes automatically" />
        <button type="button" onClick={onClose} aria-label="Close assistant" title="Close assistant" className="grid h-7 w-7 cursor-pointer place-items-center rounded-md text-[#9999a5] hover:bg-white/10 hover:text-white"><X size={15} /></button>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={index + finding.title} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="mt-2.5 flex gap-2">
          <ShieldAlert size={15} className="mt-0.5 shrink-0 text-amber-300" />
          <div><p className="text-xs font-medium text-amber-100">{finding.title}</p><p className="mt-1 text-[11px] leading-relaxed text-[#b7b7c2]">{finding.suggestion}</p></div>
        </motion.div>
      </AnimatePresence>
      <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-2">
        <span className="text-[10px] text-[#777783]">Updated {lastChecked.toLocaleTimeString()}</span>
        <button onClick={onOpenSecurity} className="flex items-center gap-1 text-[10px] font-semibold text-violet-200 hover:text-white"><Sparkles size={12} /> Open security review</button>
      </div>
    </aside>
  )
}
