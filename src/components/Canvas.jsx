import { useEffect, useRef, useState } from 'react'
import { ZoomIn, ZoomOut, Maximize2, MousePointer2 } from 'lucide-react'
import NodeCard from './NodeCard'
import Cables from './Cables'
import MiniMap from './MiniMap'
import { CATEGORIES, PORT_TYPES } from '../lib/theme'
import { catalog } from '../data/graph'
import { cablePath, portPos } from '../lib/layout'
import { makeId } from '../lib/ids'
import { warn as watchdogWarn } from '../lib/watchdog/watchdog'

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

function normalizeRect(rect) {
  return { left: Math.min(rect.left, rect.right), top: Math.min(rect.top, rect.bottom), right: Math.max(rect.left, rect.right), bottom: Math.max(rect.top, rect.bottom) }
}

export default function Canvas({ nodes, edges, selectedId, selectedIds = [], onSelect, onSelectMany, onDeleteNodes, onMove, onMoveEnd, onAddNode, onAddEdge, onFirewallRule, onContainerPort, draggedNode, view, setView }) {
  const ref = useRef(null)
  const drag = useRef(null)
  const connection = useRef(null)
  const [size, setSize] = useState({ w: 900, h: 600 })
  const [dropPreview, setDropPreview] = useState(null)
  const [connectionPreview, setConnectionPreview] = useState(null)
  const [pendingConnection, setPendingConnection] = useState(null)
  const [selectionRect, setSelectionRect] = useState(null)
  const [contextMenu, setContextMenu] = useState(null)
  const [contextQuery, setContextQuery] = useState("")
  const lastPointer = useRef(0)

  // Gesture watchdog: a lost pointerup (released outside the window, tab switch...) would leave a drag or
  // cable "stuck" to the cursor. Reset it when the button is found released, on blur, or after 30 s of silence.
  const resetGesture = (reason) => {
    const active = connection.current ? 'connection' : drag.current?.type
    if (!active) return
    if (drag.current?.type === 'move-selected' && drag.current.moved) onMoveEnd?.()
    connection.current = null
    drag.current = null
    setConnectionPreview(null)
    setSelectionRect(null)
    watchdogWarn('gesture', `Stuck "${active}" gesture was reset (${reason}).`)
  }
  const resetGestureRef = useRef(resetGesture)
  resetGestureRef.current = resetGesture
  useEffect(() => {
    const timer = window.setInterval(() => {
      if ((drag.current || connection.current) && performance.now() - lastPointer.current > 30000) resetGestureRef.current('no pointer activity for 30 s')
    }, 2000)
    const onBlur = () => resetGestureRef.current('window lost focus')
    window.addEventListener('blur', onBlur)
    return () => { window.clearInterval(timer); window.removeEventListener('blur', onBlur) }
  }, [])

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
    return () => { resizeObserver.disconnect(); element.removeEventListener('wheel', onWheel) }
  }, [setView])

  const zoom = (factor) => setView((current) => {
    const scale = clamp(current.k * factor, 0.3, 2)
    const centerX = size.w / 2
    const centerY = size.h / 2
    return { k: scale, x: centerX - (centerX - current.x) * (scale / current.k), y: centerY - (centerY - current.y) * (scale / current.k) }
  })

  const down = (event) => {
    lastPointer.current = performance.now()
    if (event.target.closest?.('[data-node-card],button,input,[data-canvas-control],[data-context-menu]')) return
    // Left-drag on empty canvas selects; only middle mouse (or Alt+middle) pans.
    const isPanGesture = event.button === 1 || (event.altKey && event.button === 1)
    const rect = ref.current.getBoundingClientRect()
    const point = { x: event.clientX - rect.left, y: event.clientY - rect.top }
    if (isPanGesture) {
      event.preventDefault()
      drag.current = { type: 'pan', sx: event.clientX, sy: event.clientY, ox: view.x, oy: view.y }
    } else if (event.button === 0) {
      drag.current = { type: 'select', sx: point.x, sy: point.y, additive: event.shiftKey || event.ctrlKey || event.metaKey }
      setSelectionRect({ left: point.x, top: point.y, right: point.x, bottom: point.y })
      if (!drag.current.additive) {
        onSelectMany?.([])
        onSelect(null)
      }
    } else return
    ref.current.setPointerCapture(event.pointerId)
  }

  const nodeDown = (event, node) => {
    lastPointer.current = performance.now()
    if (event.button !== 0) return
    event.stopPropagation()
    const alreadySelected = selectedIds.includes(node.id)
    const additive = event.shiftKey || event.ctrlKey || event.metaKey
    const nextSelection = additive
      ? (alreadySelected ? selectedIds.filter((id) => id !== node.id) : [...selectedIds, node.id])
      : alreadySelected ? selectedIds : [node.id]
    const group = nextSelection.includes(node.id) ? nextSelection : [node.id]
    onSelectMany?.(group)
    onSelect(node.id)
    drag.current = {
      type: 'move-selected',
      sx: event.clientX,
      sy: event.clientY,
      moved: false,
      nodes: nodes.filter((item) => group.includes(item.id)).map((item) => ({ id: item.id, x: item.x, y: item.y })),
    }
    ref.current.setPointerCapture(event.pointerId)
  }

  const portDown = (event, node, label, direction, type) => {
    lastPointer.current = performance.now()
    if (event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    const worldPoint = portPos(node, label, direction)
    connection.current = { nodeId: node.id, label, direction, type, point: worldPoint }
    setConnectionPreview({ start: worldPoint, point: worldPoint, type })
    onSelect(node.id)
    ref.current.setPointerCapture(event.pointerId)
  }

  const move = (event) => {
    lastPointer.current = performance.now()
    if (event.pointerType === 'mouse' && event.buttons === 0 && (drag.current || connection.current)) {
      resetGesture('mouse button was released outside the canvas')
      return
    }
    if (connection.current) {
      const rect = ref.current.getBoundingClientRect()
      const currentConnection = connection.current
      connection.current = { ...currentConnection, point: { x: (event.clientX - rect.left - view.x) / view.k, y: (event.clientY - rect.top - view.y) / view.k } }
      setConnectionPreview({ start: currentConnection.point, point: connection.current.point, type: currentConnection.type })
      return
    }

    const currentDrag = drag.current
    if (!currentDrag) return
    const dx = event.clientX - currentDrag.sx
    const dy = event.clientY - currentDrag.sy
    if (currentDrag.type === 'pan') setView((current) => ({ ...current, x: currentDrag.ox + dx, y: currentDrag.oy + dy }))
    else if (currentDrag.type === 'select') {
      const rect = { left: currentDrag.sx, top: currentDrag.sy, right: event.clientX - ref.current.getBoundingClientRect().left, bottom: event.clientY - ref.current.getBoundingClientRect().top }
      setSelectionRect(normalizeRect(rect))
      const selected = nodes.filter((node) => {
        const left = node.x * view.k + view.x
        const top = node.y * view.k + view.y
        const right = left + node.w * view.k
        const bottom = top + (46 + node.rows.length * 24) * view.k
        return right >= rect.left && left <= rect.right && bottom >= rect.top && top <= rect.bottom
      }).map((node) => node.id)
      onSelectMany?.(selected)
    } else if (currentDrag.type === 'move-selected') {
      if (Math.abs(dx) + Math.abs(dy) > 2) currentDrag.moved = true
      currentDrag.nodes.forEach((node) => onMove(node.id, node.x + dx / view.k, node.y + dy / view.k))
    }
  }

  const finishConnection = (event) => {
    const start = connection.current
    connection.current = null
    setConnectionPreview(null)
    if (!start || !ref.current) return
    const targetElement = [...ref.current.querySelectorAll('[data-port-node]')].find((element) => {
      const rect = element.getBoundingClientRect()
      return event.clientX >= rect.left - 10 && event.clientX <= rect.right + 10 && event.clientY >= rect.top - 10 && event.clientY <= rect.bottom + 10
    })
    if (!targetElement) {
      // Both input and output ports can spawn a compatible node from the empty-canvas menu.
      const rect = ref.current.getBoundingClientRect()
      setPendingConnection({ start, x: event.clientX - rect.left, y: event.clientY - rect.top })
      return
    }
    const target = { nodeId: targetElement.dataset.portNode, label: targetElement.dataset.portLabel, direction: targetElement.dataset.portDirection, type: targetElement.dataset.portType }
    if (target.nodeId === start.nodeId || target.direction === start.direction || target.type !== start.type) return
    const output = start.direction === 'out' ? start : target
    const input = start.direction === 'in' ? start : target
    onAddEdge?.({ id: `edge-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, from: [output.nodeId, output.label], to: [input.nodeId, input.label] })
  }

  const openContextMenu = (event) => {
    if (event.target.closest?.('[data-node-card],button,[data-canvas-control]')) return
    event.preventDefault()
    const rect = ref.current.getBoundingClientRect()
    setContextQuery("")
    setContextMenu({
      screenX: event.clientX - rect.left,
      screenY: event.clientY - rect.top,
      position: {
        x: (event.clientX - rect.left - view.x) / view.k,
        y: (event.clientY - rect.top - view.y) / view.k,
      },
    })
    setPendingConnection(null)
  }

  const addContextNode = (category, title) => {
    onAddNode?.({ category, title, position: contextMenu.position })
    setContextMenu(null)
    setContextQuery("")
  }

  const matchingNodes = Object.entries(catalog).flatMap(([category, titles]) =>
    titles.filter((title) => title.toLowerCase().includes(contextQuery.toLowerCase())).map((title) => ({ category, title }))
  )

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
    onAddNode?.({ ...draggedNode, position: { x: (event.clientX - rect.left - view.x) / view.k, y: (event.clientY - rect.top - view.y) / view.k } })
  }

  const chooseSuggestedConnection = (suggestion) => {
    const pending = pendingConnection
    if (!pending) return
    const nodeId = makeId(suggestion.category)
    const direction = pending.start.direction === 'out' ? 'in' : 'out'
    const rows = [{ label: 'Name', value: suggestion.title.toLowerCase().replace(/[^a-z0-9]+/g, '_') }, ...(suggestion.category === 'container' ? [{ label: 'Image', value: 'nginx:stable' }] : []), { label: suggestion.port, [direction]: pending.start.type }]
    // addNode honours id/rows/position, so the node really has the port the new cable points to.
    const createdId = onAddNode?.({ category: suggestion.category, title: suggestion.title, id: nodeId, rows, w: 230, position: { x: (pending.x - view.x) / view.k, y: (pending.y - view.y) / view.k } })
    if (!createdId) { setPendingConnection(null); return }
    const from = pending.start.direction === 'out' ? [pending.start.nodeId, pending.start.label] : [nodeId, suggestion.port]
    const to = pending.start.direction === 'out' ? [nodeId, suggestion.port] : [pending.start.nodeId, pending.start.label]
    onAddEdge?.({ id: makeId('edge'), from, to })
    onSelect(nodeId)
    setPendingConnection(null)
  }

  const connected = new Set(edges.flatMap((edge) => [`${edge.from[0]}:${edge.from[1]}`, `${edge.to[0]}:${edge.to[1]}`]))
  const gridGap = 24 * view.k
  const PreviewIcon = dropPreview ? CATEGORIES[dropPreview.category]?.icon || MousePointer2 : MousePointer2
  const previewPath = connectionPreview && cablePath(connectionPreview.start, connectionPreview.point)
  const previewColor = connectionPreview ? PORT_TYPES[connectionPreview.type]?.color || '#a78bfa' : '#a78bfa'

  return (
    <div ref={ref} className={`relative h-full w-full overflow-hidden ${dropPreview ? 'cursor-copy' : connectionPreview ? 'cursor-crosshair' : drag.current?.type === 'move-selected' ? 'cursor-grabbing' : 'cursor-default'}`} onPointerDown={down} onPointerMove={move} onPointerUp={(event) => { if (connection.current) finishConnection(event); if (drag.current?.type === 'move-selected' && drag.current.moved) onMoveEnd?.(); drag.current = null; setSelectionRect(null) }} onPointerCancel={() => { connection.current = null; if (drag.current?.type === 'move-selected' && drag.current.moved) onMoveEnd?.(); drag.current = null; setConnectionPreview(null); setPendingConnection(null); setSelectionRect(null) }} onDragOver={updateDropPreview} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setDropPreview(null) }} onDrop={dropNode} onContextMenu={openContextMenu}>
      <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.13) 1px, transparent 1.2px)', backgroundSize: `${gridGap}px ${gridGap}px`, backgroundPosition: `${view.x}px ${view.y}px` }} />
      <div className="absolute left-0 top-0 origin-top-left" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}>
        <Cables nodes={nodes} edges={edges} selectedId={selectedId} />
        {connectionPreview && <svg className="pointer-events-none absolute left-0 top-0 overflow-visible" width="1" height="1"><path d={previewPath} fill="none" stroke={previewColor} strokeWidth="3" strokeDasharray="7 5" strokeLinecap="round" /></svg>}
        {nodes.map((node, index) => <NodeCard key={node.id} node={node} index={index} selected={selectedIds.includes(node.id) || node.id === selectedId} connected={connected} onPointerDown={(event) => nodeDown(event, node)} onPortPointerDown={portDown} onFirewallRule={onFirewallRule} onContainerPort={onContainerPort} />)}
      </div>
      {selectionRect && <div className="pointer-events-none absolute z-20 border border-violet-300 bg-violet-400/10" style={{ left: selectionRect.left, top: selectionRect.top, width: selectionRect.right - selectionRect.left, height: selectionRect.bottom - selectionRect.top }} />}
      {dropPreview && <div className="pointer-events-none absolute z-30 flex items-center gap-2 rounded-lg border border-violet-300/50 bg-[#17171d]/90 px-3 py-2 text-xs text-white shadow-xl" style={{ left: dropPreview.x + 12, top: dropPreview.y + 12 }}><PreviewIcon size={15} color={CATEGORIES[dropPreview.category]?.color || '#a78bfa'} />Moving node <b>{dropPreview.title}</b></div>}
      {pendingConnection && <div className="absolute z-40 w-56 rounded-xl border border-white/10 bg-[#141419]/[.98] p-2 shadow-2xl" style={{ left: Math.min(pendingConnection.x + 12, size.w - 236), top: Math.min(pendingConnection.y + 12, size.h - 170) }}><p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#898995]">Connect {pendingConnection.start.type} to…</p>{(suggestionsByType[pendingConnection.start.type] || []).map((suggestion) => <button key={suggestion.title} onClick={() => chooseSuggestedConnection(suggestion)} className="flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-2 text-left text-xs text-white hover:bg-violet-400/15"><span>{suggestion.title}</span><span className="text-[10px] text-violet-200">{suggestion.port} ↵</span></button>)}<button onClick={() => setPendingConnection(null)} className="mt-1 w-full cursor-pointer rounded-md px-2 py-1.5 text-left text-[10px] text-[#888] hover:bg-white/5">Cancel</button></div>}
      {contextMenu && <div data-context-menu className="absolute z-50 w-64 overflow-hidden rounded-xl border border-white/10 bg-[#111115]/[.98] shadow-2xl backdrop-blur" style={{ left: Math.max(8, Math.min(contextMenu.screenX, size.w - 272)), top: Math.max(8, Math.min(contextMenu.screenY, size.h - 360)) }} onPointerDown={(event) => event.stopPropagation()} onContextMenu={(event) => event.preventDefault()}>
        <div className="border-b border-white/10 p-2.5"><p className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-wide text-[#898995]">Add node here</p><input autoFocus value={contextQuery} onChange={(event) => setContextQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Escape') setContextMenu(null); if (event.key === 'Enter' && matchingNodes[0]) addContextNode(matchingNodes[0].category, matchingNodes[0].title) }} placeholder="Search nodes…" className="w-full rounded-lg bg-black/40 px-3 py-2 text-xs text-white outline-none ring-1 ring-white/10 placeholder:text-[#777] focus:ring-violet-400" /></div>
        <div className="max-h-72 overflow-y-auto p-1.5">{matchingNodes.length ? Object.entries(CATEGORIES).map(([category, meta]) => {
          const items = matchingNodes.filter((item) => item.category === category)
          if (!items.length) return null
          const Icon = meta.icon
          return <div key={category} className="mb-1"><p className="flex items-center gap-2 px-2 py-1.5 text-[10px] font-semibold uppercase text-[#777783]"><Icon size={12} color={meta.color} />{meta.label}</p>{items.map((item) => <button key={`${item.category}-${item.title}`} onClick={() => addContextNode(item.category, item.title)} className="w-full cursor-pointer rounded-lg px-2 py-2 text-left text-xs text-[#dedee5] hover:bg-violet-400/15 hover:text-white">{item.title}</button>)}</div>
        }) : <p className="px-3 py-5 text-center text-xs text-[#888]">No nodes found.</p>}</div>
        <div className="flex items-center justify-between border-t border-white/10 px-3 py-2 text-[10px] text-[#777783]"><span>Right-click canvas to reopen</span><button onClick={() => setContextMenu(null)} className="cursor-pointer rounded px-2 py-1 hover:bg-white/10 hover:text-white">Close</button></div>
      </div>}
      <div data-canvas-control className="absolute bottom-4 right-4 z-10 flex overflow-hidden rounded-lg bg-black/55 backdrop-blur" style={{ boxShadow: '0 0 0 1px rgba(255,255,255,0.08)' }} onPointerDown={(event) => event.stopPropagation()}><button aria-label="Zoom out" onClick={() => zoom(0.85)} className="cursor-pointer p-2 text-[#9a9aa6] hover:bg-white/10 hover:text-white"><ZoomOut size={15} /></button><span className="font-code flex w-12 items-center justify-center text-[11px] text-[#9a9aa6]">{Math.round(view.k * 100)}%</span><button aria-label="Zoom in" onClick={() => zoom(1.18)} className="cursor-pointer p-2 text-[#9a9aa6] hover:bg-white/10 hover:text-white"><ZoomIn size={15} /></button><button aria-label="Reset view" onClick={() => setView({ x: 30, y: 20, k: 0.9 })} className="cursor-pointer border-l border-white/10 p-2 text-[#9a9aa6] hover:bg-white/10 hover:text-white"><Maximize2 size={15} /></button></div>
      <MiniMap nodes={nodes} view={view} size={size} />
    </div>
  )
}
