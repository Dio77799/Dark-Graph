import { useEffect, useRef, useState } from 'react'
import { ZoomIn, ZoomOut, Maximize2, MousePointer2 } from 'lucide-react'
import NodeCard from './NodeCard'
import Cables from './Cables'
import MiniMap from './MiniMap'
import { CATEGORIES, PORT_TYPES } from '../lib/theme'
import { cablePath, portPos } from '../lib/layout'

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const suggestionsByType = {
  network: [{ title: 'Private network', category: 'networking', port: 'Network' }, { title: 'Application container', category: 'container', port: 'Network' }],
  service: [{ title: 'Traefik', category: 'app', port: 'Upstream' }, { title: 'Nginx', category: 'app', port: 'Upstream' }, { title: 'Application container', category: 'container', port: 'Network' }],
  connection: [{ title: 'Backend container', category: 'container', port: 'Database' }, { title: 'Application service', category: 'app', port: 'Upstream' }],
  volume: [{ title: 'Persistent volume', category: 'storage', port: 'Volume' }, { title: 'PostgreSQL', category: 'database', port: 'Volume' }],
  secret: [{ title: 'Runtime secret', category: 'security', port: 'Secret' }, { title: 'Database container', category: 'database', port: 'Credentials' }],
  rule: [{ title: 'Database firewall', category: 'security', port: 'Firewall' }, { title: 'Firewall policy', category: 'security', port: 'Rule' }],
  port: [{ title: 'Firewall rule', category: 'security', port: 'Rule' }, { title: 'Traefik', category: 'app', port: 'Port' }],
}

export default function Canvas({ nodes, edges, selectedId, onSelect, onMove, onAddNode, onAddEdge, onFirewallRule, onContainerPort, draggedNode, view, setView }) {
  const ref = useRef(null)
  const drag = useRef(null)
  const connection = useRef(null)
  const [size, setSize] = useState({ w: 900, h: 600 })
  const [dropPreview, setDropPreview] = useState(null)
  const [connectionPreview, setConnectionPreview] = useState(null)
  const [pendingConnection, setPendingConnection] = useState(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return undefined
    const resizeObserver = new ResizeObserver(() => setSize({ w: element.clientWidth, h: element.clientHeight }))
    resizeObserver.observe(element)
    const onWheel = (event) => {
      event.preventDefault()
      const rect = element.getBoundingClientRect()
      const mouseX = event.clientX - rect.left
      const mouseY = event.clientY - rect.top
      setView((current) => {
        const scale = clamp(current.k * (event.deltaY < 0 ? 1.1 : 0.9), 0.3, 2)
        return { k: scale, x: mouseX - (mouseX - current.x) * (scale / current.k), y: mouseY - (mouseY - current.y) * (scale / current.k) }
      })
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      resizeObserver.disconnect()
      element.removeEventListener('wheel', onWheel)
    }
  }, [setView])

  const zoom = (factor) => setView((current) => {
    const scale = clamp(current.k * factor, 0.3, 2)
    const centerX = size.w / 2
    const centerY = size.h / 2
    return { k: scale, x: centerX - (centerX - current.x) * (scale / current.k), y: centerY - (centerY - current.y) * (scale / current.k) }
  })

  const down = (event) => {
    if (event.target.closest?.('[data-node-card],button')) return
    drag.current = { type: 'pan', sx: event.clientX, sy: event.clientY, ox: view.x, oy: view.y }
    ref.current.setPointerCapture(event.pointerId)
    onSelect(null)
  }

  const nodeDown = (event, node) => {
    event.stopPropagation()
    onSelect(node.id)
    drag.current = { type: 'node', id: node.id, sx: event.clientX, sy: event.clientY, ox: node.x, oy: node.y }
    ref.current.setPointerCapture(event.pointerId)
  }

  const portDown = (event, node, label, direction, type) => {
    event.preventDefault()
    event.stopPropagation()
    const worldPoint = portPos(node, label, direction)
    connection.current = { nodeId: node.id, label, direction, type, point: worldPoint }
    setConnectionPreview({ start: worldPoint, point: worldPoint, type })
    onSelect(node.id)
    ref.current.setPointerCapture(event.pointerId)
  }

  const move = (event) => {
    const currentConnection = connection.current
    if (currentConnection) {
      const rect = ref.current.getBoundingClientRect()
      connection.current = {
        ...currentConnection,
        point: { x: (event.clientX - rect.left - view.x) / view.k, y: (event.clientY - rect.top - view.y) / view.k },
      }
      setConnectionPreview({ start: currentConnection.point, point: connection.current.point, type: currentConnection.type })
      return
    }

    const currentDrag = drag.current
    if (!currentDrag) return
    const dx = event.clientX - currentDrag.sx
    const dy = event.clientY - currentDrag.sy
    if (currentDrag.type === 'pan') setView((current) => ({ ...current, x: currentDrag.ox + dx, y: currentDrag.oy + dy }))
    else onMove(currentDrag.id, currentDrag.ox + dx / view.k, currentDrag.oy + dy / view.k)
  }

  const finishConnection = (event) => {
    const start = connection.current
    connection.current = null
    setConnectionPreview(null)
    if (!start || !ref.current) return

    // Pointer capture keeps events on the canvas; find the released port by geometry.
    const targetElement = [...ref.current.querySelectorAll('[data-port-node]')].find((element) => {
      const rect = element.getBoundingClientRect()
      return event.clientX >= rect.left - 10 && event.clientX <= rect.right + 10
        && event.clientY >= rect.top - 10 && event.clientY <= rect.bottom + 10
    })
    if (!targetElement) {
      if (start.direction === 'out') {
        const rect = ref.current.getBoundingClientRect()
        setPendingConnection({ start, x: event.clientX - rect.left, y: event.clientY - rect.top })
      }
      return
    }
    const target = {
      nodeId: targetElement.dataset.portNode,
      label: targetElement.dataset.portLabel,
      direction: targetElement.dataset.portDirection,
      type: targetElement.dataset.portType,
    }
    if (target.nodeId === start.nodeId || target.direction === start.direction || target.type !== start.type) return

    const output = start.direction === 'out' ? start : target
    const input = start.direction === 'in' ? start : target
    onAddEdge?.({
      id: `edge-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      from: [output.nodeId, output.label],
      to: [input.nodeId, input.label],
    })
  }

  const updateDropPreview = (event) => {
    event.preventDefault()
    if (!draggedNode) return
    const rect = ref.current.getBoundingClientRect()
    setDropPreview({ ...draggedNode, x: event.clientX - rect.left, y: event.clientY - rect.top })
  }

  const dropNode = (event) => {
    event.preventDefault()
    setDropPreview(null)
    if (!draggedNode) return
    const rect = ref.current.getBoundingClientRect()
    onAddNode?.({
      ...draggedNode,
      position: {
        x: (event.clientX - rect.left - view.x) / view.k,
        y: (event.clientY - rect.top - view.y) / view.k,
      },
    })
  }

  const chooseSuggestedConnection = (suggestion) => {
    const pending = pendingConnection
    if (!pending) return
    const nodeId = `${suggestion.category}-${Date.now()}`
    const makeRow = (label, type, direction) => ({ label, [direction]: type })
    const rows = [
      { label: 'Name', value: suggestion.title.toLowerCase().replace(/[^a-z0-9]+/g, '_') },
      ...(suggestion.category === 'container' ? [{ label: 'Image', value: 'nginx:stable' }] : []),
      makeRow(suggestion.port, pending.start.type, 'in'),
    ]
    const node = { id: nodeId, title: suggestion.title, category: suggestion.category, x: (pending.x - view.x) / view.k, y: (pending.y - view.y) / view.k, w: 230, status: 'ok', rows }
    onAddNode?.(node)
    onAddEdge?.({ id: `edge-${Date.now()}`, from: [pending.start.nodeId, pending.start.label], to: [nodeId, suggestion.port] })
    onSelect(nodeId)
    setPendingConnection(null)
  }

  const connected = new Set(edges.flatMap((edge) => [`${edge.from[0]}:${edge.from[1]}`, `${edge.to[0]}:${edge.to[1]}`]))
  const gridGap = 24 * view.k
  const PreviewIcon = dropPreview ? CATEGORIES[dropPreview.category]?.icon || MousePointer2 : MousePointer2
  const previewPath = connectionPreview && cablePath(connectionPreview.start, connectionPreview.point)
  const previewColor = connectionPreview ? PORT_TYPES[connectionPreview.type]?.color || '#a78bfa' : '#a78bfa'

  return (
    <div
      ref={ref}
      className={`relative h-full w-full overflow-hidden ${dropPreview ? 'cursor-copy' : connectionPreview ? 'cursor-crosshair' : 'cursor-default'}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={(event) => { if (connection.current) finishConnection(event); drag.current = null }}
      onPointerCancel={() => { connection.current = null; drag.current = null; setConnectionPreview(null); setPendingConnection(null) }}
      onDragOver={updateDropPreview}
      onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setDropPreview(null) }}
      onDrop={dropNode}
    >
      <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.13) 1px, transparent 1.2px)', backgroundSize: `${gridGap}px ${gridGap}px`, backgroundPosition: `${view.x}px ${view.y}px` }} />
      <div className="absolute left-0 top-0 origin-top-left" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}>
        <Cables nodes={nodes} edges={edges} selectedId={selectedId} />
        {connectionPreview && <svg className="pointer-events-none absolute left-0 top-0 overflow-visible" width="1" height="1"><path d={previewPath} fill="none" stroke={previewColor} strokeWidth="3" strokeDasharray="7 5" strokeLinecap="round" /></svg>}
        {nodes.map((node, index) => <NodeCard key={node.id} node={node} index={index} selected={node.id === selectedId} connected={connected} onPointerDown={(event) => nodeDown(event, node)} onPortPointerDown={portDown} onFirewallRule={onFirewallRule} onContainerPort={onContainerPort} />)}
      </div>

      {dropPreview && <div className="pointer-events-none absolute z-30 flex items-center gap-2 rounded-lg border border-violet-300/50 bg-[#17171d]/90 px-3 py-2 text-xs text-white shadow-xl" style={{ left: dropPreview.x + 12, top: dropPreview.y + 12 }}><PreviewIcon size={15} color={CATEGORIES[dropPreview.category]?.color || '#a78bfa'} />Moving node <b>{dropPreview.title}</b></div>}
      {pendingConnection && <div className="absolute z-40 w-56 rounded-xl border border-white/10 bg-[#141419]/[.98] p-2 shadow-2xl" style={{ left: Math.min(pendingConnection.x + 12, size.w - 236), top: Math.min(pendingConnection.y + 12, size.h - 170) }}><p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#898995]">Connect {pendingConnection.start.type} to…</p>{(suggestionsByType[pendingConnection.start.type] || []).map((suggestion) => <button key={suggestion.title} onClick={() => chooseSuggestedConnection(suggestion)} className="flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-2 text-left text-xs text-white hover:bg-violet-400/15"><span>{suggestion.title}</span><span className="text-[10px] text-violet-200">{suggestion.port} ↵</span></button>)}<button onClick={() => setPendingConnection(null)} className="mt-1 w-full cursor-pointer rounded-md px-2 py-1.5 text-left text-[10px] text-[#888] hover:bg-white/5">Cancel</button></div>}

      <div className="absolute bottom-4 right-4 z-10 flex overflow-hidden rounded-lg bg-black/55 backdrop-blur" style={{ boxShadow: '0 0 0 1px rgba(255,255,255,0.08)' }} onPointerDown={(event) => event.stopPropagation()}>
        <button aria-label="Zoom out" onClick={() => zoom(0.85)} className="cursor-pointer p-2 text-[#9a9aa6] hover:bg-white/10 hover:text-white"><ZoomOut size={15} /></button>
        <span className="font-code flex w-12 items-center justify-center text-[11px] text-[#9a9aa6]">{Math.round(view.k * 100)}%</span>
        <button aria-label="Zoom in" onClick={() => zoom(1.18)} className="cursor-pointer p-2 text-[#9a9aa6] hover:bg-white/10 hover:text-white"><ZoomIn size={15} /></button>
        <button aria-label="Reset view" onClick={() => setView({ x: 30, y: 20, k: 0.9 })} className="cursor-pointer border-l border-white/10 p-2 text-[#9a9aa6] hover:bg-white/10 hover:text-white"><Maximize2 size={15} /></button>
      </div>
      <MiniMap nodes={nodes} view={view} size={size} />
    </div>
  )
}
