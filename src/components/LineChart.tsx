import { useMemo, useRef, useState } from 'react'

/* Small SVG line chart following the dataviz rules:
   2px lines, hairline recessive grid, one y-axis, legend for ≥2 series,
   crosshair + tooltip on hover, optional table view, text in text tokens. */

export interface Series {
  name: string
  color: string // css color / var(--s1)
  points: [number, number][]
  dashed?: boolean
}

export function niceTicks(min: number, max: number, count = 5) {
  if (!isFinite(min) || !isFinite(max)) return [0]
  if (min === max) {
    min -= 1
    max += 1
  }
  const span = max - min
  const raw = span / count
  const mag = 10 ** Math.floor(Math.log10(raw))
  const norm = raw / mag
  const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag
  const out: number[] = []
  for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-9; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v)
  return out
}

export const fmt = (v: number, d = 2) => {
  if (!isFinite(v)) return '—'
  const a = Math.abs(v)
  if (a >= 10000) return v.toExponential(2).replace('e+', '·10^')
  if (a >= 100) return v.toFixed(0)
  if (a >= 10) return v.toFixed(Math.min(d, 1))
  return v.toFixed(d)
}

export function LineChart({
  series,
  xLabel,
  yLabel,
  height = 180,
  xDomain,
  yDomain,
  cursorX,
  onHoverX,
  refY,
  title,
}: {
  series: Series[]
  xLabel?: string
  yLabel?: string
  height?: number
  xDomain?: [number, number]
  yDomain?: [number, number]
  cursorX?: number | null
  onHoverX?: (x: number | null) => void
  refY?: { y: number; label: string }[]
  title?: string
}) {
  const W = 520
  const H = height
  const m = { l: 44, r: 12, t: 10, b: 30 }
  const iw = W - m.l - m.r
  const ih = H - m.t - m.b
  const [hover, setHover] = useState<number | null>(null)
  const [table, setTable] = useState(false)
  const svgRef = useRef<SVGSVGElement>(null)

  const { x0, x1, y0, y1 } = useMemo(() => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
    for (const s of series)
      for (const [x, y] of s.points) {
        if (!isFinite(x) || !isFinite(y)) continue
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
      }
    if (xDomain) [x0, x1] = xDomain
    if (yDomain) [y0, y1] = yDomain
    if (!isFinite(x0)) { x0 = 0; x1 = 1 }
    if (!isFinite(y0)) { y0 = 0; y1 = 1 }
    if (!yDomain) {
      const pad = (y1 - y0) * 0.08 || 1
      y0 = y0 >= 0 && y0 - pad < 0 ? 0 : y0 - pad
      y1 += pad
    }
    return { x0, x1, y0, y1 }
  }, [series, xDomain, yDomain])

  const sx = (x: number) => m.l + ((x - x0) / (x1 - x0 || 1)) * iw
  const sy = (y: number) => m.t + ih - ((y - y0) / (y1 - y0 || 1)) * ih
  const xt = niceTicks(x0, x1, 6)
  const yt = niceTicks(y0, y1, 4)

  const path = (pts: [number, number][]) => {
    let d = ''
    let pen = false
    for (const [x, y] of pts) {
      if (!isFinite(y) || y < y0 - (y1 - y0) * 2 || y > y1 + (y1 - y0) * 2) { pen = false; continue }
      d += `${pen ? 'L' : 'M'}${sx(x).toFixed(1)},${sy(Math.min(y1 + (y1 - y0), Math.max(y0 - (y1 - y0), y))).toFixed(1)}`
      pen = true
    }
    return d
  }

  const nearest = (s: Series, x: number) => {
    let best: [number, number] | null = null
    let bd = Infinity
    for (const p of s.points) {
      const d = Math.abs(p[0] - x)
      if (d < bd) { bd = d; best = p }
    }
    return best
  }

  const activeX = hover ?? cursorX ?? null

  const onMove = (e: React.PointerEvent) => {
    const r = svgRef.current!.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W
    if (px < m.l || px > W - m.r) { setHover(null); onHoverX?.(null); return }
    const x = x0 + ((px - m.l) / iw) * (x1 - x0)
    setHover(x)
    onHoverX?.(x)
  }

  return (
    <div className="w-full">
      <div className="mb-1 flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
          {title && <span className="font-semibold text-fg">{title}</span>}
          {series.length >= 2 &&
            series.map((s) => (
              <span key={s.name} className="inline-flex items-center gap-1.5">
                <svg width="16" height="8"><line x1="0" y1="4" x2="16" y2="4" stroke={s.color} strokeWidth="2" strokeDasharray={s.dashed ? '4 3' : undefined} strokeLinecap="round" /></svg>
                {s.name}
              </span>
            ))}
        </div>
        <button className="text-[11px] text-muted underline-offset-2 hover:text-fg hover:underline" onClick={() => setTable((t) => !t)}>
          {table ? 'График' : 'Таблица'}
        </button>
      </div>
      {table ? (
        <div className="scroll-thin max-h-[220px] overflow-auto rounded-lg border border-line text-xs">
          <table className="w-full font-mono tabular-nums">
            <thead className="sticky top-0 bg-panel-2 text-muted">
              <tr>
                <th className="px-2 py-1 text-left">{xLabel ?? 'x'}</th>
                {series.map((s) => <th key={s.name} className="px-2 py-1 text-right">{s.name}</th>)}
              </tr>
            </thead>
            <tbody>
              {(series[0]?.points ?? []).filter((_, i, a) => i % Math.max(1, Math.floor(a.length / 25)) === 0).map(([x]) => (
                <tr key={x} className="border-t border-line">
                  <td className="px-2 py-0.5">{fmt(x)}</td>
                  {series.map((s) => <td key={s.name} className="px-2 py-0.5 text-right">{fmt(nearest(s, x)?.[1] ?? NaN)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="relative">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            className="w-full touch-none select-none"
            onPointerMove={onMove}
            onPointerLeave={() => { setHover(null); onHoverX?.(null) }}
            role="img"
            aria-label={title ?? yLabel}
          >
            {yt.map((v) => (
              <g key={'y' + v}>
                <line x1={m.l} x2={W - m.r} y1={sy(v)} y2={sy(v)} stroke="var(--c-grid)" strokeWidth="1" />
                <text x={m.l - 6} y={sy(v) + 3.5} textAnchor="end" fontSize="10" fill="var(--c-muted)">{fmt(v, 1)}</text>
              </g>
            ))}
            {xt.map((v) => (
              <text key={'x' + v} x={sx(v)} y={H - m.b + 14} textAnchor="middle" fontSize="10" fill="var(--c-muted)">{fmt(v, 1)}</text>
            ))}
            {y0 < 0 && y1 > 0 && <line x1={m.l} x2={W - m.r} y1={sy(0)} y2={sy(0)} stroke="var(--c-muted)" strokeOpacity=".5" strokeWidth="1" />}
            {refY?.map((r) => (
              <g key={r.label}>
                <line x1={m.l} x2={W - m.r} y1={sy(r.y)} y2={sy(r.y)} stroke="var(--c-muted)" strokeWidth="1.5" strokeDasharray="6 4" />
                <text x={W - m.r} y={sy(r.y) - 4} textAnchor="end" fontSize="10" fill="var(--c-muted)">{r.label}</text>
              </g>
            ))}
            {xLabel && <text x={W - m.r} y={H - 3} textAnchor="end" fontSize="10" fill="var(--c-muted)">{xLabel}</text>}
            {yLabel && <text x={4} y={m.t + 2} fontSize="10" fill="var(--c-muted)" dominantBaseline="hanging">{yLabel}</text>}
            {series.map((s) => (
              <path key={s.name} d={path(s.points)} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.dashed ? '5 4' : undefined} />
            ))}
            {activeX !== null && activeX >= x0 && activeX <= x1 && (
              <g pointerEvents="none">
                <line x1={sx(activeX)} x2={sx(activeX)} y1={m.t} y2={m.t + ih} stroke="var(--c-muted)" strokeWidth="1" />
                {series.map((s) => {
                  const p = nearest(s, activeX)
                  if (!p || !isFinite(p[1]) || p[1] < y0 || p[1] > y1) return null
                  return <circle key={s.name} cx={sx(p[0])} cy={sy(p[1])} r="4.5" fill={s.color} stroke="var(--c-panel)" strokeWidth="2" />
                })}
              </g>
            )}
          </svg>
          {hover !== null && (
            <div
              className="pointer-events-none absolute top-1 z-10 rounded-lg border border-line bg-panel px-2.5 py-1.5 text-[11px] shadow-lg"
              style={{ left: `${Math.min(70, Math.max(8, ((sx(hover) / W) * 100)))}%` }}
            >
              <div className="font-mono text-muted">{xLabel ?? 'x'} = {fmt(hover)}</div>
              {series.map((s) => {
                const p = nearest(s, hover)
                return (
                  <div key={s.name} className="flex items-center gap-1.5 font-mono">
                    <span className="inline-block h-2 w-2 rounded-full" style={{ background: s.color }} />
                    <span className="text-muted">{s.name}</span>
                    <span className="ml-auto pl-2 text-fg">{fmt(p?.[1] ?? NaN)}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
