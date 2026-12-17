import { useCallback, useRef, type ReactNode } from 'react'
import { niceTicks, fmt } from './LineChart'

/* Coordinate plane in SVG with grid, axes and drag support.
   Children get scale helpers through a render prop. */

export interface Scales {
  X: (x: number) => number
  Y: (y: number) => number
  inv: (px: number, py: number) => [number, number]
  W: number
  H: number
  xd: [number, number]
  yd: [number, number]
}

export function samplePath(f: (x: number) => number, s: Scales, n = 400, from?: number, to?: number) {
  const [a, b] = [from ?? s.xd[0], to ?? s.xd[1]]
  let d = ''
  let pen = false
  let prev = NaN
  const span = s.yd[1] - s.yd[0]
  for (let i = 0; i <= n; i++) {
    const x = a + ((b - a) * i) / n
    const y = f(x)
    const bad = !isFinite(y) || Math.abs(y) > span * 20 || (isFinite(prev) && Math.abs(y - prev) > span * 2)
    prev = y
    if (bad) { pen = false; continue }
    const yc = Math.max(s.yd[0] - span, Math.min(s.yd[1] + span, y))
    d += `${pen ? 'L' : 'M'}${s.X(x).toFixed(1)},${s.Y(yc).toFixed(1)}`
    pen = true
  }
  return d
}

export function Plot({
  xd,
  yd,
  height = 360,
  width = 640,
  children,
  onPointer,
  labels = true,
  className = '',
}: {
  xd: [number, number]
  yd: [number, number]
  height?: number
  width?: number
  children: (s: Scales) => ReactNode
  onPointer?: (x: number, y: number, kind: 'down' | 'move' | 'up') => void
  labels?: boolean
  className?: string
}) {
  const W = width
  const H = height
  const ref = useRef<SVGSVGElement>(null)
  const X = (x: number) => ((x - xd[0]) / (xd[1] - xd[0])) * W
  const Y = (y: number) => H - ((y - yd[0]) / (yd[1] - yd[0])) * H
  const inv = useCallback(
    (px: number, py: number): [number, number] => [xd[0] + (px / W) * (xd[1] - xd[0]), yd[0] + ((H - py) / H) * (yd[1] - yd[0])],
    [xd, yd, W, H],
  )
  const s: Scales = { X, Y, inv, W, H, xd, yd }

  const toLocal = (e: React.PointerEvent) => {
    const svg = ref.current!
    const pt = svg.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const p = pt.matrixTransform(svg.getScreenCTM()!.inverse())
    return inv(p.x, p.y)
  }

  const xt = niceTicks(xd[0], xd[1], 10)
  const yt = niceTicks(yd[0], yd[1], 8)

  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${W} ${H}`}
      className={`block w-full touch-none select-none ${className}`}
      onPointerDown={(e) => { if (onPointer) { (e.currentTarget as Element).setPointerCapture(e.pointerId); const [x, y] = toLocal(e); onPointer(x, y, 'down') } }}
      onPointerMove={(e) => { if (onPointer) { const [x, y] = toLocal(e); onPointer(x, y, 'move') } }}
      onPointerUp={(e) => { if (onPointer) { const [x, y] = toLocal(e); onPointer(x, y, 'up') } }}
    >
      {xt.map((v) => <line key={'gx' + v} x1={X(v)} x2={X(v)} y1={0} y2={H} stroke="var(--c-grid)" strokeWidth="1" />)}
      {yt.map((v) => <line key={'gy' + v} y1={Y(v)} y2={Y(v)} x1={0} x2={W} stroke="var(--c-grid)" strokeWidth="1" />)}
      {xd[0] < 0 && xd[1] > 0 && <line x1={X(0)} x2={X(0)} y1={0} y2={H} stroke="var(--c-muted)" strokeWidth="1" />}
      {yd[0] < 0 && yd[1] > 0 && <line y1={Y(0)} y2={Y(0)} x1={0} x2={W} stroke="var(--c-muted)" strokeWidth="1" />}
      {labels && xt.map((v) => v !== 0 && (
        <text key={'tx' + v} x={X(v)} y={Math.min(H - 4, Math.max(12, Y(0) + 14))} fontSize="11" textAnchor="middle" fill="var(--c-muted)" fontFamily="IBM Plex Sans">{fmt(v, 1)}</text>
      ))}
      {labels && yt.map((v) => v !== 0 && (
        <text key={'ty' + v} x={Math.min(W - 4, Math.max(4, X(0) - 6))} y={Y(v) + 4} fontSize="11" textAnchor={X(0) < 20 ? 'start' : 'end'} fill="var(--c-muted)" fontFamily="IBM Plex Sans">{fmt(v, 1)}</text>
      ))}
      {children(s)}
    </svg>
  )
}

export function Handle({ x, y, color = 'var(--accent)', label, r = 7 }: { x: number; y: number; color?: string; label?: string; r?: number }) {
  return (
    <g className="cursor-grab">
      <circle cx={x} cy={y} r={r + 10} fill="transparent" />
      <circle cx={x} cy={y} r={r} fill={color} stroke="var(--c-panel)" strokeWidth="2.5" />
      {label && <text x={x + 12} y={y - 10} fontSize="12" fill="var(--c-fg)" fontFamily="IBM Plex Sans">{label}</text>}
    </g>
  )
}
