// Medidas fijas: permiten calcular dónde cae cada puerto sin medir el DOM
export const HEADER = 30
export const ROW = 24
export const PAD = 8

export const nodeHeight = (n) => HEADER + PAD * 2 + n.rows.length * ROW

export const portPos = (n, label, dir) => {
  const i = n.rows.findIndex((r) => r.label === label)
  return { x: dir === 'out' ? n.x + n.w : n.x, y: n.y + HEADER + PAD + i * ROW + ROW / 2 }
}

export const cablePath = (a, b) => {
  const dx = Math.max(70, Math.abs(b.x - a.x) * 0.5)
  return `M${a.x} ${a.y} C${a.x + dx} ${a.y},${b.x - dx} ${b.y},${b.x} ${b.y}`
}
