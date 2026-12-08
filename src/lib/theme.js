import { Box, Network, ShieldCheck, Database, HardDrive, Server, ArrowLeftRight, Boxes } from 'lucide-react'

// Familias de nodos (sección 4 del documento de concepto)
export const CATEGORIES = {
  container:  { label: 'Contenedor',    color: '#60a5fa', icon: Box },
  networking: { label: 'Redes',         color: '#22d3ee', icon: Network },
  security:   { label: 'Seguridad',     color: '#fb7185', icon: ShieldCheck },
  database:   { label: 'Bases de datos',color: '#34d399', icon: Database },
  storage:    { label: 'Almacenamiento',color: '#fbbf24', icon: HardDrive },
  app:        { label: 'Servicios',     color: '#a78bfa', icon: Server },
  io:         { label: 'Entradas y salidas', color: '#a3e635', icon: ArrowLeftRight },
  logic:      { label: 'Utilidades',    color: '#94a3b8', icon: Boxes },
}

// Tipos de puerto: cada tipo tiene su propio color de cable
export const PORT_TYPES = {
  network:    { label: 'Red',       color: '#22d3ee' },
  volume:     { label: 'Volumen',   color: '#fbbf24' },
  secret:     { label: 'Secreto',   color: '#fb7185' },
  rule:       { label: 'Regla',     color: '#f472b6' },
  connection: { label: 'Conexión',  color: '#34d399' },
  service:    { label: 'Servicio',  color: '#a78bfa' },
  port:       { label: 'Puerto',    color: '#60a5fa' },
}

export const STATUS = {
  ok:    { label: 'Correcto',    color: '#34d399' },
  warn:  { label: 'Advertencia', color: '#fbbf24' },
  error: { label: 'Error',       color: '#f87171' },
}
