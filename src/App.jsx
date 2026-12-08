import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Plus, ShieldCheck, Bot, X } from 'lucide-react'
import TopBar from './components/TopBar'
import LeftPanel from './components/LeftPanel'
import Canvas from './components/Canvas'
import Inspector from './components/Inspector'
import BottomPanel from './components/BottomPanel'
import ResizeHandle from './components/ResizeHandle'
import ArchitectureAssistant from './components/ArchitectureAssistant'
import { initialNodes, initialEdges } from './data/graph'
import { useGraphHistory } from './lib/useGraphHistory'
import bg from './assets/bg.png'

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

export default function App() {
  const { graph, canUndo, canRedo, commit, beginTransaction, commitTransaction, replacePresent, undo, redo } = useGraphHistory(initialNodes, initialEdges)
  const { nodes, edges } = graph
  const nodesRef = useRef(nodes)
  const edgesRef = useRef(edges)
  const moveBeforeSnapshot = useRef(null)
  const [selectedId, setSelectedId] = useState(null)
  const [selectedIds, setSelectedIds] = useState([])
  const [view, setView] = useState({ x: 30, y: 20, k: 0.9 })
  const [bottomHeight, setBottomHeight] = useState(260)
  const [leftWidth, setLeftWidth] = useState(264)
  const [rightWidth, setRightWidth] = useState(288)
  const [activePanel, setActivePanel] = useState(null)
  const [assistantOpen, setAssistantOpen] = useState(false)
  const [draggedNode, setDraggedNode] = useState(null)
  const [bottomTab, setBottomTab] = useState('Terraform')

  // Refs mirror the reducer graph so pointer frames and keyboard actions never use stale arrays.
  useEffect(() => { nodesRef.current = nodes }, [nodes])
  useEffect(() => { edgesRef.current = edges }, [edges])

  const commitGraph = useCallback((nextNodes, nextEdges = edgesRef.current) => {
    moveBeforeSnapshot.current = null
    nodesRef.current = nextNodes
    edgesRef.current = nextEdges
    commit(nextNodes, nextEdges)
  }, [commit])

  const performUndo = useCallback(() => {
    moveBeforeSnapshot.current = null
    undo()
  }, [undo])

  const performRedo = useCallback(() => {
    moveBeforeSnapshot.current = null
    redo()
  }, [redo])

  useEffect(() => {
    const onKeyDown = (event) => {
      if (!(event.ctrlKey || event.metaKey)) return
      const target = event.target
      if (target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return
      const key = event.key.toLowerCase()
      if (key === 'z' && event.shiftKey) {
        event.preventDefault()
        performRedo()
      } else if (key === 'z') {
        event.preventDefault()
        performUndo()
      } else if (key === 'y') {
        event.preventDefault()
        performRedo()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [performRedo, performUndo])

  const selectMany = useCallback((ids) => {
    setSelectedIds(ids)
    setSelectedId(ids.at(-1) ?? null)
  }, [])

  const deleteNodes = useCallback((ids) => {
    const removed = new Set(ids)
    const nextNodes = nodesRef.current.filter((node) => !removed.has(node.id))
    const nextEdges = edgesRef.current.filter((edge) => !removed.has(edge.from[0]) && !removed.has(edge.to[0]))
    commitGraph(nextNodes, nextEdges)
    setSelectedIds((current) => current.filter((id) => !removed.has(id)))
    setSelectedId((current) => removed.has(current) ? null : current)
  }, [commitGraph])

  // Delete/Backspace removes the selected graph objects, but never hijacks text editing.
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key !== 'Delete' && event.key !== 'Backspace') return
      const target = event.target
      if (target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return
      const ids = selectedIds.length ? selectedIds : selectedId ? [selectedId] : []
      if (!ids.length) return
      event.preventDefault()
      deleteNodes(ids)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [deleteNodes, selectedId, selectedIds])

  const move = useCallback((id, x, y) => {
    // Keep pointer movement immediate; commit its single history step when the drag ends.
    if (!moveBeforeSnapshot.current) moveBeforeSnapshot.current = beginTransaction()
    const nextNodes = nodesRef.current.map((node) => node.id === id ? { ...node, x, y } : node)
    nodesRef.current = nextNodes
    replacePresent(nextNodes, edgesRef.current)
  }, [beginTransaction, replacePresent])

  const finishMoveGesture = useCallback(() => {
    if (!moveBeforeSnapshot.current) return
    commitTransaction(moveBeforeSnapshot.current, nodesRef.current, edgesRef.current)
    moveBeforeSnapshot.current = null
  }, [commitTransaction])

  const addNode = useCallback(({ category, title, position, preview = false }) => {
    if (preview) return
    const id = `${category}-${Date.now()}`
    const makeRow = (label, value = '', direction, type) => ({ label, ...(value ? { value } : {}), ...(direction === 'in' ? { in: type } : direction === 'out' ? { out: type } : {}) })
    const templates = {
      container: [makeRow('Name', title.toLowerCase().replace(/[^a-z0-9]+/g, '_')), makeRow('Image', 'nginx:stable'), makeRow('Ports', '80:80'), makeRow('Network', '', 'in', 'network'), makeRow('Service', '', 'out', 'service')],
      networking: [makeRow('Name', title.toLowerCase().replace(/[^a-z0-9]+/g, '_')), makeRow('Driver', 'bridge'), makeRow('Network', '', 'out', 'network')],
      database: [makeRow('Image', `${title.toLowerCase()}:latest`), makeRow('Port', '5432'), makeRow('Network', '', 'in', 'network'), makeRow('Volume', '', 'in', 'volume'), makeRow('Secret', '', 'in', 'secret'), makeRow('Connection', '', 'out', 'connection')],
      storage: [makeRow('Name', title.toLowerCase().replace(/[^a-z0-9]+/g, '_')), makeRow('Driver', 'local'), makeRow('Volume', '', 'out', 'volume')],
      security: [makeRow('Name', title), makeRow('Source', 'private network'), makeRow('Rule', '', 'out', 'rule')],
      app: [makeRow('Image', `${title.toLowerCase()}:latest`), makeRow('Network', '', 'in', 'network'), makeRow('Upstream', '', 'in', 'service'), makeRow('Port', '', 'out', 'port')],
      io: [makeRow('Name', title), makeRow('Value', 'configure me'), makeRow('Reference', '', 'out', 'secret')],
      logic: [makeRow('Purpose', title), makeRow('Service', '', 'out', 'service')],
    }
    const node = { id, title, category, x: position?.x ?? 120 + (nodesRef.current.length % 4) * 270, y: position?.y ?? 100 + (nodesRef.current.length % 3) * 190, w: category === 'container' ? 230 : 220, status: 'ok', rows: templates[category] || templates.logic }
    commitGraph([...nodesRef.current, node], edgesRef.current)
    setSelectedId(id)
    setSelectedIds([id])
  }, [commitGraph])

  const addPortRule = useCallback((nodeId, action) => {
    const nextNodes = nodesRef.current.map((node) => {
      if (node.id !== nodeId) return node
      const portLabel = `${action === 'allow' ? 'Allow' : 'Deny'} port`
      const rule = { label: portLabel, value: action === 'allow' ? '443/tcp' : '0.0.0.0/0', out: 'rule' }
      return { ...node, rows: node.rows.some((row) => row.label === portLabel) ? node.rows : [...node.rows, rule] }
    })
    commitGraph(nextNodes)
  }, [commitGraph])

  const addContainerPort = useCallback((nodeId) => {
    const nextNodes = nodesRef.current.map((node) => {
      if (node.id !== nodeId) return node
      const index = node.rows.filter((row) => row.out === 'port').length + 1
      return { ...node, rows: [...node.rows, { label: `Port output ${index}`, value: '8080/tcp', out: 'port' }] }
    })
    commitGraph(nextNodes)
  }, [commitGraph])

  const addEdge = useCallback((edge) => {
    const exists = edgesRef.current.some((item) => item.from[0] === edge.from[0] && item.from[1] === edge.from[1] && item.to[0] === edge.to[0] && item.to[1] === edge.to[1])
    if (!exists) commitGraph(nodesRef.current, [...edgesRef.current, edge])
  }, [commitGraph])

  const issues = useMemo(() => {
    const findings = nodes.filter((node) => node.issues).flatMap((node) => node.issues.map((message) => ({ node: node.title, title: message, suggestion: message, severity: node.status === 'error' ? 'high' : 'medium' })))
    const hasDatabase = nodes.some((node) => node.category === 'database')
    const hasFirewall = nodes.some((node) => node.title.toLowerCase().includes('firewall'))
    if (hasDatabase && !hasFirewall) findings.push({ node: 'Architecture', title: 'Database has no firewall rule.', suggestion: 'Add a firewall rule that allows only the application network to reach the database port.', severity: 'high' })
    if (nodes.some((node) => node.category === 'container' && !node.rows?.some((row) => /memory|cpu|limit/i.test(row.label)))) findings.push({ node: 'Containers', title: 'A container has no resource limits.', suggestion: 'Define CPU and memory limits to reduce noisy-neighbor risk.', severity: 'medium' })
    return findings
  }, [nodes])

  const warnings = issues.filter((issue) => issue.severity === 'medium').length
  const errors = issues.filter((issue) => issue.severity === 'high').length
  const navigateTo = (panel) => { setActivePanel(panel); setBottomHeight(300); if (panel === 'security') setBottomTab('Security') }

  const toggleGroup = (id) => {
    const existing = nodesRef.current.find((node) => node.id === id)
    if (existing) { setSelectedId(id); setSelectedIds([id]); return }
    const group = { id, title: id, category: 'logic', x: 150 + nodesRef.current.length * 18, y: 100 + nodesRef.current.length * 18, w: 250, status: 'ok', rows: [{ label: 'Purpose', value: 'Group related services' }, { label: 'Service', out: 'service' }] }
    commitGraph([...nodesRef.current, group], edgesRef.current)
    setSelectedId(id)
    setSelectedIds([id])
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden" style={{ backgroundImage: `url(${bg})`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <TopBar warnings={warnings} errors={errors} onUndo={performUndo} onRedo={performRedo} canUndo={canUndo} canRedo={canRedo} onExport={() => { setBottomTab('Terraform'); setBottomHeight(260) }} onNavigate={navigateTo} />
      <div className="flex min-h-0 flex-1">
        <LeftPanel width={leftWidth} onAddNode={addNode} onDragNode={setDraggedNode} />
        <ResizeHandle label="Resize node library" onResize={(delta, reset) => setLeftWidth(reset ? 264 : clamp(leftWidth + delta, 200, 420))} />
        <main className="relative min-w-0 flex-1">
          <Canvas nodes={nodes} edges={edges} selectedId={selectedId} selectedIds={selectedIds} onSelect={setSelectedId} onSelectMany={selectMany} onDeleteNodes={deleteNodes} onMove={move} onMoveEnd={finishMoveGesture} onAddNode={addNode} onAddEdge={addEdge} onFirewallRule={addPortRule} onContainerPort={addContainerPort} draggedNode={draggedNode} view={view} setView={setView} />
          {assistantOpen && <ArchitectureAssistant nodes={nodes} edges={edges} onClose={() => setAssistantOpen(false)} onOpenSecurity={() => { navigateTo('security'); setAssistantOpen(false) }} />}
          {!assistantOpen && <button onClick={() => setAssistantOpen(true)} className="absolute bottom-4 left-4 z-30 flex items-center gap-2 rounded-full border border-violet-300/25 bg-[#17171d]/95 px-3 py-2 text-xs font-semibold text-violet-100 shadow-xl hover:bg-[#23232b]" aria-label="Open architecture assistant"><Bot size={16} /> Assistant</button>}
          <div className="absolute right-3 top-3 z-20 flex gap-1 rounded-lg border border-white/10 bg-[#101014]/90 p-1 shadow-lg backdrop-blur">
            <button onClick={() => toggleGroup('Frontend stack')} className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] text-[#c8c8d2] hover:bg-white/10"><Plus size={13} /> Group</button>
            <button onClick={() => navigateTo('security')} className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] text-[#c8c8d2] hover:bg-white/10"><ShieldCheck size={13} /> Security</button>
          </div>
        </main>
        <ResizeHandle label="Resize properties panel" onResize={(delta, reset) => setRightWidth((current) => reset ? 288 : clamp(current - delta, 240, 440))} />
        <div style={{ width: rightWidth }} className="min-w-[240px] max-w-[440px] shrink-0"><Inspector node={nodes.find((node) => node.id === selectedId)} edges={edges} /></div>
      </div>
      <BottomPanel height={bottomHeight} setHeight={setBottomHeight} tab={bottomTab} setTab={setBottomTab} nodes={nodes} issues={issues} />
      {activePanel && <div className="absolute right-4 top-16 z-40 w-[min(420px,calc(100%-32px))] rounded-xl border border-white/10 bg-[#111115]/95 p-4 shadow-2xl backdrop-blur">
        <div className="flex items-center justify-between"><h2 className="text-sm font-semibold capitalize text-white">{activePanel === 'assistant' ? 'AI architecture review' : activePanel}</h2><button onClick={() => setActivePanel(null)} className="rounded px-2 py-1 text-xs text-[#aaa] hover:bg-white/10" aria-label="Close panel"><X size={14} /></button></div>
        {activePanel === 'security' && <div className="mt-3 space-y-2">{issues.length ? issues.map((issue, index) => <div key={`${issue.node}-${index}`} className="rounded-lg bg-amber-300/10 p-3"><p className="text-xs font-semibold text-amber-100">{issue.severity.toUpperCase()} · {issue.node}</p><p className="mt-1 text-xs text-[#ccc]">{issue.title}</p><p className="mt-1 text-[11px] text-[#999]">{issue.suggestion}</p></div>) : <p className="text-xs text-emerald-300">No findings in the current graph.</p>}</div>}
        {activePanel === 'integrations' && <div className="mt-3 grid grid-cols-2 gap-2">{['GitHub', 'Traefik', 'Prometheus', 'Grafana'].map((name) => <button key={name} onClick={() => { addNode({ category: name === 'GitHub' ? 'io' : 'app', title: name }); setActivePanel(null) }} className="rounded-lg border border-white/10 bg-white/5 p-3 text-left text-xs text-white hover:bg-white/10">{name}<span className="mt-1 block text-[10px] text-[#888]">Add to graph</span></button>)}</div>}
        {activePanel === 'assistant' && <div className="mt-3 space-y-2">{issues.map((issue, index) => <p key={index} className="rounded-lg bg-white/5 p-2 text-xs text-[#ddd]">{issue.suggestion}</p>)}<p className="text-[10px] text-[#888]">Local rule-based review; no code is sent to an AI service.</p></div>}
      </div>}
    </div>
  )
}
