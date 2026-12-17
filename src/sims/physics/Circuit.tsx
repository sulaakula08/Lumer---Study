import { useEffect, useMemo, useRef, useState } from 'react'
import { Readout, Segmented, Slider } from '../../components/Controls'
import { actions } from '../../lib/progress'

/* DC circuit builder.
   Components sit on the edges of a node grid. The circuit is solved by
   nodal analysis: each battery is a Norton source (EMF with a small
   internal resistance), wires are 1 mΩ, every node leaks 1 µS to ground
   so floating pieces stay solvable. */

type Kind = 'wire' | 'resistor' | 'bulb' | 'battery' | 'switch'
interface Comp { kind: Kind; value: number; closed?: boolean; flip?: boolean }
type Tool = Kind | 'erase'

const COLS = 6
const ROWS = 4
const SP = 92
const PAD = 46
const R_INT = 0.05

const nodeId = (r: number, c: number) => r * COLS + c
const edgeNodes = (key: string): [number, number] => {
  const [d, r, c] = key.split('-')
  const R = +r, C = +c
  return d === 'h' ? [nodeId(R, C), nodeId(R, C + 1)] : [nodeId(R, C), nodeId(R + 1, C)]
}
const nodeXY = (n: number) => [PAD + (n % COLS) * SP, PAD + Math.floor(n / COLS) * SP] as const

const PRESETS: Record<string, Record<string, Comp>> = {
  series: {
    'v-0-0': { kind: 'wire', value: 0 }, 'v-1-0': { kind: 'battery', value: 6 },
    'h-0-0': { kind: 'wire', value: 0 }, 'h-0-1': { kind: 'bulb', value: 10 }, 'h-0-2': { kind: 'switch', value: 0, closed: true }, 'h-0-3': { kind: 'resistor', value: 20 },
    'v-0-4': { kind: 'wire', value: 0 }, 'v-1-4': { kind: 'wire', value: 0 },
    'h-2-0': { kind: 'wire', value: 0 }, 'h-2-1': { kind: 'wire', value: 0 }, 'h-2-2': { kind: 'wire', value: 0 }, 'h-2-3': { kind: 'wire', value: 0 },
  },
  parallel: {
    'v-0-0': { kind: 'battery', value: 6 },
    'h-0-0': { kind: 'wire', value: 0 }, 'h-0-1': { kind: 'wire', value: 0 }, 'h-0-2': { kind: 'wire', value: 0 },
    'h-1-0': { kind: 'wire', value: 0 }, 'h-1-1': { kind: 'wire', value: 0 }, 'h-1-2': { kind: 'wire', value: 0 },
    'v-0-1': { kind: 'bulb', value: 10 }, 'v-0-2': { kind: 'bulb', value: 10 }, 'v-0-3': { kind: 'bulb', value: 10 },
  },
  mixed: {
    'v-0-0': { kind: 'wire', value: 0 }, 'v-1-0': { kind: 'battery', value: 9 },
    'h-0-0': { kind: 'resistor', value: 10 }, 'h-0-1': { kind: 'wire', value: 0 },
    'v-0-2': { kind: 'bulb', value: 10 }, 'v-1-2': { kind: 'wire', value: 0 },
    'h-0-2': { kind: 'wire', value: 0 }, 'v-0-3': { kind: 'bulb', value: 10 }, 'v-1-3': { kind: 'wire', value: 0 },
    'h-2-0': { kind: 'wire', value: 0 }, 'h-2-1': { kind: 'wire', value: 0 }, 'h-2-2': { kind: 'wire', value: 0 },
  },
  empty: {},
}

function solve(comps: Record<string, Comp>) {
  const N = ROWS * COLS
  const G = Array.from({ length: N }, () => new Float64Array(N))
  const I = new Float64Array(N)
  const stamp = (a: number, b: number, g: number) => {
    G[a][a] += g; G[b][b] += g; G[a][b] -= g; G[b][a] -= g
  }
  for (let i = 0; i < N; i++) G[i][i] += 1e-6
  for (const [k, c] of Object.entries(comps)) {
    const [a0, b0] = edgeNodes(k)
    const [a, b] = c.flip ? [b0, a0] : [a0, b0]
    if (c.kind === 'wire' || (c.kind === 'switch' && c.closed)) stamp(a, b, 1000)
    else if (c.kind === 'resistor' || c.kind === 'bulb') stamp(a, b, 1 / c.value)
    else if (c.kind === 'battery') {
      stamp(a, b, 1 / R_INT)
      I[b] += c.value / R_INT
      I[a] -= c.value / R_INT
    }
  }
  // Gaussian elimination with partial pivoting
  const A = G.map((row, i) => [...row, I[i]])
  for (let col = 0; col < N; col++) {
    let piv = col
    for (let r = col + 1; r < N; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r
    ;[A[col], A[piv]] = [A[piv], A[col]]
    const d = A[col][col]
    if (Math.abs(d) < 1e-14) continue
    for (let r = col + 1; r < N; r++) {
      const f = A[r][col] / d
      if (!f) continue
      for (let k = col; k <= N; k++) A[r][k] -= f * A[col][k]
    }
  }
  const V = new Float64Array(N)
  for (let r = N - 1; r >= 0; r--) {
    let s = A[r][N]
    for (let k = r + 1; k < N; k++) s -= A[r][k] * V[k]
    V[r] = Math.abs(A[r][r]) < 1e-14 ? 0 : s / A[r][r]
  }
  const res: Record<string, { I: number; U: number; P: number }> = {}
  for (const [k, c] of Object.entries(comps)) {
    const [a0, b0] = edgeNodes(k)
    const [a, b] = c.flip ? [b0, a0] : [a0, b0]
    const U = V[a] - V[b]
    let cur = 0
    if (c.kind === 'wire' || (c.kind === 'switch' && c.closed)) cur = U * 1000
    else if (c.kind === 'resistor' || c.kind === 'bulb') cur = U / c.value
    else if (c.kind === 'battery') cur = (c.value - (V[b] - V[a])) / R_INT
    // report current along the edge's geometric direction (a0 → b0)
    const geo = c.flip ? -cur : cur
    res[k] = { I: Math.abs(geo) < 1e-6 ? 0 : geo, U: Math.abs(U), P: Math.abs(U * cur) }
  }
  return res
}

const TOOLS: { id: Tool; name: string }[] = [
  { id: 'wire', name: 'Провод' },
  { id: 'resistor', name: 'Резистор' },
  { id: 'bulb', name: 'Лампа' },
  { id: 'battery', name: 'Источник' },
  { id: 'switch', name: 'Ключ' },
  { id: 'erase', name: 'Ластик' },
]

const defaults: Record<Kind, Comp> = {
  wire: { kind: 'wire', value: 0 },
  resistor: { kind: 'resistor', value: 10 },
  bulb: { kind: 'bulb', value: 10 },
  battery: { kind: 'battery', value: 6 },
  switch: { kind: 'switch', value: 0, closed: true },
}

const TASKS = [
  { text: 'Соберите замкнутую цепь, в которой горит хотя бы одна лампа.', ok: (c: Record<string, Comp>, r: ReturnType<typeof solve>) => Object.entries(c).some(([k, x]) => x.kind === 'bulb' && Math.abs(r[k].I) > 0.05) },
  { text: 'Добейтесь тока через источник 0,6 А (±0,03 А).', ok: (c: Record<string, Comp>, r: ReturnType<typeof solve>) => { const b = Object.entries(c).filter(([, x]) => x.kind === 'battery'); return b.length === 1 && Math.abs(Math.abs(r[b[0][0]].I) - 0.6) <= 0.03 } },
  { text: 'Получите общее сопротивление внешней цепи 5 Ом из резисторов или ламп по 10 Ом.', ok: (c: Record<string, Comp>, r: ReturnType<typeof solve>) => { const b = Object.entries(c).filter(([, x]) => x.kind === 'battery'); if (b.length !== 1) return false; const I = Math.abs(r[b[0][0]].I); if (I < 0.01) return false; const Rt = b[0][1].value / I - R_INT; return Math.abs(Rt - 5) / 5 < 0.03 } },
]

export default function Circuit() {
  const [comps, setComps] = useState<Record<string, Comp>>(PRESETS.series)
  const [tool, setTool] = useState<Tool>('wire')
  const [sel, setSel] = useState<string | null>('h-0-1')
  const [flow, setFlow] = useState<'current' | 'electrons'>('current')
  const [done, setDone] = useState<boolean[]>([false, false, false])
  const res = useMemo(() => solve(comps), [comps])
  const phase = useRef<Record<string, number>>({})
  const [, force] = useState(0)

  // animate charges
  useEffect(() => {
    let raf = 0, last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      for (const k of Object.keys(comps)) {
        const I = res[k]?.I ?? 0
        const v = Math.sign(I) * Math.min(2.5, Math.sqrt(Math.abs(I)) * 1.6) * (flow === 'electrons' ? -1 : 1)
        phase.current[k] = ((phase.current[k] ?? 0) + v * dt + 1) % 1
      }
      force((x) => (x + 1) % 1e6)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [comps, res, flow])

  useEffect(() => {
    const nd = TASKS.map((t, i) => done[i] || t.ok(comps, res))
    nd.forEach((v, i) => { if (v && !done[i]) actions.addXp(15) })
    if (nd.some((v, i) => v !== done[i])) setDone(nd)
  }, [comps, res, done])

  const battery = Object.entries(comps).find(([, c]) => c.kind === 'battery')
  const short = battery && Math.abs(res[battery[0]]?.I ?? 0) > 20

  const clickEdge = (k: string) => {
    if (tool === 'erase') {
      const n = { ...comps }
      delete n[k]
      setComps(n)
      setSel(null)
      return
    }
    const cur = comps[k]
    if (cur && cur.kind === tool) { setSel(k); return }
    setComps({ ...comps, [k]: { ...defaults[tool] } })
    setSel(k)
  }

  const update = (k: string, patch: Partial<Comp>) => setComps({ ...comps, [k]: { ...comps[k], ...patch } })

  const edges: string[] = []
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS - 1; c++) edges.push(`h-${r}-${c}`)
  for (let r = 0; r < ROWS - 1; r++) for (let c = 0; c < COLS; c++) edges.push(`v-${r}-${c}`)

  const W = PAD * 2 + SP * (COLS - 1)
  const H = PAD * 2 + SP * (ROWS - 1)
  const selC = sel ? comps[sel] : null
  const selR = sel ? res[sel] : null

  return (
    <div className="grid gap-3" style={{ ['--accent' as string]: 'var(--ink-phys)' }}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1">
          {TOOLS.map((t) => (
            <button key={t.id} className={`btn btn-sm ${tool === t.id ? 'btn-on' : ''}`} onClick={() => setTool(t.id)}>
              <ToolIcon kind={t.id} />
              {t.name}
            </button>
          ))}
        </div>
        <div className="ml-auto flex flex-wrap gap-1">
          <select value="" onChange={(e) => { if (e.target.value) { setComps(PRESETS[e.target.value]); setSel(null) } }} aria-label="Готовые схемы">
            <option value="">Готовые схемы…</option>
            <option value="series">Последовательная</option>
            <option value="parallel">Параллельная</option>
            <option value="mixed">Смешанная</option>
            <option value="empty">Пустое поле</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-md border border-line bg-panel">
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full min-w-[520px] select-none" role="img" aria-label="Поле для сборки цепи">
          {/* nodes */}
          {Array.from({ length: ROWS * COLS }, (_, n) => {
            const [x, y] = nodeXY(n)
            return <circle key={n} cx={x} cy={y} r="3" fill="var(--c-border)" />
          })}
          {edges.map((k) => {
            const [a, b] = edgeNodes(k)
            const [x1, y1] = nodeXY(a)
            const [x2, y2] = nodeXY(b)
            const c = comps[k]
            const r = res[k]
            return (
              <g key={k} onClick={() => clickEdge(k)} className="cursor-pointer">
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth="26" />
                {!c && <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--c-border)" strokeWidth="1" strokeDasharray="3 5" className="opacity-60 hover:opacity-100" />}
                {c && <Symbol c={c} x1={x1} y1={y1} x2={x2} y2={y2} sel={sel === k} I={r?.I ?? 0} P={r?.P ?? 0} />}
                {c && r && Math.abs(r.I) > 0.002 && <Charges x1={x1} y1={y1} x2={x2} y2={y2} phase={phase.current[k] ?? 0} flow={flow} />}
              </g>
            )
          })}
        </svg>
      </div>

      {short && <div className="rounded border border-bad px-3 py-2 text-sm text-bad">Короткое замыкание: источник замкнут проводом, ток огромный. В реальной цепи провода бы раскалились.</div>}

      <div className="grid gap-3 md:grid-cols-[1.2fr_1fr]">
        <div className="rounded-md border border-line bg-panel p-4">
          {selC && selR && sel ? (
            <div className="grid gap-3">
              <div className="flex items-center justify-between">
                <div className="font-semibold">{TOOLS.find((t) => t.id === selC.kind)?.name}</div>
                <button className="btn btn-sm" onClick={() => { const n = { ...comps }; delete n[sel]; setComps(n); setSel(null) }}>Удалить</button>
              </div>
              {(selC.kind === 'resistor' || selC.kind === 'bulb') && <Slider label="Сопротивление R" value={selC.value} min={1} max={100} unit=" Ом" onChange={(v) => update(sel, { value: v })} />}
              {selC.kind === 'battery' && (
                <>
                  <Slider label="ЭДС источника ℰ" value={selC.value} min={1} max={12} step={0.5} unit=" В" onChange={(v) => update(sel, { value: v })} />
                  <button className="btn btn-sm w-fit" onClick={() => update(sel, { flip: !selC.flip })}>Поменять полярность</button>
                </>
              )}
              {selC.kind === 'switch' && <button className="btn btn-sm w-fit" onClick={() => update(sel, { closed: !selC.closed })}>{selC.closed ? 'Разомкнуть ключ' : 'Замкнуть ключ'}</button>}
              <div className="grid grid-cols-3 gap-2">
                <Readout label="Сила тока I" value={Math.abs(selR.I).toFixed(3)} unit="А" />
                <Readout label="Напряжение U" value={selC.kind === 'wire' ? '≈ 0' : selR.U.toFixed(2)} unit="В" />
                <Readout label="Мощность P" value={selC.kind === 'wire' ? '≈ 0' : selR.P.toFixed(2)} unit="Вт" />
              </div>
              {(selC.kind === 'resistor' || selC.kind === 'bulb') && (
                <div className="text-sm text-muted">Закон Ома: I = U / R = {selR.U.toFixed(2)} / {selC.value} = {(selR.U / selC.value).toFixed(3)} А</div>
              )}
            </div>
          ) : (
            <div className="text-sm text-muted">Выберите инструмент и нажмите на любой отрезок сетки, чтобы поставить элемент. Нажмите на элемент, чтобы увидеть ток, напряжение и мощность.</div>
          )}
          <div className="mt-3 flex items-center gap-2 text-sm">
            <span className="text-muted">Показывать движение:</span>
            <Segmented value={flow} onChange={setFlow} options={[{ value: 'current', label: 'ток (+ → −)' }, { value: 'electrons', label: 'электроны' }]} />
          </div>
        </div>
        <div className="rounded-md border border-line bg-panel p-4">
          <div className="mb-2 font-semibold">Задания</div>
          <ol className="grid gap-2 text-sm">
            {TASKS.map((t, i) => (
              <li key={i} className={`flex gap-2 rounded border px-3 py-2 ${done[i] ? 'border-good' : 'border-line'}`}>
                <span className={`mt-0.5 inline-flex h-5 w-5 flex-none items-center justify-center rounded-full border text-xs ${done[i] ? 'border-good bg-good text-[var(--c-bg)]' : 'border-line text-muted'}`}>{done[i] ? '✓' : i + 1}</span>
                <span>{t.text}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  )
}

function Charges({ x1, y1, x2, y2, phase, flow }: { x1: number; y1: number; x2: number; y2: number; phase: number; flow: string }) {
  const dots = [0, 1 / 3, 2 / 3].map((o) => (phase + o) % 1)
  return (
    <g pointerEvents="none">
      {dots.map((t, i) => (
        <circle key={i} cx={x1 + (x2 - x1) * t} cy={y1 + (y2 - y1) * t} r="3" fill={flow === 'electrons' ? 'var(--s1)' : 'var(--s4)'} stroke="var(--c-panel)" strokeWidth="1.5" />
      ))}
    </g>
  )
}

/* Symbols follow the GOST / IEC school drawings: resistor is a rectangle,
   lamp is a circle with a cross, source is a long + short plate. */
function Symbol({ c, x1, y1, x2, y2, sel, I, P }: { c: Comp; x1: number; y1: number; x2: number; y2: number; sel: boolean; I: number; P: number }) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2
  const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI
  const ink = sel ? 'var(--accent)' : 'var(--c-fg)'
  const L = Math.hypot(x2 - x1, y2 - y1) / 2
  const sw = 2
  const lead = (gap: number) => (
    <>
      <line x1={-L} y1={0} x2={-gap} y2={0} stroke={ink} strokeWidth={sw} />
      <line x1={gap} y1={0} x2={L} y2={0} stroke={ink} strokeWidth={sw} />
    </>
  )
  let body: React.ReactNode = null
  let label = ''
  if (c.kind === 'wire') body = <line x1={-L} y1={0} x2={L} y2={0} stroke={ink} strokeWidth={sw} />
  if (c.kind === 'resistor') {
    body = <>{lead(18)}<rect x={-18} y={-7} width={36} height={14} fill="var(--c-panel)" stroke={ink} strokeWidth={sw} /></>
    label = `${c.value} Ом`
  }
  if (c.kind === 'bulb') {
    const glow = Math.min(1, P / 4)
    body = (
      <>
        {lead(13)}
        <circle r={13 + glow * 12} fill="#ffc94a" opacity={glow * 0.45} />
        <circle r="13" fill={glow > 0.02 ? `rgba(255,201,74,${0.25 + glow * 0.75})` : 'var(--c-panel)'} stroke={ink} strokeWidth={sw} />
        <line x1="-9" y1="-9" x2="9" y2="9" stroke={ink} strokeWidth={sw} />
        <line x1="-9" y1="9" x2="9" y2="-9" stroke={ink} strokeWidth={sw} />
      </>
    )
    label = `${c.value} Ом`
  }
  if (c.kind === 'battery') {
    // + plate is the long one, on the end the source drives current toward
    const plus = c.flip ? -1 : 1
    body = (
      <>
        {lead(6)}
        <line x1={6 * plus} y1={-15} x2={6 * plus} y2={15} stroke={ink} strokeWidth={sw} />
        <line x1={-6 * plus} y1={-8} x2={-6 * plus} y2={8} stroke={ink} strokeWidth={sw * 2} />
        <text x={16 * plus} y={-12} fontSize="12" textAnchor="middle" fill="var(--c-muted)" transform={`rotate(${-ang} ${16 * plus} -12)`}>+</text>
      </>
    )
    label = `${c.value} В`
  }
  if (c.kind === 'switch') {
    body = (
      <>
        {lead(14)}
        <circle cx={-14} r="2.5" fill={ink} />
        <circle cx={14} r="2.5" fill={ink} />
        <line x1={-14} y1={0} x2={c.closed ? 14 : 10} y2={c.closed ? 0 : -14} stroke={ink} strokeWidth={sw} />
      </>
    )
    label = c.closed ? 'замкнут' : 'разомкнут'
  }
  const vertical = Math.abs(ang) > 45
  return (
    <g>
      <g transform={`translate(${mx} ${my}) rotate(${ang})`}>{body}</g>
      {label && (
        <text x={mx + (vertical ? 22 : 0)} y={my + (vertical ? 4 : -20)} fontSize="12" textAnchor={vertical ? 'start' : 'middle'} fill="var(--c-muted)" fontFamily="IBM Plex Sans">
          {label}
          {Math.abs(I) > 0.001 && c.kind !== 'wire' ? ` · ${Math.abs(I).toFixed(2)} А` : ''}
        </text>
      )}
    </g>
  )
}

function ToolIcon({ kind }: { kind: Tool }) {
  const s = { stroke: 'currentColor', strokeWidth: 1.6, fill: 'none' }
  return (
    <svg width="22" height="12" viewBox="0 0 22 12" aria-hidden>
      {kind === 'wire' && <line x1="1" y1="6" x2="21" y2="6" {...s} />}
      {kind === 'resistor' && <><line x1="1" y1="6" x2="5" y2="6" {...s} /><rect x="5" y="2" width="12" height="8" {...s} /><line x1="17" y1="6" x2="21" y2="6" {...s} /></>}
      {kind === 'bulb' && <><line x1="1" y1="6" x2="6" y2="6" {...s} /><circle cx="11" cy="6" r="5" {...s} /><path d="M7.5 2.5l7 7M14.5 2.5l-7 7" {...s} /><line x1="16" y1="6" x2="21" y2="6" {...s} /></>}
      {kind === 'battery' && <><line x1="1" y1="6" x2="9" y2="6" {...s} /><line x1="9" y1="0.5" x2="9" y2="11.5" {...s} /><line x1="13" y1="3" x2="13" y2="9" stroke="currentColor" strokeWidth="3" /><line x1="13" y1="6" x2="21" y2="6" {...s} /></>}
      {kind === 'switch' && <><line x1="1" y1="6" x2="6" y2="6" {...s} /><line x1="6" y1="6" x2="15" y2="1" {...s} /><line x1="16" y1="6" x2="21" y2="6" {...s} /></>}
      {kind === 'erase' && <path d="M4 10h14M7 10l-3-3 6-6 6 6-3 3" {...s} />}
    </svg>
  )
}
