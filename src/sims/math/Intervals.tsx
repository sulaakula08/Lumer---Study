import { useEffect, useMemo, useState } from 'react'
import { Plot, samplePath } from '../../components/Plot'
import { Segmented, Toggle } from '../../components/Controls'
import { Tex } from '../../components/Tex'
import { actions } from '../../lib/progress'
import { fmtN } from './Quadratic'

/* Method of intervals for rational inequalities
   (x − r₁)^m₁ … / (x − rₖ)^mₖ  ∨  0, with the animated sign "snake". */

interface Factor { r: number; m: 1 | 2; den: boolean }
type Sign = '>' | '>=' | '<' | '<='
const SIGN_TEX: Record<Sign, string> = { '>': '>', '>=': '\\ge', '<': '<', '<=': '\\le' }

const factorTex = (f: Factor) => {
  const inner = f.r === 0 ? 'x' : `(x ${f.r > 0 ? '-' : '+'} ${Math.abs(f.r)})`
  return f.m === 2 ? (f.r === 0 ? 'x^2' : `${inner}^2`) : inner
}
export function ineqTex(fs: Factor[], sign: Sign, lead = 1) {
  const num = fs.filter((f) => !f.den).map(factorTex).join('') || '1'
  const den = fs.filter((f) => f.den).map(factorTex).join('')
  const L = lead < 0 ? '-' : ''
  return `${L}${den ? `\\dfrac{${num}}{${den}}` : num} ${SIGN_TEX[sign]} 0`
}

function evalF(fs: Factor[], x: number, lead: number) {
  let v = lead
  for (const f of fs) v *= f.den ? 1 / (x - f.r) ** f.m : (x - f.r) ** f.m
  return v
}

function solve(fs: Factor[], sign: Sign, lead: number) {
  const pts = [...new Set(fs.map((f) => f.r))].sort((a, b) => a - b)
  const cuts = [-Infinity, ...pts, Infinity]
  const intervals = cuts.slice(0, -1).map((l, i) => {
    const r = cuts[i + 1]
    const mid = !isFinite(l) ? r - 1 : !isFinite(r) ? l + 1 : (l + r) / 2
    const v = evalF(fs, mid, lead)
    return { l, r, sgn: v > 0 ? 1 : -1 }
  })
  const strict = sign === '>' || sign === '<'
  const want = sign.startsWith('>') ? 1 : -1
  const excluded = (p: number) => fs.some((f) => f.den && f.r === p)
  const included = (p: number) => !strict && !excluded(p)
  // build answer text
  const picked = intervals.map((iv) => iv.sgn === want)
  const parts: string[] = []
  const tx = (v: number) => (v === -Infinity ? '-\\infty' : v === Infinity ? '+\\infty' : fmtN(v))
  let i = 0
  while (i < intervals.length) {
    if (!picked[i]) {
      const p = intervals[i].r
      if (isFinite(p) && included(p) && !picked[i + 1]) parts.push(`\\{${fmtN(p)}\\}`)
      i++
      continue
    }
    let j = i
    while (j + 1 < intervals.length && picked[j + 1] && included(intervals[j].r)) j++
    const l = intervals[i].l, r = intervals[j].r
    parts.push(`${!isFinite(l) || !included(l) ? '(' : '['}${tx(l)};\\,${tx(r)}${!isFinite(r) || !included(r) ? ')' : ']'}`)
    i = j + 1
  }
  const tex = parts.length ? `x \\in ${parts.join(' \\cup ')}` : '\\text{решений нет}'
  return { pts, intervals, picked, tex, included, excluded }
}

const START: Factor[] = [{ r: -3, m: 1, den: false }, { r: 1, m: 2, den: false }, { r: 4, m: 1, den: true }]

export default function Intervals() {
  const [mode, setMode] = useState<'build' | 'train'>('build')
  const [fs, setFs] = useState<Factor[]>(START)
  const [sign, setSign] = useState<Sign>('>=')
  const [lead, setLead] = useState(1)
  const [showGraph, setShowGraph] = useState(true)
  const [anim, setAnim] = useState(0)
  const sol = useMemo(() => solve(fs, sign, lead), [fs, sign, lead])
  useEffect(() => { setAnim((a) => a + 1) }, [fs, sign, lead])

  const upd = (i: number, f: Partial<Factor>) => setFs((arr) => arr.map((x, j) => (j === i ? { ...x, ...f } : x)))

  return (
    <div className="grid gap-3" style={{ ['--accent' as string]: 'var(--ink-math)' }}>
      <Segmented value={mode} onChange={setMode} options={[{ value: 'build', label: 'Конструктор неравенства' }, { value: 'train', label: 'Тренажёр' }]} />
      {mode === 'build' ? (
        <>
          <div className="rounded-md border border-line bg-panel p-4">
            <div className="mb-2 overflow-x-auto overflow-y-hidden py-1 text-2xl"><Tex tex={ineqTex(fs, sign, lead)} /></div>
            <NumberLine key={anim} sol={sol} sign={sign} />
            <div className="mt-2 rounded border border-[var(--accent)] bg-panel-2 px-3 py-2 text-lg"><Tex tex={sol.tex} /></div>
          </div>

          <div className="grid gap-3 lg:grid-cols-[1.1fr_1fr]">
            <div className="grid content-start gap-2 rounded-md border border-line bg-panel p-4">
              <div className="ui text-xs font-semibold uppercase tracking-wide text-muted">Множители</div>
              {fs.map((f, i) => (
                <div key={i} className="ui flex flex-wrap items-center gap-2 rounded border border-line bg-panel-2 px-2 py-1.5 text-sm">
                  <span className="w-28 text-base"><Tex tex={factorTex(f)} /></span>
                  <label className="flex items-center gap-1">корень
                    <input type="number" className="w-16 rounded border border-line bg-panel px-1 py-0.5 font-mono" value={f.r} min={-9} max={9} onChange={(e) => upd(i, { r: Math.max(-9, Math.min(9, parseInt(e.target.value) || 0)) })} />
                  </label>
                  <Segmented value={String(f.m) as '1' | '2'} onChange={(v) => upd(i, { m: v === '2' ? 2 : 1 })} options={[{ value: '1', label: 'степень 1' }, { value: '2', label: 'степень 2' }]} />
                  <Segmented value={f.den ? 'd' : 'n'} onChange={(v) => upd(i, { den: v === 'd' })} options={[{ value: 'n', label: 'числитель' }, { value: 'd', label: 'знаменатель' }]} />
                  <button className="btn btn-sm ml-auto" onClick={() => setFs((a) => a.filter((_, j) => j !== i))} disabled={fs.length <= 1}>убрать</button>
                </div>
              ))}
              <div className="flex flex-wrap gap-2">
                <button className="btn btn-sm" disabled={fs.length >= 5} onClick={() => setFs((a) => [...a, { r: Math.floor(Math.random() * 13) - 6, m: 1, den: false }])}>+ множитель</button>
                <Segmented value={sign} onChange={setSign} options={(['>', '>=', '<', '<='] as Sign[]).map((v) => ({ value: v, label: <Tex tex={SIGN_TEX[v]} /> }))} />
                <button className="btn btn-sm" onClick={() => setLead((l) => -l)}>Знак перед дробью: {lead > 0 ? '+' : '−'}</button>
              </div>
            </div>
            <div className="grid content-start gap-2 rounded-md border border-line bg-panel p-4 text-[15px]">
              <div className="ui text-xs font-semibold uppercase tracking-wide text-muted">Алгоритм</div>
              <ol className="grid list-decimal gap-1.5 pl-5">
                <li>Найти нули числителя и знаменателя и отметить их на прямой.</li>
                <li>Нули знаменателя <b>всегда выколоты</b>. Нули числителя закрашены, если знак нестрогий.</li>
                <li>Определить знак на крайнем правом интервале: при больших x все скобки положительны.</li>
                <li>Идти справа налево: через корень нечётной степени знак меняется, через корень <b>чётной</b> степени — сохраняется.</li>
                <li>Выбрать интервалы с нужным знаком.</li>
              </ol>
              <Toggle checked={showGraph} onChange={setShowGraph} label="Показать график функции" />
            </div>
          </div>
          {showGraph && (
            <div className="overflow-hidden rounded-md border border-line bg-panel">
              <Plot xd={[-10, 10]} yd={[-6, 6]} height={240}>
                {(s) => <path d={samplePath((x) => { const v = evalF(fs, x, lead); return Math.sign(v) * Math.min(Math.abs(v) / 4, 40) }, s, 1200)} fill="none" stroke="var(--accent)" strokeWidth="2.25" />}
              </Plot>
              <div className="ui border-t border-line px-3 py-1.5 text-xs text-muted">Масштаб по вертикали сжат — важен только знак: выше оси или ниже.</div>
            </div>
          )}
        </>
      ) : (
        <Trainer />
      )}
    </div>
  )
}

function NumberLine({ sol, pickable, chosen, onPick, reveal = true }: {
  sol: ReturnType<typeof solve>; sign?: Sign; pickable?: boolean; chosen?: boolean[]; onPick?: (i: number) => void; reveal?: boolean
}) {
  const W = 760, H = 130, Y = 82
  const n = sol.pts.length
  const xs = sol.pts.map((_, i) => 70 + ((i + 1) * (W - 140)) / (n + 1))
  const bounds = [10, ...xs, W - 10]
  // snake path from right to left
  const amp = 34
  let d = ''
  for (let i = n; i >= 0; i--) {
    const x0 = bounds[i + 1], x1 = bounds[i]
    const sg = sol.intervals[i].sgn
    const mid = (x0 + x1) / 2
    if (i === n) d = `M ${x0} ${Y - amp * sg * 0.6}`
    d += ` Q ${mid} ${Y - amp * sg * 1.6} ${x1} ${i === 0 ? Y - amp * sg * 0.6 : Y}`
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block w-full select-none">
      {sol.intervals.map((iv, i) => {
        const on = pickable ? chosen?.[i] : reveal && sol.picked[i]
        return (
          <g key={i} onClick={() => onPick?.(i)} className={pickable ? 'cursor-pointer' : ''}>
            <rect x={bounds[i]} y={Y - 50} width={bounds[i + 1] - bounds[i]} height={64} fill={on ? 'var(--accent)' : 'transparent'} opacity={on ? 0.14 : 1} />
            {on && <line x1={bounds[i]} x2={bounds[i + 1]} y1={Y} y2={Y} stroke="var(--accent)" strokeWidth="6" />}
            {reveal && (
              <text x={(bounds[i] + bounds[i + 1]) / 2} y={Y - 52} textAnchor="middle" fontSize="22" fontWeight="700" fill={iv.sgn > 0 ? 'var(--s2)' : 'var(--s4)'} fontFamily="IBM Plex Mono"
                style={{ animation: `fadein .3s ${0.25 + (n - i) * 0.28}s both` }}>{iv.sgn > 0 ? '+' : '−'}</text>
            )}
          </g>
        )
      })}
      <line x1={6} x2={W - 6} y1={Y} y2={Y} stroke="var(--c-fg)" strokeWidth="1.5" />
      <path d={`M ${W - 14} ${Y - 5} L ${W - 4} ${Y} L ${W - 14} ${Y + 5}`} fill="none" stroke="var(--c-fg)" strokeWidth="1.5" />
      {reveal && <path d={d} fill="none" stroke="var(--c-muted)" strokeWidth="1.75" pathLength={1} style={{ strokeDasharray: 1, strokeDashoffset: 1, animation: `draw ${0.3 + n * 0.3}s .15s ease-out forwards` }} />}
      {sol.pts.map((p, i) => {
        const filled = sol.included(p)
        return (
          <g key={p}>
            <circle cx={xs[i]} cy={Y} r="7" fill={filled ? 'var(--c-fg)' : 'var(--c-panel)'} stroke="var(--c-fg)" strokeWidth="2" />
            <text x={xs[i]} y={Y + 28} textAnchor="middle" fontSize="15" fill="var(--c-fg)" fontFamily="IBM Plex Mono">{p}</text>
          </g>
        )
      })}
      <text x={W - 8} y={Y + 28} textAnchor="end" fontSize="13" fill="var(--c-muted)" fontStyle="italic">x</text>
      <style>{'@keyframes draw{to{stroke-dashoffset:0}} @keyframes fadein{from{opacity:0}to{opacity:1}}'}</style>
    </svg>
  )
}

function mkTask(): { fs: Factor[]; sign: Sign } {
  const k = 2 + Math.floor(Math.random() * 2)
  const roots = new Set<number>()
  while (roots.size < k) roots.add(Math.floor(Math.random() * 15) - 7)
  const fs: Factor[] = [...roots].map((r) => ({ r, m: Math.random() < 0.25 ? 2 : 1, den: Math.random() < 0.3 }))
  const signs: Sign[] = ['>', '>=', '<', '<=']
  return { fs, sign: signs[Math.floor(Math.random() * 4)] }
}

function Trainer() {
  const [t, setT] = useState(mkTask)
  const sol = useMemo(() => solve(t.fs, t.sign, 1), [t])
  const [chosen, setChosen] = useState<boolean[]>([])
  const [res, setRes] = useState<null | boolean>(null)
  const [score, setScore] = useState(0)
  useEffect(() => { setChosen(sol.intervals.map(() => false)); setRes(null) }, [sol])
  const check = () => {
    const ok = sol.picked.every((p, i) => p === !!chosen[i])
    setRes(ok)
    if (ok) { actions.addXp(10); setScore((s) => s + 1) }
  }
  return (
    <div className={`grid gap-3 rounded-md border bg-panel p-5 ${res === true ? 'border-good' : res === false ? 'border-bad' : 'border-line'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-2xl"><Tex tex={ineqTex(t.fs, t.sign)} /></div>
        <span className="chip">Решено: {score}</span>
      </div>
      <div className="text-sm text-muted">Нажмите на интервалы, которые входят в ответ. Точки уже отмечены: закрашенные входят, пустые выколоты.</div>
      <NumberLine sol={sol} sign={t.sign} pickable chosen={chosen} onPick={(i) => { setChosen((c) => c.map((v, j) => (j === i ? !v : v))); setRes(null) }} reveal={res !== null} />
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-primary" onClick={check}>Проверить</button>
        <button className="btn" onClick={() => setT(mkTask())}>Новое неравенство</button>
      </div>
      {res !== null && (
        <div className={res ? 'text-good' : 'text-bad'}>
          {res ? 'Верно! +10 XP' : 'Не совсем.'} Ответ: <Tex tex={sol.tex} />
        </div>
      )}
    </div>
  )
}
