import { useEffect, useState } from 'react'
import { Plot, samplePath } from '../../components/Plot'
import { Readout, Segmented, Slider } from '../../components/Controls'
import { Tex } from '../../components/Tex'
import { actions } from '../../lib/progress'

/* Quadratic equation ax² + bx + c = 0: graph, discriminant, Vieta,
   inequality shading, the "complete the square" picture and a trainer. */

export const fmtN = (v: number, d = 2) => {
  if (Math.abs(v - Math.round(v)) < 1e-9) return String(Math.round(v))
  return (+v.toFixed(d)).toString().replace('.', '{,}')
}
const sg = (v: number, first = false) => (v < 0 ? '-' : first ? '' : '+')
export function polyTex(a: number, b: number, c: number, x = 'x') {
  let s = ''
  if (a !== 0) s += `${a < 0 ? '-' : ''}${Math.abs(a) === 1 ? '' : fmtN(Math.abs(a))}${x}^2`
  if (b !== 0) s += ` ${sg(b, !s)} ${Math.abs(b) === 1 ? '' : fmtN(Math.abs(b))}${x}`
  if (c !== 0 || !s) s += ` ${sg(c, !s)} ${fmtN(Math.abs(c))}`
  return s.trim().replace(/^\+ /, '')
}

type Mode = 'eq' | 'ineq' | 'square' | 'train'
type Sign = '>' | '>=' | '<' | '<='
const SIGN_TEX: Record<Sign, string> = { '>': '>', '>=': '\\ge', '<': '<', '<=': '\\le' }

export default function Quadratic() {
  const [mode, setMode] = useState<Mode>('eq')
  const [a, setA] = useState(1)
  const [b, setB] = useState(-2)
  const [c, setC] = useState(-3)
  const [sign, setSign] = useState<Sign>('>')

  const D = b * b - 4 * a * c
  const xv = -b / (2 * a)
  const yv = a * xv * xv + b * xv + c
  const roots = D > 1e-9 ? [(-b - Math.sqrt(D)) / (2 * a), (-b + Math.sqrt(D)) / (2 * a)].sort((p, q) => p - q) : Math.abs(D) <= 1e-9 ? [xv] : []
  const f = (x: number) => a * x * x + b * x + c

  const span = Math.max(6, Math.abs(xv) + 4, ...roots.map((r) => Math.abs(r) + 2))
  const xd: [number, number] = [-span, span]
  const ymax = Math.max(6, Math.abs(yv) + 3)
  const yd: [number, number] = [-ymax * 0.8, ymax * 0.8]

  // inequality intervals
  const holds = (v: number) => (sign === '>' ? v > 0 : sign === '>=' ? v >= -1e-9 : sign === '<' ? v < 0 : v <= 1e-9)
  const ineqAns = (() => {
    const strict = sign === '>' || sign === '<'
    const pts = roots
    const cuts = [-Infinity, ...pts, Infinity]
    const segs: [number, number][] = []
    for (let i = 0; i < cuts.length - 1; i++) {
      const mid = !isFinite(cuts[i]) ? cuts[i + 1] - 1 : !isFinite(cuts[i + 1]) ? cuts[i] + 1 : (cuts[i] + cuts[i + 1]) / 2
      if (holds(f(mid))) segs.push([cuts[i], cuts[i + 1]])
    }
    const isolated = !strict ? pts.filter((p) => !segs.some(([l, r]) => p === l || p === r)) : []
    const tx = (v: number) => (v === -Infinity ? '-\\infty' : v === Infinity ? '+\\infty' : fmtN(v))
    const parts: string[] = []
    // merge adjacent segments when the shared point is included
    const merged: [number, number][] = []
    for (const s of segs) {
      const last = merged[merged.length - 1]
      if (last && last[1] === s[0] && !strict) last[1] = s[1]
      else merged.push([...s] as [number, number])
    }
    for (const [l, r] of merged) {
      if (l === -Infinity && r === Infinity) { parts.push('(-\\infty;\\,+\\infty)'); continue }
      parts.push(`${l === -Infinity || strict ? '(' : '['}${tx(l)};\\,${tx(r)}${r === Infinity || strict ? ')' : ']'}`)
    }
    for (const p of isolated) parts.push(`\\{${fmtN(p)}\\}`)
    return { segs: merged, isolated, tex: parts.length ? `x \\in ${parts.join(' \\cup ')}` : '\\text{решений нет}' }
  })()

  return (
    <div className="grid gap-3" style={{ ['--accent' as string]: 'var(--ink-math)' }}>
      <Segmented value={mode} onChange={setMode} options={[
        { value: 'eq', label: 'Уравнение и график' },
        { value: 'ineq', label: 'Квадратное неравенство' },
        { value: 'square', label: 'Полный квадрат' },
        { value: 'train', label: 'Тренажёр' },
      ]} />

      {mode !== 'square' && mode !== 'train' && (
        <>
          <div className="relative overflow-hidden rounded-md border border-line bg-panel">
            <Plot xd={xd} yd={yd} height={380}>
              {(s) => (
                <>
                  {mode === 'ineq' && ineqAns.segs.map(([l, r], i) => (
                    <rect key={i} x={s.X(Math.max(l, xd[0]))} width={s.X(Math.min(r, xd[1])) - s.X(Math.max(l, xd[0]))} y={0} height={s.H} fill="var(--accent)" opacity=".09" />
                  ))}
                  {mode === 'ineq' && ineqAns.segs.map(([l, r], i) => (
                    <line key={'l' + i} x1={s.X(Math.max(l, xd[0]))} x2={s.X(Math.min(r, xd[1]))} y1={s.Y(0)} y2={s.Y(0)} stroke="var(--accent)" strokeWidth="6" strokeLinecap="round" opacity=".85" />
                  ))}
                  <line x1={s.X(xv)} x2={s.X(xv)} y1={0} y2={s.H} stroke="var(--c-muted)" strokeDasharray="4 5" />
                  <path d={samplePath(f, s, 600)} fill="none" stroke="var(--accent)" strokeWidth="2.75" strokeLinecap="round" />
                  <circle cx={s.X(xv)} cy={s.Y(yv)} r="5" fill="var(--c-fg)" />
                  <text x={s.X(xv) + 8} y={s.Y(yv) + (a > 0 ? 18 : -10)} fontSize="12" fill="var(--c-fg)" fontFamily="IBM Plex Sans">вершина ({fmtN(xv).replace('{,}', ',')}; {fmtN(yv).replace('{,}', ',')})</text>
                  {roots.map((r) => {
                    const incl = mode !== 'ineq' || sign === '>=' || sign === '<='
                    return (
                      <g key={r}>
                        <circle cx={s.X(r)} cy={s.Y(0)} r="7" fill={incl ? 'var(--s2)' : 'var(--c-panel)'} stroke="var(--s2)" strokeWidth="2.5" />
                        <text x={s.X(r)} y={s.Y(0) + 24} fontSize="12" textAnchor="middle" fill="var(--c-fg)" fontFamily="IBM Plex Mono">{fmtN(r).replace('{,}', ',')}</text>
                      </g>
                    )
                  })}
                  <circle cx={s.X(0)} cy={s.Y(c)} r="4" fill="var(--s1)" />
                </>
              )}
            </Plot>
            <div className="pointer-events-none absolute left-3 top-3 rounded border border-line bg-panel/95 px-3 py-2 text-lg">
              <Tex tex={mode === 'ineq' ? `${polyTex(a, b, c)} ${SIGN_TEX[sign]} 0` : `${polyTex(a, b, c)} = 0`} />
            </div>
            <div className="ui pointer-events-none absolute bottom-2 right-3 text-xs text-muted">синяя точка на оси Oy — это c</div>
          </div>

          <div className="grid gap-3 lg:grid-cols-[1fr_1.15fr]">
            <div className="grid content-start gap-4 rounded-md border border-line bg-panel p-4">
              <Slider label="a — ветви вверх (a > 0) или вниз" value={a} min={-3} max={3} step={0.5} onChange={(v) => setA(v === 0 ? 0.5 : v)} />
              <Slider label="b — сдвигает вершину" value={b} min={-8} max={8} step={1} onChange={setB} />
              <Slider label="c — точка пересечения с Oy" value={c} min={-9} max={9} step={1} onChange={setC} />
              {mode === 'ineq' && (
                <Segmented value={sign} onChange={setSign} options={(['>', '>=', '<', '<='] as Sign[]).map((v) => ({ value: v, label: <Tex tex={SIGN_TEX[v]} /> }))} />
              )}
              <div className="flex flex-wrap gap-1">
                {[[1, -5, 6], [1, -4, 4], [1, 2, 5], [-1, 2, 3], [2, -3, -2], [1, 0, -9]].map(([p, q, r]) => (
                  <button key={`${p}${q}${r}`} className="btn btn-sm" onClick={() => { setA(p); setB(q); setC(r) }}><Tex tex={polyTex(p, q, r)} /></button>
                ))}
              </div>
            </div>

            <div className="grid content-start gap-2 rounded-md border border-line bg-panel p-4 text-[16px]">
              <Discriminant D={D} />
              <Tex block tex={`D = b^2 - 4ac = ${fmtN(b)}^2 - 4\\cdot ${paren(a)}\\cdot ${paren(c)} = ${fmtN(D)}`} />
              {D > 1e-9 && <Tex block tex={`x_{1,2} = \\frac{-b \\pm \\sqrt D}{2a} = \\frac{${fmtN(-b)} \\pm \\sqrt{${fmtN(D)}}}{${fmtN(2 * a)}};\\quad x_1 = ${fmtN(roots[0])},\\ x_2 = ${fmtN(roots[1])}`} />}
              {Math.abs(D) <= 1e-9 && <Tex block tex={`x = -\\frac{b}{2a} = ${fmtN(xv)}`} />}
              {D < -1e-9 && <div className="text-sm text-muted">Парабола не пересекает ось Ox — действительных корней нет.</div>}
              {mode === 'eq' && roots.length > 0 && (
                <>
                  <div className="ui mt-1 text-xs font-semibold uppercase tracking-wide text-muted">Теорема Виета</div>
                  <Tex block tex={`x_1 + x_2 = -\\frac{b}{a} = ${fmtN(-b / a)},\\qquad x_1 x_2 = \\frac{c}{a} = ${fmtN(c / a)}`} />
                  <div className="ui text-xs font-semibold uppercase tracking-wide text-muted">Разложение на множители</div>
                  <Tex block tex={roots.length === 2 ? `${a === 1 ? '' : a === -1 ? '-' : fmtN(a)}(x ${roots[0] > 0 ? '-' : '+'} ${fmtN(Math.abs(roots[0]))})(x ${roots[1] > 0 ? '-' : '+'} ${fmtN(Math.abs(roots[1]))})` : `${a === 1 ? '' : fmtN(a)}(x ${roots[0] > 0 ? '-' : '+'} ${fmtN(Math.abs(roots[0]))})^2`} />
                </>
              )}
              {mode === 'ineq' && (
                <>
                  <div className="ui mt-1 text-xs font-semibold uppercase tracking-wide text-muted">Ответ</div>
                  <div className="rounded border border-[var(--accent)] bg-panel-2 px-3 py-2 text-lg"><Tex tex={ineqAns.tex} /></div>
                  <div className="text-sm text-muted">
                    Ищем, где парабола {sign.startsWith('>') ? 'выше' : 'ниже'} оси Ox. {sign.length === 2 ? 'Знак нестрогий — корни входят в ответ (закрашенные точки).' : 'Знак строгий — корни выколоты.'}
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}

      {mode === 'square' && <CompleteSquare />}
      {mode === 'train' && <Trainer />}
    </div>
  )
}

const paren = (v: number) => (v < 0 ? `(${fmtN(v)})` : fmtN(v))

function Discriminant({ D }: { D: number }) {
  const kind = D > 1e-9 ? 2 : Math.abs(D) <= 1e-9 ? 1 : 0
  return (
    <div className="ui flex flex-wrap gap-2 text-sm">
      {[['D > 0', 'два корня'], ['D = 0', 'один корень'], ['D < 0', 'нет корней']].map(([k, v], i) => (
        <span key={k} className={`rounded border px-2 py-1 ${2 - i === kind ? 'border-[var(--accent)] bg-[var(--accent)] font-semibold text-[var(--c-bg)]' : 'border-line text-muted'}`}>{k}: {v}</span>
      ))}
    </div>
  )
}

/* x² + bx: square x×x plus two strips (b/2)·x; the missing corner (b/2)². */
function CompleteSquare() {
  const [b, setB] = useState(6)
  const [q, setQ] = useState(7)
  const [step, setStep] = useState(0)
  const h = b / 2
  const U = 26 // px per unit
  const X = 5 // the side "x" drawn as 5 units
  const o = 30
  const stripMoved = step >= 1
  const filled = step >= 2

  return (
    <div className="grid gap-3 lg:grid-cols-[1fr_1fr]">
      <div className="rounded-md border border-line bg-panel p-3">
        <svg viewBox="0 0 380 380" className="block w-full">
          {/* x² */}
          <rect x={o} y={o} width={X * U} height={X * U} fill="var(--s1)" opacity=".85" rx="2" />
          <text x={o + (X * U) / 2} y={o + (X * U) / 2 + 6} textAnchor="middle" fontSize="18" fill="var(--c-bg)" fontFamily="IBM Plex Mono">x²</text>
          {/* first strip: right */}
          <rect x={o + X * U + 2} y={o} width={h * U} height={X * U} fill="var(--s2)" opacity=".85" rx="2" />
          <text x={o + X * U + 2 + (h * U) / 2} y={o + (X * U) / 2 + 5} textAnchor="middle" fontSize="13" fill="var(--c-bg)" fontFamily="IBM Plex Mono">{fmtN(h).replace('{,}', ',')}x</text>
          {/* second strip: starts to the right of the first, slides under the square */}
          <g style={{ transition: 'transform 900ms cubic-bezier(.6,.05,.3,1)', transform: stripMoved ? `translate(${o}px, ${o + X * U + 2}px) rotate(0deg)` : `translate(${o + X * U + 4 + h * U}px, ${o}px)` }}>
            <g style={{ transition: 'transform 900ms cubic-bezier(.6,.05,.3,1)', transformOrigin: '0 0', transform: stripMoved ? 'rotate(-90deg) translate(-' + h * U + 'px, 0)' : 'rotate(0deg)' }}>
              <rect x={0} y={0} width={h * U} height={X * U} fill="var(--s2)" opacity=".85" rx="2" />
            </g>
          </g>
          {stripMoved && (
            <text x={o + (X * U) / 2} y={o + X * U + 2 + (h * U) / 2 + 5} textAnchor="middle" fontSize="13" fill="var(--c-bg)" fontFamily="IBM Plex Mono" style={{ animation: 'fadein .6s .6s both' }}>{fmtN(h).replace('{,}', ',')}x</text>
          )}
          {/* missing corner */}
          <rect x={o + X * U + 2} y={o + X * U + 2} width={h * U} height={h * U} rx="2"
            fill={filled ? 'var(--s4)' : 'none'} stroke="var(--s4)" strokeWidth="2" strokeDasharray={filled ? '0' : '5 4'}
            style={{ transition: 'fill 500ms', opacity: stripMoved ? 1 : 0 }} />
          {stripMoved && <text x={o + X * U + 2 + (h * U) / 2} y={o + X * U + 2 + (h * U) / 2 + 5} textAnchor="middle" fontSize="12" fill={filled ? 'var(--c-bg)' : 'var(--s4)'} fontFamily="IBM Plex Mono">{fmtN(h * h).replace('{,}', ',')}</text>}
          {/* dimension labels */}
          <text x={o + (X * U) / 2} y={o - 8} textAnchor="middle" fontSize="13" fill="var(--c-muted)" fontFamily="IBM Plex Mono">x</text>
          <text x={o + X * U + 2 + (h * U) / 2} y={o - 8} textAnchor="middle" fontSize="13" fill="var(--c-muted)" fontFamily="IBM Plex Mono">{fmtN(h).replace('{,}', ',')}</text>
          {filled && (
            <g style={{ animation: 'fadein .5s both' }}>
              <rect x={o - 4} y={o - 4} width={(X + h) * U + 10} height={(X + h) * U + 10} fill="none" stroke="var(--accent)" strokeWidth="2.5" rx="3" />
              <text x={o + ((X + h) * U) / 2} y={o + (X + h) * U + 26} textAnchor="middle" fontSize="15" fill="var(--accent)" fontFamily="IBM Plex Mono">сторона x + {fmtN(h).replace('{,}', ',')}</text>
            </g>
          )}
        </svg>
        <style>{'@keyframes fadein{from{opacity:0}to{opacity:1}}'}</style>
      </div>

      <div className="grid content-start gap-3 rounded-md border border-line bg-panel p-4">
        <div className="text-lg"><Tex tex={`x^2 + ${b}x + ${q} = 0`} /></div>
        <Slider label="b (чётное, чтобы картинка была наглядной)" value={b} min={2} max={8} step={2} onChange={(v) => { setB(v); setStep(0) }} />
        <Slider label="свободный член" value={q} min={-10} max={10} step={1} onChange={setQ} />
        <div className="flex flex-wrap gap-2">
          <button className={`btn btn-sm ${step === 0 ? 'btn-primary' : ''}`} onClick={() => setStep(1)} disabled={step >= 1}>1. Разрезать bx пополам</button>
          <button className={`btn btn-sm ${step === 1 ? 'btn-primary' : ''}`} onClick={() => setStep(2)} disabled={step !== 1}>2. Достроить угол</button>
          <button className="btn btn-sm" onClick={() => setStep(0)}>Сначала</button>
        </div>
        <ol className="grid gap-2 text-[15px]">
          <li className={step >= 0 ? '' : 'opacity-40'}><Tex tex={`x^2 + ${b}x = x^2 + 2\\cdot ${fmtN(h)}\\cdot x`} /> — квадрат и две полоски.</li>
          <li className={step >= 1 ? '' : 'opacity-30'}>Полоски прикладываем к двум сторонам квадрата. Не хватает угла <Tex tex={`${fmtN(h)}^2 = ${fmtN(h * h)}`} />.</li>
          <li className={step >= 2 ? '' : 'opacity-30'}><Tex tex={`x^2 + ${b}x + ${fmtN(h * h)} = (x + ${fmtN(h)})^2`} /></li>
          <li className={step >= 2 ? '' : 'opacity-30'}>
            <Tex tex={`x^2 + ${b}x + ${q} = (x + ${fmtN(h)})^2 ${sg(q - h * h)} ${fmtN(Math.abs(q - h * h))}`} />
          </li>
          {step >= 2 && (
            <li>
              {h * h - q >= 0 ? (
                <Tex tex={`(x + ${fmtN(h)})^2 = ${fmtN(h * h - q)} \\Rightarrow x = -${fmtN(h)} \\pm ${Number.isInteger(Math.sqrt(h * h - q)) ? fmtN(Math.sqrt(h * h - q)) : `\\sqrt{${fmtN(h * h - q)}}`}`} />
              ) : (
                <span>Справа отрицательное число: <Tex tex={`(x + ${fmtN(h)})^2 = ${fmtN(h * h - q)} < 0`} />, корней нет.</span>
              )}
            </li>
          )}
        </ol>
        <div className="text-sm text-muted">Так выводится формула корней: сделайте то же для <Tex tex="ax^2 + bx + c" /> и получите <Tex tex="x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}" />.</div>
      </div>
    </div>
  )
}

function mkEq() {
  const r = () => Math.floor(Math.random() * 15) - 7
  const x1 = r(), x2 = r()
  const a = [1, 1, 1, 2, -1][Math.floor(Math.random() * 5)]
  return { a, b: -a * (x1 + x2), c: a * x1 * x2, roots: [x1, x2].sort((p, q) => p - q) }
}

function Trainer() {
  const [eq, setEq] = useState(mkEq)
  const [v1, setV1] = useState('')
  const [v2, setV2] = useState('')
  const [res, setRes] = useState<null | boolean>(null)
  const [score, setScore] = useState({ ok: 0, all: 0 })
  const [hint, setHint] = useState(0)
  useEffect(() => { setV1(''); setV2(''); setRes(null); setHint(0) }, [eq])
  const D = eq.b * eq.b - 4 * eq.a * eq.c
  const check = () => {
    const got = [parseFloat(v1.replace(',', '.')), parseFloat((v2 || v1).replace(',', '.'))].sort((p, q) => p - q)
    const ok = got.every((g, i) => Math.abs(g - eq.roots[i]) < 1e-6)
    setRes(ok)
    setScore((s) => ({ ok: s.ok + (ok ? 1 : 0), all: s.all + 1 }))
    if (ok) actions.addXp(10)
  }
  return (
    <div className={`grid gap-3 rounded-md border bg-panel p-5 ${res === true ? 'border-good' : res === false ? 'border-bad' : 'border-line'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-2xl"><Tex tex={`${polyTex(eq.a, eq.b, eq.c)} = 0`} /></div>
        <span className="chip">Решено: {score.ok} из {score.all}</span>
      </div>
      <div className="ui flex flex-wrap items-end gap-2">
        <label className="grid gap-1 text-sm text-muted">x₁<input className="w-24 rounded border border-line bg-panel-2 px-2 py-1.5 font-mono text-fg" value={v1} onChange={(e) => setV1(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && check()} /></label>
        <label className="grid gap-1 text-sm text-muted">x₂ (если корень один — оставьте пустым)<input className="w-24 rounded border border-line bg-panel-2 px-2 py-1.5 font-mono text-fg" value={v2} onChange={(e) => setV2(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && check()} /></label>
        <button className="btn btn-primary" onClick={check}>Проверить</button>
        <button className="btn" onClick={() => setHint((h) => Math.min(3, h + 1))}>Подсказка</button>
        <button className="btn" onClick={() => setEq(mkEq())}>Новое уравнение</button>
      </div>
      {hint >= 1 && <Tex tex={`D = ${fmtN(eq.b)}^2 - 4\\cdot ${paren(eq.a)}\\cdot ${paren(eq.c)} = ${D}`} />}
      {hint >= 2 && <Tex tex={`\\sqrt D = ${fmtN(Math.sqrt(D))}`} />}
      {hint >= 3 && <Tex tex={`x_1 + x_2 = ${fmtN(-eq.b / eq.a)},\\ x_1 x_2 = ${fmtN(eq.c / eq.a)}`} />}
      {res !== null && (
        <div className={res ? 'text-good' : 'text-bad'}>
          {res ? 'Верно! +10 XP' : <>Не совпало. Корни: <Tex tex={eq.roots[0] === eq.roots[1] ? `x = ${eq.roots[0]}` : `x_1 = ${eq.roots[0]},\\ x_2 = ${eq.roots[1]}`} /></>}
        </div>
      )}
      <div className="text-sm text-muted">Совет: если a = 1, сначала попробуйте подобрать корни по Виета — их сумма равна −b, произведение равно c.</div>
    </div>
  )
}
