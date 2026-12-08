import { Box, Network, ShieldCheck, Database, HardDrive, Server, ArrowLeftRight, Boxes } from 'lucide-react'

// Node families organize the library and supply each card's accent color/icon.
export const CATEGORIES = {
  container: { label: 'Containers', color: '#60a5fa', icon: Box },
  networking: { label: 'Networking', color: '#22d3ee', icon: Network },
  security: { label: 'Security', color: '#fb7185', icon: ShieldCheck },
  database: { label: 'Databases', color: '#34d399', icon: Database },
  storage: { label: 'Storage', color: '#fbbf24', icon: HardDrive },
  app: { label: 'Services', color: '#a78bfa', icon: Server },
  io: { label: 'Inputs & outputs', color: '#a3e635', icon: ArrowLeftRight },
  logic: { label: 'Utilities', color: '#94a3b8', icon: Boxes },
}

// Port types drive connection compatibility hints and cable colors.
export const PORT_TYPES = {
  network: { label: 'Network', color: '#22d3ee' },
  volume: { label: 'Volume', color: '#fbbf24' },
  secret: { label: 'Secret', color: '#fb7185' },
  rule: { label: 'Firewall rule', color: '#f472b6' },
  connection: { label: 'Connection', color: '#34d399' },
  service: { label: 'Service', color: '#a78bfa' },
  port: { label: 'Port', color: '#60a5fa' },
}

export const STATUS = {
  ok: { label: 'Healthy', color: '#34d399' },
  warn: { label: 'Warning', color: '#fbbf24' },
  error: { label: 'Error', color: '#f87171' },
}
