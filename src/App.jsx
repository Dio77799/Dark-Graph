import { useState, useCallback } from 'react'
import TopBar from './components/TopBar'
import LeftPanel from './components/LeftPanel'
import Canvas from './components/Canvas'
import Inspector from './components/Inspector'
import BottomPanel from './components/BottomPanel'
import { initialNodes, initialEdges } from './data/graph'
import bg from './assets/bg.png'

export default function App() {
  const [nodes, setNodes] = useState(initialNodes)
  const [selectedId, setSelectedId] = useState(null)
  const [view, setView] = useState({ x: 30, y: 20, k: 0.9 })
  const [bottomOpen, setBottomOpen] = useState(true)
  const [tab, setTab] = useState('Terraform')

  const move = useCallback((id, x, y) =>
    setNodes((ns) => ns.map((n) => (n.id === id ? { ...n, x, y } : n))), [])

  const warnings = nodes.filter((n) => n.status === 'warn').length
  const errors = nodes.filter((n) => n.status === 'error').length

  return (
    <div className="flex h-full flex-col"
      style={{ backgroundImage: `url(${bg})`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <TopBar warnings={warnings} errors={errors}
        onExport={() => { setTab('Terraform'); setBottomOpen(true) }} />
      <div className="flex min-h-0 flex-1">
        <LeftPanel />
        <main className="min-w-0 flex-1">
          <Canvas nodes={nodes} edges={initialEdges} selectedId={selectedId}
            onSelect={setSelectedId} onMove={move} view={view} setView={setView} />
        </main>
        <Inspector node={nodes.find((n) => n.id === selectedId)} edges={initialEdges} />
      </div>
      <BottomPanel open={bottomOpen} setOpen={setBottomOpen} tab={tab} setTab={setTab} nodes={nodes} />
    </div>
  )
}
