import { useEffect, useMemo, useState } from 'react'
import { Plot, samplePath, type Scales } from '../../components/Plot'
import { Segmented, Slider } from '../../components/Controls'
import { Tex } from '../../components/Tex'
import { actions } from '../../lib/progress'
import { fmtN } from './Quadratic'

/* Systems of equations and inequalities with two variables, solved graphically,
   plus a substitution / addition trainer for linear systems. */

type Kind = 'line' | 'parab' | 'circle' | 'hyper'
interface Curve { kind: Kind; p: number; q: number; r: number }
type Rel = '=' | '>' | '<'

const KIND_LABEL: Record<Kind, string> = { line: 'прямая', parab: 'парабола', circle: 'окружность', hyper: 'гипербола' }

// implicit F(x, y): zero on the curve, positive "above/outside"
function F(c: Curve, x: number, y: number) {
  switch (c.kind) {
    case 'line': return y - (c.p * x + c.q)
    case 'parab': return y - (c.r * (x - c.p) ** 2 + c.q)
    case 'circle': return (x - c.p) ** 2 + (y - c.q) ** 2 - c.r * c.r
    case 'hyper': return y - c.p / x - c.q
  }
}
function texOf(c: Curve, rel: Rel) {
  const R = rel === '=' ? '=' : rel
  const n = (v: number, first = false) => (v === 0 ? '' : `${v < 0 ? ' - ' : first ? '' : ' + '}${fmtN(Math.abs(v))}`)
  switch (c.kind) {
    case 'line': return `y ${R} ${c.p === 0 ? '' : (c.p === 1 ? '' : c.p === -1 ? '-' : fmtN(c.p)) + 'x'}${c.p === 0 ? fmtN(c.q) : n(c.q)}`
    case 'parab': return `y ${R} ${c.r === 1 ? '' : c.r === -1 ? '-' : fmtN(c.r)}${c.p === 0 ? 'x^2' : `(x${n(-c.p)})^2`}${n(c.q)}`
    case 'circle': {
      const rel2 = rel === '=' ? '=' : rel === '>' ? '>' : '<'
      return `${c.p === 0 ? 'x^2' : `(x${n(-c.p)})^2`} + ${c.q === 0 ? 'y^2' : `(y${n(-c.q)})^2`} ${rel2} ${fmtN(c.r * c.r)}`
    }
    case 'hyper': return `y ${R} \\frac{${fmtN(c.p)}}{x}${n(c.q)}`
  }
}
const DEF: Record<Kind, Curve> = {
  line: { kind: 'line', p: 1, q: 1, r: 0 },
  parab: { kind: 'parab', p: 0, q: -2, r: 1 },
  circle: { kind: 'circle', p: 0, q: 0, r: 3 },
  hyper: { kind: 'hyper', p: 4, q: 0, r: 0 },
}

function intersections(a: Curve, b: Curve, xd: [number, number], yd: [number, number]) {
  const N = 90
  const out: [number, number][] = []
  const dx = (xd[1] - xd[0]) / N, dy = (yd[1] - yd[0]) / N
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x0 = xd[0] + i * dx, y0 = yd[0] + j * dy
    const cs = [[x0, y0], [x0 + dx, y0], [x0, y0 + dy], [x0 + dx, y0 + dy]]
    const fa = cs.map(([x, y]) => F(a, x, y)), fb = cs.map(([x, y]) => F(b, x, y))
    if (!(Math.min(...fa) <= 0 && Math.max(...fa) >= 0 && Math.min(...fb) <= 0 && Math.max(...fb) >= 0)) continue
    if (fa.some((v) => !isFinite(v)) || fb.some((v) => !isFinite(v))) continue
    let x = x0 + dx / 2, y = y0 + dy / 2
    for (let k = 0; k < 30; k++) {
      const e = 1e-6
      const f1 = F(a, x, y), f2 = F(b, x, y)
      const a11 = (F(a, x + e, y) - f1) / e, a12 = (F(a, x, y + e) - f1) / e
      const a21 = (F(b, x + e, y) - f2) / e, a22 = (F(b, x, y + e) - f2) / e
      const det = a11 * a22 - a12 * a21
      if (Math.abs(det) < 1e-12) break
      x -= (f1 * a22 - f2 * a12) / det
      y -= (a11 * f2 - a21 * f1) / det
    }
    if (Math.abs(F(a, x, y)) < 1e-6 && Math.abs(F(b, x, y)) < 1e-6 && x > xd[0] && x < xd[1] && y > yd[0] && y < yd[1] && !out.some(([u, v]) => Math.hypot(u - x, v - y) < 1e-3)) out.push([x, y])
  }
  return out.sort((p, q) => p[0] - q[0])
}

function CurvePath({ c, s, color, dashed }: { c: Curve; s: Scales; color: string; dashed?: boolean }) {
  if (c.kind === 'circle') return <circle cx={s.X(c.p)} cy={s.Y(c.q)} r={Math.abs(s.X(c.r) - s.X(0))} fill="none" stroke={color} strokeWidth="2.5" strokeDasharray={dashed ? '7 5' : undefined} />
  const f = (x: number) => c.kind === 'line' ? c.p * x + c.q : c.kind === 'parab' ? c.r * (x - c.p) ** 2 + c.q : Math.abs(x) < 1e-9 ? NaN : c.p / x + c.q
  return <path d={samplePath(f, s, 900)} fill="none" stroke={color} strokeWidth="2.5" strokeDasharray={dashed ? '7 5' : undefined} />
}

function CurveControls({ c, set, color, rel, setRel, ineq }: { c: Curve; set: (c: Curve) => void; color: string; rel: Rel; setRel: (r: Rel) => void; ineq: boolean }) {
  const lab = c.kind === 'line' ? ['k — наклон', 'b — сдвиг'] : c.kind === 'parab' ? ['x₀ вершины', 'y₀ вершины', 'a'] : c.kind === 'circle' ? ['x центра', 'y центра', 'радиус R'] : ['k (числитель)', 'сдвиг вверх']
  return (
    <div className="grid gap-3 rounded-md border bg-panel p-4" style={{ borderColor: color }}>
      <div className="flex flex-wrap items-center gap-2">
        <Segmented value={c.kind} onChange={(k) => set(DEF[k])} options={(Object.keys(KIND_LABEL) as Kind[]).map((k) => ({ value: k, label: KIND_LABEL[k] }))} />
        {ineq && <Segmented value={rel} onChange={setRel} options={[{ value: '=', label: '=' }, { value: '>', label: '>' }, { value: '<', label: '<' }]} />}
      </div>
      <div className="text-lg"><Tex tex={texOf(c, ineq ? rel : '=')} /></div>
      <Slider label={lab[0]} value={c.p} min={c.kind === 'hyper' ? -8 : -6} max={c.kind === 'hyper' ? 8 : 6} step={c.kind === 'line' ? 0.5 : 1} onChange={(v) => set({ ...c, p: c.kind === 'hyper' && v === 0 ? 1 : v })} />
      <Slider label={lab[1]} value={c.q} min={-6} max={6} step={1} onChange={(v) => set({ ...c, q: v })} />
      {lab[2] && <Slider label={lab[2]} value={c.r} min={c.kind === 'circle' ? 1 : -2} max={c.kind === 'circle' ? 6 : 2} step={c.kind === 'circle' ? 1 : 0.5} onChange={(v) => set({ ...c, r: v === 0 ? 0.5 : v })} />}
    </div>
  )
}

export default function Systems() {
  const [mode, setMode] = useState<'graph' | 'ineq' | 'train'>('graph')
  const [A, setA] = useState<Curve>({ kind: 'line', p: 1, q: 1, r: 0 })
  const [B, setB] = useState<Curve>({ kind: 'circle', p: 0, q: 0, r: 3 })
  const [ra, setRa] = useState<Rel>('>')
  const [rb, setRb] = useState<Rel>('<')
  const xd: [number, number] = [-8, 8]
  const yd: [number, number] = [-6, 6]
  const pts = useMemo(() => intersections(A, B, xd, yd), [A, B]) // eslint-disable-line react-hooks/exhaustive-deps

  // shaded region for inequalities: coarse cells
  const cells = useMemo(() => {
    if (mode !== 'ineq') return []
    const out: [number, number][] = []
    const nx = 80, ny = 60
    const ok = (c: Curve, r: Rel, x: number, y: number) => r === '=' ? true : r === '>' ? F(c, x, y) > 0 : F(c, x, y) < 0
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const x = xd[0] + ((i + 0.5) * (xd[1] - xd[0])) / nx, y = yd[0] + ((j + 0.5) * (yd[1] - yd[0])) / ny
      if (ok(A, ra, x, y) && ok(B, rb, x, y)) out.push([i, j])
    }
    return out
  }, [mode, A, B, ra, rb]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="grid gap-3" style={{ ['--accent' as string]: 'var(--ink-math)' }}>
      <Segmented value={mode} onChange={setMode} options={[
        { value: 'graph', label: 'Графический способ' },
        { value: 'ineq', label: 'Системы неравенств' },
        { value: 'train', label: 'Подстановка и сложение' },
      ]} />

      {mode !== 'train' ? (
        <>
          <div className="relative overflow-hidden rounded-md border border-line bg-panel">
            <Plot xd={xd} yd={yd} height={420}>
              {(s) => (
                <>
                  {mode === 'ineq' && cells.map(([i, j]) => (
                    <rect key={i * 100 + j} x={(i * s.W) / 80} y={s.H - ((j + 1) * s.H) / 60} width={s.W / 80 + 0.5} height={s.H / 60 + 0.5} fill="var(--accent)" opacity=".16" />
                  ))}
                  <CurvePath c={A} s={s} color="var(--s1)" dashed={mode === 'ineq' && ra !== '='} />
                  <CurvePath c={B} s={s} color="var(--s2)" dashed={mode === 'ineq' && rb !== '='} />
                  {mode === 'graph' && pts.map(([x, y], i) => (
                    <g key={i} style={{ animation: 'pop .35s both' }}>
                      <circle cx={s.X(x)} cy={s.Y(y)} r="11" fill="var(--accent)" opacity=".18" />
                      <circle cx={s.X(x)} cy={s.Y(y)} r="6" fill="var(--accent)" stroke="var(--c-panel)" strokeWidth="2" />
                      <text x={s.X(x) + 10} y={s.Y(y) - 10} fontSize="12" fill="var(--c-fg)" fontFamily="IBM Plex Mono">({fmtN(x).replace('{,}', ',')}; {fmtN(y).replace('{,}', ',')})</text>
                    </g>
                  ))}
                </>
              )}
            </Plot>
            <style>{'@keyframes pop{from{transform:scale(.2);opacity:0}to{transform:scale(1);opacity:1}} g[style*=pop]{transform-box:fill-box;transform-origin:center}'}</style>
            <div className="pointer-events-none absolute left-3 top-3 rounded border border-line bg-panel/95 px-3 py-2 text-[17px]">
              <Tex tex={`\\begin{cases} ${texOf(A, mode === 'ineq' ? ra : '=')} \\\\ ${texOf(B, mode === 'ineq' ? rb : '=')} \\end{cases}`} />
            </div>
            <div className="ui pointer-events-none absolute bottom-2 right-3 rounded bg-panel/90 px-2 py-1 text-sm">
              {mode === 'graph' ? <>Решений: <b>{pts.length}</b></> : <>Закрашено множество решений{ra !== '=' || rb !== '=' ? '; пунктир — граница не входит' : ''}</>}
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <CurveControls c={A} set={setA} color="var(--s1)" rel={ra} setRel={setRa} ineq={mode === 'ineq'} />
            <CurveControls c={B} set={setB} color="var(--s2)" rel={rb} setRel={setRb} ineq={mode === 'ineq'} />
          </div>
          <div className="text-sm text-muted">
            {mode === 'graph'
              ? 'Решение системы — это все точки, которые лежат на обоих графиках сразу. Двигайте параметры: прямая может пересекать окружность в двух точках, касаться её или проходить мимо.'
              : 'Каждое неравенство задаёт область по одну сторону от своей границы. Решение системы — пересечение областей.'}
          </div>
        </>
      ) : (
        <LinearTrainer />
      )}
    </div>
  )
}

function mkLin() {
  const r = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1))
  for (;;) {
    const x = r(-5, 5), y = r(-5, 5)
    const a1 = r(-4, 4), b1 = r(-4, 4), a2 = r(-4, 4), b2 = r(-4, 4)
    if (a1 * b2 - a2 * b1 === 0 || !a1 || !b1 || !a2 || !b2) continue
    if (Math.abs(a1) !== 1 && Math.abs(b1) !== 1 && Math.abs(a2) !== 1 && Math.abs(b2) !== 1) continue
    return { a1, b1, c1: a1 * x + b1 * y, a2, b2, c2: a2 * x + b2 * y, x, y }
  }
}
const lt = (a: number, b: number, c: number) => {
  const t = (k: number, v: string, first: boolean) => `${k < 0 ? '-' : first ? '' : '+'} ${Math.abs(k) === 1 ? '' : Math.abs(k)}${v}`
  return `${t(a, 'x', true)} ${t(b, 'y', false)} = ${c}`.replace(/^\s*/, '')
}

function LinearTrainer() {
  const [s, setS] = useState(mkLin)
  const [vx, setVx] = useState('')
  const [vy, setVy] = useState('')
  const [res, setRes] = useState<null | boolean>(null)
  const [show, setShow] = useState(0)
  useEffect(() => { setVx(''); setVy(''); setRes(null); setShow(0) }, [s])

  // substitution: express the variable with coefficient ±1
  const steps = useMemo(() => {
    const { a1, b1, c1, a2, b2, c2, x, y } = s
    const out: string[] = []
    if (Math.abs(b1) === 1 || Math.abs(b2) === 1) {
      const [A, Bc, C, A2, B2, C2] = Math.abs(b1) === 1 ? [a1, b1, c1, a2, b2, c2] : [a2, b2, c2, a1, b1, c1]
      // y = (C - A x)/B
      const k = -A / Bc, m = C / Bc
      out.push(`\\text{Из уравнения } ${lt(A, Bc, C)}:\\ y = ${fmtN(m)} ${k < 0 ? '-' : '+'} ${Math.abs(k) === 1 ? '' : fmtN(Math.abs(k))}x`)
      out.push(`\\text{Подставляем: } ${A2}x ${B2 < 0 ? '-' : '+'} ${Math.abs(B2)}\\left(${fmtN(m)} ${k < 0 ? '-' : '+'} ${Math.abs(k) === 1 ? '' : fmtN(Math.abs(k))}x\\right) = ${C2}`)
      out.push(`${fmtN(A2 + B2 * k)}x = ${fmtN(C2 - B2 * m)} \\Rightarrow x = ${x}`)
      out.push(`y = ${fmtN(m)} ${k < 0 ? '-' : '+'} ${fmtN(Math.abs(k))}\\cdot ${x < 0 ? `(${x})` : x} = ${y}`)
    } else {
      const [A, Bc, C, A2, B2, C2] = Math.abs(a1) === 1 ? [a1, b1, c1, a2, b2, c2] : [a2, b2, c2, a1, b1, c1]
      const k = -Bc / A, m = C / A
      out.push(`\\text{Из уравнения } ${lt(A, Bc, C)}:\\ x = ${fmtN(m)} ${k < 0 ? '-' : '+'} ${Math.abs(k) === 1 ? '' : fmtN(Math.abs(k))}y`)
      out.push(`\\text{Подставляем: } ${A2}\\left(${fmtN(m)} ${k < 0 ? '-' : '+'} ${Math.abs(k) === 1 ? '' : fmtN(Math.abs(k))}y\\right) ${B2 < 0 ? '-' : '+'} ${Math.abs(B2)}y = ${C2}`)
      out.push(`${fmtN(B2 + A2 * k)}y = ${fmtN(C2 - A2 * m)} \\Rightarrow y = ${y}`)
      out.push(`x = ${fmtN(m)} ${k < 0 ? '-' : '+'} ${fmtN(Math.abs(k))}\\cdot ${y < 0 ? `(${y})` : y} = ${x}`)
    }
    out.push(`\\text{Ответ: } (${x};\\ ${y})`)
    return out
  }, [s])

  const check = () => {
    const ok = parseFloat(vx) === s.x && parseFloat(vy) === s.y
    setRes(ok)
    if (ok) actions.addXp(10)
  }

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <div className={`grid content-start gap-3 rounded-md border bg-panel p-5 ${res === true ? 'border-good' : res === false ? 'border-bad' : 'border-line'}`}>
        <div className="text-2xl"><Tex tex={`\\begin{cases} ${lt(s.a1, s.b1, s.c1)} \\\\ ${lt(s.a2, s.b2, s.c2)} \\end{cases}`} /></div>
        <div className="ui flex flex-wrap items-end gap-2">
          <label className="grid gap-1 text-sm text-muted">x<input className="w-20 rounded border border-line bg-panel-2 px-2 py-1.5 font-mono text-fg" value={vx} onChange={(e) => setVx(e.target.value)} /></label>
          <label className="grid gap-1 text-sm text-muted">y<input className="w-20 rounded border border-line bg-panel-2 px-2 py-1.5 font-mono text-fg" value={vy} onChange={(e) => setVy(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && check()} /></label>
          <button className="btn btn-primary" onClick={check}>Проверить</button>
          <button className="btn" onClick={() => setShow((v) => Math.min(steps.length, v + 1))}>Следующий шаг решения</button>
          <button className="btn" onClick={() => setS(mkLin())}>Новая система</button>
        </div>
        {res !== null && <div className={res ? 'text-good' : 'text-bad'}>{res ? 'Верно! +10 XP' : 'Не совпало — посмотрите шаги решения.'}</div>}
        <ol className="grid gap-2">
          {steps.slice(0, show).map((t, i) => <li key={i} className="rounded border border-line bg-panel-2 px-3 py-2" style={{ animation: 'fadein .4s both' }}><Tex tex={t} /></li>)}
        </ol>
        <style>{'@keyframes fadein{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}'}</style>
      </div>
      <div className="overflow-hidden rounded-md border border-line bg-panel">
        <Plot xd={[-8, 8]} yd={[-7, 7]} height={360}>
          {(sc) => (
            <>
              <path d={samplePath((x) => (s.c1 - s.a1 * x) / s.b1, sc)} fill="none" stroke="var(--s1)" strokeWidth="2.5" />
              <path d={samplePath((x) => (s.c2 - s.a2 * x) / s.b2, sc)} fill="none" stroke="var(--s2)" strokeWidth="2.5" />
              {(res !== null || show >= steps.length) && <circle cx={sc.X(s.x)} cy={sc.Y(s.y)} r="6" fill="var(--accent)" stroke="var(--c-panel)" strokeWidth="2" />}
            </>
          )}
        </Plot>
        <div className="ui border-t border-line px-3 py-1.5 text-xs text-muted">Каждое линейное уравнение — прямая. Решение системы — точка их пересечения.</div>
      </div>
    </div>
  )
}
