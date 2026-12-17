import { useEffect, useRef, useState } from 'react'
import { Plot, Handle } from '../../components/Plot'
import { Readout, Segmented, Toggle } from '../../components/Controls'
import { Tex } from '../../components/Tex'
import { actions } from '../../lib/progress'

/* Plane geometry: a draggable triangle with the laws of sines and cosines,
   circumcircle and area; vectors with sum, difference and dot product;
   and a "solve the triangle" trainer. */

type P = [number, number]
const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]]
const len = (v: P) => Math.hypot(v[0], v[1])
const dot = (a: P, b: P) => a[0] * b[0] + a[1] * b[1]
const deg = (r: number) => (r * 180) / Math.PI
const f1 = (v: number, d = 2) => v.toFixed(d).replace('.', ',')
const ft = (v: number, d = 2) => v.toFixed(d).replace('.', '{,}')

export default function Triangle() {
  const [mode, setMode] = useState<'tri' | 'vec' | 'train'>('tri')
  return (
    <div className="grid gap-3" style={{ ['--accent' as string]: 'var(--ink-math)' }}>
      <Segmented value={mode} onChange={setMode} options={[
        { value: 'tri', label: 'Теоремы синусов и косинусов' },
        { value: 'vec', label: 'Векторы' },
        { value: 'train', label: 'Реши треугольник' },
      ]} />
      {mode === 'tri' && <Tri />}
      {mode === 'vec' && <Vec />}
      {mode === 'train' && <Train />}
    </div>
  )
}

function useDrag<T extends string>(pts: Record<T, P>, set: (k: T, p: P) => void, snap = 0.5) {
  const drag = useRef<T | null>(null)
  return (x: number, y: number, kind: 'down' | 'move' | 'up') => {
    if (kind === 'down') {
      let best: T | null = null, bd = 0.8
      for (const k of Object.keys(pts) as T[]) { const d = Math.hypot(pts[k][0] - x, pts[k][1] - y); if (d < bd) { bd = d; best = k } }
      drag.current = best
    }
    if (kind === 'up') { drag.current = null; return }
    if (drag.current) set(drag.current, [Math.round(x / snap) * snap, Math.round(y / snap) * snap])
  }
}

function angleArc(s: { X: (x: number) => number; Y: (y: number) => number }, V: P, A: P, B: P, r = 22) {
  const a1 = Math.atan2(-(A[1] - V[1]), A[0] - V[0])
  const a2 = Math.atan2(-(B[1] - V[1]), B[0] - V[0])
  let d = a2 - a1
  while (d <= -Math.PI) d += 2 * Math.PI
  while (d > Math.PI) d -= 2 * Math.PI
  const cx = s.X(V[0]), cy = s.Y(V[1])
  const x0 = cx + r * Math.cos(a1), y0 = cy + r * Math.sin(a1)
  const x1 = cx + r * Math.cos(a1 + d), y1 = cy + r * Math.sin(a1 + d)
  return `M${cx},${cy} L${x0},${y0} A${r},${r} 0 0 ${d > 0 ? 1 : 0} ${x1},${y1} Z`
}

function Tri() {
  const [pts, setPts] = useState<Record<'A' | 'B' | 'C', P>>({ A: [-4, -2], B: [4, -2], C: [1, 3.5] })
  const [focus, setFocus] = useState<'cos' | 'sin'>('cos')
  const [circ, setCirc] = useState(true)
  const onPointer = useDrag(pts, (k, p) => setPts((o) => ({ ...o, [k]: [Math.max(-7.5, Math.min(7.5, p[0])), Math.max(-5, Math.min(5, p[1]))] })))
  const { A, B, C } = pts
  const a = len(sub(B, C)), b = len(sub(A, C)), c = len(sub(A, B))
  const al = Math.acos(Math.max(-1, Math.min(1, (b * b + c * c - a * a) / (2 * b * c))))
  const be = Math.acos(Math.max(-1, Math.min(1, (a * a + c * c - b * b) / (2 * a * c))))
  const ga = Math.PI - al - be
  const S = Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])) / 2
  const R = (a * b * c) / (4 * S || 1)
  // circumcenter
  const D = 2 * (A[0] * (B[1] - C[1]) + B[0] * (C[1] - A[1]) + C[0] * (A[1] - B[1]))
  const sq = (p: P) => p[0] ** 2 + p[1] ** 2
  const O: P = [(sq(A) * (B[1] - C[1]) + sq(B) * (C[1] - A[1]) + sq(C) * (A[1] - B[1])) / D, (sq(A) * (C[0] - B[0]) + sq(B) * (A[0] - C[0]) + sq(C) * (B[0] - A[0])) / D]
  const kind = Math.abs(deg(ga) - 90) < 0.5 || Math.abs(deg(al) - 90) < 0.5 || Math.abs(deg(be) - 90) < 0.5 ? 'прямоугольный' : Math.max(al, be, ga) > Math.PI / 2 ? 'тупоугольный' : 'остроугольный'
  const degenerate = S < 0.05

  return (
    <div className="grid gap-3 lg:grid-cols-[1.35fr_1fr]">
      <div className="relative overflow-hidden rounded-md border border-line bg-panel">
        <Plot xd={[-8, 8]} yd={[-5.5, 5.5]} height={420} onPointer={onPointer} labels={false}>
          {(s) => (
            <>
              {circ && !degenerate && R < 40 && (
                <>
                  <circle cx={s.X(O[0])} cy={s.Y(O[1])} r={Math.abs(s.X(R) - s.X(0))} fill="none" stroke="var(--s4)" strokeWidth="1.5" strokeDasharray="5 5" />
                  <circle cx={s.X(O[0])} cy={s.Y(O[1])} r="3" fill="var(--s4)" />
                  <line x1={s.X(O[0])} y1={s.Y(O[1])} x2={s.X(A[0])} y2={s.Y(A[1])} stroke="var(--s4)" strokeOpacity=".6" />
                  <text x={(s.X(O[0]) + s.X(A[0])) / 2 + 4} y={(s.Y(O[1]) + s.Y(A[1])) / 2 - 4} fontSize="12" fill="var(--s4)" fontFamily="IBM Plex Mono">R</text>
                </>
              )}
              <polygon points={[A, B, C].map((p) => `${s.X(p[0])},${s.Y(p[1])}`).join(' ')} fill="var(--accent)" fillOpacity=".08" stroke="var(--c-fg)" strokeWidth="2" strokeLinejoin="round" />
              <path d={angleArc(s, A, B, C)} fill="var(--s1)" opacity={focus === 'cos' ? 0.45 : 0.25} />
              <path d={angleArc(s, B, C, A)} fill="var(--s2)" opacity=".25" />
              <path d={angleArc(s, C, A, B)} fill="var(--s3)" opacity=".25" />
              {/* side labels */}
              {([[B, C, 'a', a], [A, C, 'b', b], [A, B, 'c', c]] as [P, P, string, number][]).map(([p, q, n, v]) => {
                const m: P = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
                const cen: P = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3]
                const out = sub(m, cen), L = len(out) || 1
                return <text key={n} x={s.X(m[0] + (out[0] / L) * 0.55)} y={s.Y(m[1] + (out[1] / L) * 0.55) + 4} textAnchor="middle" fontSize="14" fill={focus === 'cos' && n === 'a' ? 'var(--accent)' : 'var(--c-fg)'} fontFamily="IBM Plex Mono" fontStyle="italic">{n} = {f1(v)}</text>
              })}
              {(['A', 'B', 'C'] as const).map((k) => <Handle key={k} x={s.X(pts[k][0])} y={s.Y(pts[k][1])} label={k} />)}
            </>
          )}
        </Plot>
        <div className="ui pointer-events-none absolute bottom-2 left-3 text-xs text-muted">Тяните вершины A, B, C · треугольник {kind}</div>
      </div>
      <div className="grid content-start gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Segmented value={focus} onChange={setFocus} options={[{ value: 'cos', label: 'Теорема косинусов' }, { value: 'sin', label: 'Теорема синусов' }]} />
          <Toggle checked={circ} onChange={setCirc} label="Описанная окружность" />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Readout label="∠A" value={`${f1(deg(al), 1)}°`} />
          <Readout label="∠B" value={`${f1(deg(be), 1)}°`} />
          <Readout label="∠C" value={`${f1(deg(ga), 1)}°`} />
          <Readout label="площадь S" value={f1(S)} />
          <Readout label="радиус R" value={degenerate ? '—' : f1(R)} />
          <Readout label="сумма углов" value={`${f1(deg(al + be + ga), 0)}°`} />
        </div>
        <div className="grid gap-2 rounded-md border border-line bg-panel p-4 text-[16px]">
          {focus === 'cos' ? (
            <>
              <Tex block tex="a^2 = b^2 + c^2 - 2bc\cos A" />
              <Tex block tex={`${ft(a)}^2 = ${ft(b)}^2 + ${ft(c)}^2 - 2\\cdot ${ft(b)}\\cdot ${ft(c)}\\cdot ${ft(Math.cos(al), 3)}`} />
              <Tex block tex={`${ft(a * a)} = ${ft(b * b + c * c - 2 * b * c * Math.cos(al))}`} />
              <div className="text-sm text-muted">Если ∠A = 90°, то cos A = 0 и получается теорема Пифагора. Тупой угол — cos A &lt; 0, и сторона a длиннее, чем «по Пифагору».</div>
            </>
          ) : (
            <>
              <Tex block tex="\frac{a}{\sin A} = \frac{b}{\sin B} = \frac{c}{\sin C} = 2R" />
              <Tex block tex={`\\frac{${ft(a)}}{${ft(Math.sin(al), 3)}} = \\frac{${ft(b)}}{${ft(Math.sin(be), 3)}} = \\frac{${ft(c)}}{${ft(Math.sin(ga), 3)}} = ${ft(a / Math.sin(al))}`} />
              <Tex block tex={`2R = ${ft(2 * R)}`} />
            </>
          )}
          <Tex block tex={`S = \\tfrac12 bc\\sin A = \\tfrac12\\cdot ${ft(b)}\\cdot ${ft(c)}\\cdot ${ft(Math.sin(al), 3)} = ${ft(S)}`} />
        </div>
      </div>
    </div>
  )
}

function Vec() {
  const [pts, setPts] = useState<Record<'a' | 'b', P>>({ a: [4, 1], b: [1, 3] })
  const [op, setOp] = useState<'sum' | 'diff' | 'dot' | 'k'>('sum')
  const [k, setK] = useState(2)
  const [t, setT] = useState(1)
  const onPointer = useDrag(pts, (key, p) => setPts((o) => ({ ...o, [key]: p })), 1)
  useEffect(() => {
    setT(0)
    let raf = 0
    const st = performance.now()
    const f = (now: number) => { const q = Math.min(1, (now - st) / 900); setT(1 - (1 - q) ** 3); if (q < 1) raf = requestAnimationFrame(f) }
    raf = requestAnimationFrame(f)
    return () => cancelAnimationFrame(raf)
  }, [op])
  const { a, b } = pts
  const sum: P = [a[0] + b[0], a[1] + b[1]]
  const diff: P = [a[0] - b[0], a[1] - b[1]]
  const cosv = dot(a, b) / (len(a) * len(b) || 1)
  const ang = deg(Math.acos(Math.max(-1, Math.min(1, cosv))))
  const proj = dot(a, b) / (dot(b, b) || 1)
  return (
    <div className="grid gap-3 lg:grid-cols-[1.35fr_1fr]">
      <div className="overflow-hidden rounded-md border border-line bg-panel">
        <Plot xd={[-8, 8]} yd={[-5.5, 5.5]} height={420} onPointer={onPointer}>
          {(s) => {
            const arrow = (from: P, to: P, color: string, label?: string, w = 2.5, dash?: string) => {
              const x1 = s.X(from[0]), y1 = s.Y(from[1]), x2 = s.X(to[0]), y2 = s.Y(to[1])
              const ang2 = Math.atan2(y2 - y1, x2 - x1)
              const h = 11
              if (Math.hypot(x2 - x1, y2 - y1) < 2) return null
              return (
                <g>
                  <line x1={x1} y1={y1} x2={x2 - Math.cos(ang2) * h * 0.6} y2={y2 - Math.sin(ang2) * h * 0.6} stroke={color} strokeWidth={w} strokeDasharray={dash} />
                  <path d={`M${x2},${y2} L${x2 - h * Math.cos(ang2 - 0.4)},${y2 - h * Math.sin(ang2 - 0.4)} L${x2 - h * Math.cos(ang2 + 0.4)},${y2 - h * Math.sin(ang2 + 0.4)} Z`} fill={color} />
                  {label && <text x={(x1 + x2) / 2 + 8} y={(y1 + y2) / 2 - 8} fontSize="15" fill={color} fontFamily="Literata" fontStyle="italic" fontWeight="700">{label}</text>}
                </g>
              )
            }
            const L = (p: P, q: number): P => [p[0] * q, p[1] * q]
            return (
              <>
                {op === 'sum' && (
                  <>
                    {arrow(L(a, 1), [a[0] + b[0] * t, a[1] + b[1] * t], 'var(--s2)', undefined, 2, '5 4')}
                    {arrow(L(b, 1), [b[0] + a[0] * t, b[1] + a[1] * t], 'var(--s1)', undefined, 2, '5 4')}
                    {t > 0.95 && arrow([0, 0], sum, 'var(--accent)', 'a + b', 3)}
                  </>
                )}
                {op === 'diff' && t > 0.2 && arrow(b, [b[0] + diff[0] * t, b[1] + diff[1] * t], 'var(--accent)', 'a − b', 3)}
                {op === 'k' && arrow([0, 0], L(a, k * t + (1 - t)), 'var(--accent)', `${String(k).replace('.', ',')}a`, 3)}
                {op === 'dot' && (
                  <>
                    <line x1={s.X(a[0])} y1={s.Y(a[1])} x2={s.X(b[0] * proj * t + a[0] * (1 - t))} y2={s.Y(b[1] * proj * t + a[1] * (1 - t))} stroke="var(--c-muted)" strokeDasharray="3 3" />
                    <line x1={s.X(0)} y1={s.Y(0)} x2={s.X(b[0] * proj)} y2={s.Y(b[1] * proj)} stroke="var(--accent)" strokeWidth="6" strokeOpacity=".35" strokeLinecap="round" />
                  </>
                )}
                {arrow([0, 0], a, 'var(--s1)', 'a')}
                {arrow([0, 0], b, 'var(--s2)', 'b')}
                <Handle x={s.X(a[0])} y={s.Y(a[1])} color="var(--s1)" r={5} />
                <Handle x={s.X(b[0])} y={s.Y(b[1])} color="var(--s2)" r={5} />
              </>
            )
          }}
        </Plot>
      </div>
      <div className="grid content-start gap-3">
        <Segmented value={op} onChange={setOp} options={[{ value: 'sum', label: 'a + b' }, { value: 'diff', label: 'a − b' }, { value: 'k', label: 'k · a' }, { value: 'dot', label: 'a · b' }]} />
        {op === 'k' && (
          <div className="flex flex-wrap gap-1">{[-1, -0.5, 0.5, 2, 3].map((v) => <button key={v} className={`btn btn-sm ${k === v ? 'btn-on' : ''}`} onClick={() => { setK(v); setT(0); requestAnimationFrame(() => setT(1)) }}>k = {String(v).replace('.', ',')}</button>)}</div>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Readout label="a" value={`(${a[0]}; ${a[1]})`} />
          <Readout label="b" value={`(${b[0]}; ${b[1]})`} />
          <Readout label="|a|" value={f1(len(a))} />
          <Readout label="|b|" value={f1(len(b))} />
        </div>
        <div className="grid gap-2 rounded-md border border-line bg-panel p-4 text-[16px]">
          {op === 'sum' && <><Tex block tex={`\\vec a + \\vec b = (${a[0]} + ${b[0]};\\ ${a[1]} + ${b[1]}) = (${sum[0]};\\ ${sum[1]})`} /><div className="text-sm text-muted">Правило треугольника: конец первого вектора — начало второго. Обе пунктирные «дороги» приводят в одну точку — это правило параллелограмма.</div></>}
          {op === 'diff' && <><Tex block tex={`\\vec a - \\vec b = (${diff[0]};\\ ${diff[1]})`} /><div className="text-sm text-muted">Разность идёт от конца вычитаемого к концу уменьшаемого: <Tex tex="\vec b + (\vec a - \vec b) = \vec a" />.</div></>}
          {op === 'k' && <><Tex block tex={`${String(k).replace('.', '{,}')}\\vec a = (${f1(k * a[0], 1).replace(',', '{,}')};\\ ${f1(k * a[1], 1).replace(',', '{,}')})`} /><div className="text-sm text-muted">При k &lt; 0 вектор разворачивается в противоположную сторону, длина умножается на |k|.</div></>}
          {op === 'dot' && (
            <>
              <Tex block tex={`\\vec a\\cdot\\vec b = x_1x_2 + y_1y_2 = ${a[0]}\\cdot ${b[0] < 0 ? `(${b[0]})` : b[0]} + ${a[1]}\\cdot ${b[1] < 0 ? `(${b[1]})` : b[1]} = ${dot(a, b)}`} />
              <Tex block tex={`\\cos\\varphi = \\frac{\\vec a\\cdot\\vec b}{|\\vec a|\\,|\\vec b|} = ${ft(cosv, 3)},\\quad \\varphi \\approx ${ft(ang, 1)}^\\circ`} />
              <div className="text-sm text-muted">{Math.abs(dot(a, b)) < 1e-9 ? 'Скалярное произведение равно нулю — векторы перпендикулярны!' : 'Подсветка на векторе b — проекция a на b. Сделайте скалярное произведение нулём: векторы станут перпендикулярны.'}</div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function mkTri() {
  const r = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1))
  const type = r(0, 2)
  if (type === 0) {
    const b = r(3, 9), c = r(3, 9), A = [60, 120, 90, 60][r(0, 3)]
    const a = Math.sqrt(b * b + c * c - 2 * b * c * Math.cos((A * Math.PI) / 180))
    return { tex: `b = ${b},\\ c = ${c},\\ \\angle A = ${A}^\\circ.\\ \\text{Найдите } a.`, ans: a, sol: `a = \\sqrt{${b}^2 + ${c}^2 - 2\\cdot ${b}\\cdot ${c}\\cdot \\cos ${A}^\\circ} \\approx ${ft(a)}` }
  }
  if (type === 1) {
    const A = [30, 45, 60][r(0, 2)], B = [30, 45, 60, 90][r(0, 3)], a = r(2, 10)
    const b = (a * Math.sin((B * Math.PI) / 180)) / Math.sin((A * Math.PI) / 180)
    return { tex: `a = ${a},\\ \\angle A = ${A}^\\circ,\\ \\angle B = ${B}^\\circ.\\ \\text{Найдите } b.`, ans: b, sol: `b = \\frac{a\\sin B}{\\sin A} = \\frac{${a}\\sin ${B}^\\circ}{\\sin ${A}^\\circ} \\approx ${ft(b)}` }
  }
  const b = r(2, 10), c = r(2, 10), A = [30, 45, 60, 90, 120, 150][r(0, 5)]
  const S = 0.5 * b * c * Math.sin((A * Math.PI) / 180)
  return { tex: `b = ${b},\\ c = ${c},\\ \\angle A = ${A}^\\circ.\\ \\text{Найдите площадь.}`, ans: S, sol: `S = \\tfrac12 bc\\sin A = \\tfrac12\\cdot ${b}\\cdot ${c}\\cdot\\sin ${A}^\\circ \\approx ${ft(S)}` }
}

function Train() {
  const [t, setT] = useState(mkTri)
  const [v, setV] = useState('')
  const [res, setRes] = useState<null | boolean>(null)
  const [n, setN] = useState(0)
  useEffect(() => { setV(''); setRes(null) }, [t])
  const check = () => {
    const g = parseFloat(v.replace(',', '.'))
    const ok = Math.abs(g - t.ans) <= Math.max(0.02, Math.abs(t.ans) * 0.01)
    setRes(ok)
    if (ok) { actions.addXp(10); setN((k) => k + 1) }
  }
  return (
    <div className={`grid gap-4 rounded-md border bg-panel p-6 ${res === true ? 'border-good' : res === false ? 'border-bad' : 'border-line'}`}>
      <div className="flex justify-between"><span className="text-muted">Решите треугольник ABC (ответ с точностью до сотых)</span><span className="chip">Решено: {n}</span></div>
      <div className="text-2xl"><Tex tex={t.tex} /></div>
      <div className="flex flex-wrap gap-2">
        <input className="w-32 rounded border-2 border-[var(--accent)] bg-panel-2 px-3 py-1.5 font-mono text-lg text-fg" value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && check()} />
        <button className="btn btn-primary" onClick={check}>Проверить</button>
        <button className="btn" onClick={() => setT(mkTri())}>Новая задача</button>
      </div>
      {res !== null && <div className={res ? 'text-good' : 'text-bad'}>{res ? 'Верно! +10 XP' : 'Не совпало.'} <Tex tex={t.sol} /></div>}
      <div className="text-sm text-muted">Табличные значения: <Tex tex="\sin 30^\circ = \tfrac12,\ \sin 45^\circ = \tfrac{\sqrt2}{2},\ \sin 60^\circ = \tfrac{\sqrt3}{2},\ \cos 120^\circ = -\tfrac12" /></div>
    </div>
  )
}
