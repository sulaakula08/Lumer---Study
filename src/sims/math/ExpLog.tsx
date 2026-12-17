import { useEffect, useRef, useState } from 'react'
import { Plot, samplePath } from '../../components/Plot'
import { Readout, Segmented, Slider } from '../../components/Controls'
import { Tex } from '../../components/Tex'
import { actions } from '../../lib/progress'
import { fmtN } from './Quadratic'

/* Exponential and logarithmic functions: the reflection in y = x as an
   animation, solving a^x = b and log_a x = c, and a working slide rule. */

type Mode = 'graph' | 'solve' | 'rule' | 'drill'

export default function ExpLog() {
  const [mode, setMode] = useState<Mode>('graph')
  return (
    <div className="grid gap-3" style={{ ['--accent' as string]: 'var(--ink-math)' }}>
      <Segmented value={mode} onChange={setMode} options={[
        { value: 'graph', label: 'Графики и отражение' },
        { value: 'solve', label: 'Уравнения' },
        { value: 'rule', label: 'Логарифмическая линейка' },
        { value: 'drill', label: 'Устный счёт' },
      ]} />
      {mode === 'graph' && <Graphs />}
      {mode === 'solve' && <Solve />}
      {mode === 'rule' && <SlideRule />}
      {mode === 'drill' && <Drill />}
    </div>
  )
}

const logb = (a: number, x: number) => Math.log(x) / Math.log(a)

function Graphs() {
  const [a, setA] = useState(2)
  const [t, setT] = useState(0) // 0 = exponential, 1 = reflected (log)
  const [playing, setPlaying] = useState(false)
  const raf = useRef(0)

  const animate = () => {
    if (playing) return
    setPlaying(true)
    const from = t < 0.5 ? 0 : 1, to = 1 - from
    const start = performance.now()
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / 1600)
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2
      setT(from + (to - from) * e)
      if (k < 1) raf.current = requestAnimationFrame(step)
      else setPlaying(false)
    }
    raf.current = requestAnimationFrame(step)
  }
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const xd: [number, number] = [-6, 6]
  const yd: [number, number] = [-4.5, 4.5]
  // morph: points (x, a^x) -> (a^x, x)
  const morph = (() => {
    let d = ''
    const N = 300
    for (let i = 0; i <= N; i++) {
      const x = -7 + (14 * i) / N
      const y = a ** x
      if (!isFinite(y) || y > 40) continue
      const px = (1 - t) * x + t * y
      const py = (1 - t) * y + t * x
      d += (d ? 'L' : 'M') + px.toFixed(3) + ',' + py.toFixed(3)
    }
    return d
  })()
  const probes = [-1, 0, 1, 2]

  return (
    <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
      <div className="relative overflow-hidden rounded-md border border-line bg-panel">
        <Plot xd={xd} yd={yd} height={420}>
          {(s) => (
            <>
              <line x1={s.X(-6)} y1={s.Y(-6)} x2={s.X(6)} y2={s.Y(6)} stroke="var(--c-muted)" strokeDasharray="6 5" />
              <text x={s.X(3.6)} y={s.Y(3.9)} fontSize="12" fill="var(--c-muted)" fontFamily="IBM Plex Sans">y = x</text>
              <path d={samplePath((x) => a ** x, s, 500)} fill="none" stroke="var(--s1)" strokeWidth="2" opacity={t > 0.02 ? 0.35 : 1} />
              {t > 0.98 && <path d={samplePath((x) => (x > 0 ? logb(a, x) : NaN), s, 800, 0.001, 6)} fill="none" stroke="var(--s2)" strokeWidth="2.75" />}
              {t > 0.02 && t <= 0.98 && (
                <g transform={`translate(${s.X(0)},${s.Y(0)}) scale(${(s.X(1) - s.X(0))},${(s.Y(1) - s.Y(0))})`}>
                  <path d={morph} fill="none" stroke="var(--accent)" strokeWidth={2.75 / (s.X(1) - s.X(0))} vectorEffect="non-scaling-stroke" />
                </g>
              )}
              {probes.map((x) => {
                const y = a ** x
                const P = [(1 - t) * x + t * y, (1 - t) * y + t * x]
                return (
                  <g key={x}>
                    <line x1={s.X(x)} y1={s.Y(y)} x2={s.X(y)} y2={s.Y(x)} stroke="var(--c-muted)" strokeDasharray="2 4" opacity=".7" />
                    <circle cx={s.X(x)} cy={s.Y(y)} r="3.5" fill="var(--s1)" />
                    <circle cx={s.X(P[0])} cy={s.Y(P[1])} r="5" fill="var(--accent)" stroke="var(--c-panel)" strokeWidth="2" />
                  </g>
                )
              })}
            </>
          )}
        </Plot>
        <div className="pointer-events-none absolute left-3 top-3 grid gap-1 rounded border border-line bg-panel/95 px-3 py-2">
          <span style={{ color: 'var(--s1)' }}><Tex tex={`y = ${fmtN(a)}^x`} /></span>
          <span style={{ color: 'var(--s2)', opacity: t > 0.98 ? 1 : 0.4 }}><Tex tex={`y = \\log_{${fmtN(a)}} x`} /></span>
        </div>
      </div>
      <div className="grid content-start gap-3">
        <div className="grid gap-4 rounded-md border border-line bg-panel p-4">
          <Slider label="основание a" value={a} min={0.2} max={5} step={0.1} onChange={(v) => setA(Math.abs(v - 1) < 0.05 ? 1.1 : +v.toFixed(1))} />
          <div className="flex flex-wrap gap-1">
            {[2, 3, 10, 0.5, Math.E].map((v) => <button key={v} className="btn btn-sm" onClick={() => setA(v)}>{v === Math.E ? 'e' : String(v).replace('.', ',')}</button>)}
          </div>
          <button className="btn btn-primary" onClick={animate} disabled={playing}>{t < 0.5 ? 'Отразить относительно y = x' : 'Вернуть показательную'}</button>
        </div>
        <div className="grid gap-2 rounded-md border border-line bg-panel p-4 text-[15px]">
          <div>Отражение меняет местами <b>x</b> и <b>y</b>: точка <Tex tex="(x;\ a^x)" /> переходит в <Tex tex="(a^x;\ x)" />. Поэтому логарифм — обратная функция к показательной.</div>
          <table className="ui w-full text-sm">
            <thead><tr className="text-muted"><th className="text-left font-normal" /><th className="text-left font-normal"><Tex tex="a^x" /></th><th className="text-left font-normal"><Tex tex="\log_a x" /></th></tr></thead>
            <tbody>
              <tr><td className="py-0.5 text-muted">область определения</td><td><Tex tex="\mathbb R" /></td><td><Tex tex="(0;+\infty)" /></td></tr>
              <tr><td className="py-0.5 text-muted">множество значений</td><td><Tex tex="(0;+\infty)" /></td><td><Tex tex="\mathbb R" /></td></tr>
              <tr><td className="py-0.5 text-muted">общая точка</td><td><Tex tex="(0;\,1)" /></td><td><Tex tex="(1;\,0)" /></td></tr>
              <tr><td className="py-0.5 text-muted">монотонность</td><td colSpan={2}>{a > 1 ? 'обе возрастают (a > 1)' : 'обе убывают (0 < a < 1)'}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function Solve() {
  const [kind, setKind] = useState<'exp' | 'log'>('exp')
  const [a, setA] = useState(2)
  const [b, setB] = useState(8)
  const [c, setC] = useState(2)
  const x = kind === 'exp' ? logb(a, b) : a ** c
  const nice = (v: number) => Math.abs(v - Math.round(v)) < 1e-9
  const xd: [number, number] = kind === 'exp' ? [-4, 6] : [-1, 12]
  const yd: [number, number] = kind === 'exp' ? [-1, 12] : [-4, 4]
  return (
    <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
      <div className="overflow-hidden rounded-md border border-line bg-panel">
        <Plot xd={xd} yd={yd} height={380}>
          {(s) => kind === 'exp' ? (
            <>
              <path d={samplePath((t) => a ** t, s, 500)} fill="none" stroke="var(--s1)" strokeWidth="2.75" />
              <line x1={0} x2={s.W} y1={s.Y(b)} y2={s.Y(b)} stroke="var(--accent)" strokeDasharray="6 4" strokeWidth="1.5" />
              {b > 0 && isFinite(x) && (
                <>
                  <line x1={s.X(x)} x2={s.X(x)} y1={s.Y(b)} y2={s.Y(0)} stroke="var(--accent)" strokeDasharray="2 3" />
                  <circle cx={s.X(x)} cy={s.Y(b)} r="6" fill="var(--accent)" stroke="var(--c-panel)" strokeWidth="2" />
                  <circle cx={s.X(x)} cy={s.Y(0)} r="4" fill="var(--accent)" />
                </>
              )}
            </>
          ) : (
            <>
              <path d={samplePath((t) => (t > 0 ? logb(a, t) : NaN), s, 800, 0.001, xd[1])} fill="none" stroke="var(--s2)" strokeWidth="2.75" />
              <line x1={0} x2={s.W} y1={s.Y(c)} y2={s.Y(c)} stroke="var(--accent)" strokeDasharray="6 4" strokeWidth="1.5" />
              {x < xd[1] && (
                <>
                  <line x1={s.X(x)} x2={s.X(x)} y1={s.Y(c)} y2={s.Y(0)} stroke="var(--accent)" strokeDasharray="2 3" />
                  <circle cx={s.X(x)} cy={s.Y(c)} r="6" fill="var(--accent)" stroke="var(--c-panel)" strokeWidth="2" />
                </>
              )}
            </>
          )}
        </Plot>
      </div>
      <div className="grid content-start gap-3">
        <div className="grid gap-4 rounded-md border border-line bg-panel p-4">
          <Segmented value={kind} onChange={setKind} options={[{ value: 'exp', label: 'aˣ = b' }, { value: 'log', label: 'logₐ x = c' }]} />
          <Slider label="a" value={a} min={0.5} max={5} step={0.5} onChange={(v) => setA(v === 1 ? 1.5 : v)} />
          {kind === 'exp' ? <Slider label="b" value={b} min={-2} max={11} step={0.5} onChange={setB} /> : <Slider label="c" value={c} min={-3} max={3} step={0.5} onChange={setC} />}
        </div>
        <div className="grid gap-2 rounded-md border border-line bg-panel p-4 text-[17px]">
          {kind === 'exp' ? (
            b <= 0 ? <div><Tex tex={`${fmtN(a)}^x = ${fmtN(b)}`} />: решений нет, ведь <Tex tex="a^x > 0" /> при любом x — горизонталь не пересекает график.</div> : (
              <>
                <Tex block tex={`${fmtN(a)}^x = ${fmtN(b)}`} />
                <Tex block tex={`x = \\log_{${fmtN(a)}} ${fmtN(b)} ${nice(x) ? `= ${fmtN(x)}` : `\\approx ${fmtN(x, 3)}`}`} />
                {nice(x) && <div className="text-sm text-muted">Проверка: <Tex tex={`${fmtN(a)}^{${fmtN(x)}} = ${fmtN(b)}`} /></div>}
              </>
            )
          ) : (
            <>
              <Tex block tex={`\\log_{${fmtN(a)}} x = ${fmtN(c)}`} />
              <Tex block tex={`x = ${fmtN(a)}^{${fmtN(c)}} ${nice(x) ? `= ${fmtN(x)}` : `\\approx ${fmtN(x, 3)}`}`} />
              <div className="text-sm text-muted">Не забывайте ОДЗ: под логарифмом только положительные числа, основание <Tex tex="a > 0,\ a \ne 1" />.</div>
            </>
          )}
        </div>
        <div className="grid gap-1 rounded-md border border-line bg-panel p-4 text-sm">
          <div className="ui text-xs font-semibold uppercase tracking-wide text-muted">Свойства логарифмов</div>
          <Tex tex="\log_a(xy) = \log_a x + \log_a y" />
          <Tex tex="\log_a\frac{x}{y} = \log_a x - \log_a y" />
          <Tex tex="\log_a x^k = k\log_a x" />
          <Tex tex="\log_a x = \frac{\log_c x}{\log_c a}" />
        </div>
      </div>
    </div>
  )
}

/* Slide rule: lengths on both scales are lg x, so sliding adds logarithms. */
function SlideRule() {
  const [x, setX] = useState(2)
  const [y, setY] = useState(3.5)
  const L = 640, o = 30
  const pos = (v: number) => o + Math.log10(v) * L
  const shift = Math.log10(x) * L
  const prod = x * y
  const wrap = prod > 10
  const ticks: { v: number; big: boolean }[] = []
  for (let v = 1; v <= 10.001; v += 0.1) {
    const r = Math.round(v * 10) / 10
    ticks.push({ v: r, big: Math.abs(r - Math.round(r)) < 1e-9 })
  }
  return (
    <div className="grid gap-3">
      <div className="overflow-x-auto rounded-md border border-line bg-panel p-3">
        <svg viewBox={`0 0 ${L + o * 2 + 640} 190`} className="block w-full min-w-[640px]" style={{ maxWidth: 'none' }}>
          {/* fixed scale D */}
          <rect x={o - 10} y={20} width={L * 2 + 20} height={60} fill="var(--c-panel-2)" stroke="var(--c-border)" rx="3" />
          {[0, 1].map((dec) => ticks.map((t) => (
            <g key={dec + '-' + t.v}>
              <line x1={pos(t.v) + dec * L} x2={pos(t.v) + dec * L} y1={80} y2={80 - (t.big ? 18 : 8)} stroke="var(--c-fg)" strokeWidth={t.big ? 1.5 : 0.8} />
              {t.big && <text x={pos(t.v) + dec * L} y={56} textAnchor="middle" fontSize="13" fill="var(--c-fg)" fontFamily="IBM Plex Mono">{dec ? t.v * 10 : t.v}</text>}
            </g>
          )))}
          <text x={o - 16} y={42} textAnchor="end" fontSize="12" fill="var(--c-muted)">D</text>
          {/* sliding scale C */}
          <g style={{ transition: 'transform .45s cubic-bezier(.5,.1,.3,1)', transform: `translateX(${shift}px)` }}>
            <rect x={o - 10} y={82} width={L + 20} height={60} fill="var(--c-panel)" stroke="var(--accent)" rx="3" />
            {ticks.map((t) => (
              <g key={t.v}>
                <line x1={pos(t.v)} x2={pos(t.v)} y1={82} y2={82 + (t.big ? 18 : 8)} stroke="var(--c-fg)" strokeWidth={t.big ? 1.5 : 0.8} />
                {t.big && <text x={pos(t.v)} y={116} textAnchor="middle" fontSize="13" fill="var(--c-fg)" fontFamily="IBM Plex Mono">{t.v}</text>}
              </g>
            ))}
            <line x1={pos(y)} x2={pos(y)} y1={10} y2={150} stroke="var(--accent)" strokeWidth="2" />
            <text x={pos(y)} y={166} textAnchor="middle" fontSize="13" fill="var(--accent)" fontFamily="IBM Plex Mono">y = {String(y).replace('.', ',')}</text>
          </g>
          <line x1={pos(x)} x2={pos(x)} y1={10} y2={82} stroke="var(--s2)" strokeWidth="2" />
          <text x={pos(x)} y={10} textAnchor="middle" fontSize="12" fill="var(--s2)" fontFamily="IBM Plex Mono" dy="-2">x</text>
          <text x={o + 6} y={136} fontSize="12" fill="var(--c-muted)">C</text>
        </svg>
      </div>
      <div className="grid gap-3 lg:grid-cols-[1fr_1fr]">
        <div className="grid gap-4 rounded-md border border-line bg-panel p-4">
          <Slider label="x (начало шкалы C ставим на x)" value={x} min={1} max={9.9} step={0.1} onChange={setX} />
          <Slider label="y (читаем под ним произведение)" value={y} min={1} max={9.9} step={0.1} onChange={setY} />
        </div>
        <div className="grid gap-2 rounded-md border border-line bg-panel p-4">
          <div className="grid grid-cols-3 gap-2">
            <Readout label="lg x" value={Math.log10(x).toFixed(3)} />
            <Readout label="lg y" value={Math.log10(y).toFixed(3)} />
            <Readout label="x · y" value={prod.toFixed(2).replace('.', ',')} />
          </div>
          <Tex block tex={`\\lg ${fmtN(x)} + \\lg ${fmtN(y)} = ${(Math.log10(x) + Math.log10(y)).toFixed(3).replace('.', '{,}')} = \\lg ${fmtN(prod, 2)}`} />
          <div className="text-sm text-muted">Расстояния на шкалах пропорциональны логарифмам. Сдвинуть шкалу на <Tex tex="\lg x" /> и отложить ещё <Tex tex="\lg y" /> — значит сложить логарифмы, а это умножение. {wrap ? 'Произведение больше 10 — читаем на второй декаде шкалы D.' : ''} Так инженеры считали до появления калькуляторов.</div>
        </div>
      </div>
    </div>
  )
}

function mkDrill() {
  const r = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1))
  const a = [2, 3, 5, 10, 4][r(0, 4)]
  const k = r(-2, a === 2 ? 6 : 3)
  const type = r(0, 2)
  if (type === 0) return { tex: `\\log_{${a}} ${a ** k < 1 ? `\\frac{1}{${a ** -k}}` : a ** k}`, ans: k }
  if (type === 1) { const m = r(1, 3), n = r(1, 3); return { tex: `\\log_{${a}} ${a ** m} + \\log_{${a}} ${a ** n}`, ans: m + n } }
  return { tex: `${a}^{\\log_{${a}} ${r(2, 9)}}`.replace(/\{(\d)\}$/, '{$1}'), ans: NaN }
}

function Drill() {
  const [t, setT] = useState(() => fix(mkDrill()))
  const [v, setV] = useState('')
  const [res, setRes] = useState<null | boolean>(null)
  const [n, setN] = useState(0)
  useEffect(() => { setV(''); setRes(null) }, [t])
  const check = () => {
    const ok = Math.abs(parseFloat(v.replace(',', '.')) - t.ans) < 1e-9
    setRes(ok)
    if (ok) { actions.addXp(3); setN((k) => k + 1) }
  }
  return (
    <div className={`grid gap-4 rounded-md border bg-panel p-6 ${res === true ? 'border-good' : res === false ? 'border-bad' : 'border-line'}`}>
      <div className="flex justify-between"><span className="text-muted">Вычислите</span><span className="chip">Верно: {n}</span></div>
      <div className="flex flex-wrap items-center gap-3 text-3xl">
        <Tex tex={`${t.tex} =`} />
        <input autoFocus className="w-24 rounded border-2 border-[var(--accent)] bg-panel-2 px-3 py-1 font-mono text-2xl text-fg" value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (res === null ? check() : setT(fix(mkDrill())))} />
      </div>
      <div className="flex gap-2">
        <button className="btn btn-primary" onClick={check}>Проверить</button>
        <button className="btn" onClick={() => setT(fix(mkDrill()))}>Дальше</button>
      </div>
      {res !== null && <div className={res ? 'text-good' : 'text-bad'}>{res ? 'Верно!' : `Ответ: ${t.ans}`} Подсказка: <Tex tex="\log_a a^k = k,\quad a^{\log_a b} = b" /></div>}
    </div>
  )
}
function fix(t: { tex: string; ans: number }) {
  if (!isNaN(t.ans)) return t
  const m = t.tex.match(/\\log_\{\d+\} (\d+)\}$/)
  return { tex: t.tex, ans: m ? +m[1] : 0 }
}
