import { useEffect, useMemo, useRef, useState } from 'react'
import { Plot, Handle, samplePath } from '../../components/Plot'
import { Segmented, Slider } from '../../components/Controls'
import { Tex } from '../../components/Tex'
import { actions } from '../../lib/progress'

/* y = a·f(b(x − h)) + k with sliders and draggable handles. */

const FAM = {
  quad: { name: 'x²', f: (x: number) => x * x, tex: 'x^2', inner: (s: string) => `(${s})^2` },
  lin: { name: 'x', f: (x: number) => x, tex: 'x', inner: (s: string) => `(${s})` },
  cube: { name: 'x³', f: (x: number) => x ** 3, tex: 'x^3', inner: (s: string) => `(${s})^3` },
  abs: { name: '|x|', f: (x: number) => Math.abs(x), tex: '|x|', inner: (s: string) => `|${s}|` },
  sqrt: { name: '√x', f: (x: number) => (x >= 0 ? Math.sqrt(x) : NaN), tex: '\\sqrt{x}', inner: (s: string) => `\\sqrt{${s}}` },
  inv: { name: '1/x', f: (x: number) => (Math.abs(x) < 1e-9 ? NaN : 1 / x), tex: '\\frac{1}{x}', inner: (s: string) => `\\frac{1}{${s}}` },
  sin: { name: 'sin x', f: Math.sin, tex: '\\sin x', inner: (s: string) => `\\sin(${s})` },
  exp: { name: '2ˣ', f: (x: number) => 2 ** x, tex: '2^x', inner: (s: string) => `2^{${s}}` },
} as const
type FamKey = keyof typeof FAM

const n = (v: number) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(1).replace('.', '{,}'))

function equation(fk: FamKey, a: number, b: number, h: number, k: number) {
  const inside = (() => {
    const bx = b === 1 ? 'x' : b === -1 ? '-x' : `${n(b)}x`
    if (h === 0) return bx
    const xh = `x ${h > 0 ? '-' : '+'} ${n(Math.abs(h))}`
    return b === 1 ? xh : `${b === -1 ? '-' : n(b)}(${xh})`
  })()
  const core = FAM[fk].inner(inside)
  const lead = a === 1 ? '' : a === -1 ? '-' : n(a)
  const tail = k === 0 ? '' : ` ${k > 0 ? '+' : '-'} ${n(Math.abs(k))}`
  return `y = ${lead}${lead && lead !== '-' ? '\\cdot ' : ''}${core}${tail}`
}

export default function FunctionExplorer() {
  const [fk, setFk] = useState<FamKey>('quad')
  const [a, setA] = useState(1)
  const [b, setB] = useState(1)
  const [h, setH] = useState(0)
  const [k, setK] = useState(0)
  const [mode, setMode] = useState<'sandbox' | 'challenge'>('sandbox')
  const [goal, setGoal] = useState(() => mkGoal('quad'))
  const [won, setWon] = useState(false)
  const drag = useRef<'vertex' | 'scale' | null>(null)
  const F = FAM[fk]
  const g = (x: number) => a * F.f(b * (x - h)) + k

  const xd: [number, number] = [-8, 8]
  const yd: [number, number] = [-6, 6]

  const scaleX = h + 1 / (b || 1)
  const scaleY = g(scaleX)

  const onPointer = (x: number, y: number, kind: 'down' | 'move' | 'up') => {
    if (kind === 'down') {
      const dv = Math.hypot(x - h, y - k)
      const ds = Math.hypot(x - scaleX, y - scaleY)
      drag.current = dv < 0.8 ? 'vertex' : ds < 0.8 && F.f(1) !== 0 ? 'scale' : null
    }
    if (kind === 'up') { drag.current = null; return }
    if (!drag.current) return
    const snap = (v: number) => Math.round(v * 2) / 2
    if (drag.current === 'vertex') { setH(snap(Math.max(-7, Math.min(7, x)))); setK(snap(Math.max(-5, Math.min(5, y)))) }
    if (drag.current === 'scale') {
      const na = (y - k) / F.f(1)
      setA(Math.round(Math.max(-4, Math.min(4, na)) * 10) / 10 || 0.1)
    }
  }

  const goalPts = useMemo(() => goal.pts, [goal])
  const hits = goalPts.map(([x, y]) => Math.abs(g(x) - y) < 0.15)
  const allHit = hits.every(Boolean)
  useEffect(() => {
    if (mode === 'challenge' && !won && allHit) {
      setWon(true)
      actions.addXp(20)
    }
  }, [mode, won, allHit])

  const reset = () => { setA(1); setB(1); setH(0); setK(0) }

  return (
    <div className="grid gap-3" style={{ ['--accent' as string]: 'var(--ink-math)' }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented value={fk} onChange={(v) => { setFk(v); reset(); setGoal(mkGoal(v)); setWon(false) }} options={(Object.keys(FAM) as FamKey[]).map((key) => ({ value: key, label: FAM[key].name }))} />
        <Segmented value={mode} onChange={(m) => { setMode(m); setWon(false); setGoal(mkGoal(fk)) }} options={[{ value: 'sandbox', label: 'Песочница' }, { value: 'challenge', label: 'Пройди через точки' }]} />
      </div>

      <div className="relative overflow-hidden rounded-md border border-line bg-panel">
        <Plot xd={xd} yd={yd} height={420} onPointer={onPointer}>
          {(s) => (
            <>
              <path d={samplePath(F.f, s, 600)} fill="none" stroke="var(--c-muted)" strokeWidth="1.5" strokeDasharray="5 5" />
              <path d={samplePath(g, s, 800)} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" />
              {mode === 'challenge' && goalPts.map(([x, y], i) => (
                <g key={i}>
                  <circle cx={s.X(x)} cy={s.Y(y)} r="9" fill="none" stroke={hits[i] ? 'var(--good)' : 'var(--c-fg)'} strokeWidth="2" />
                  <circle cx={s.X(x)} cy={s.Y(y)} r="3" fill={hits[i] ? 'var(--good)' : 'var(--c-fg)'} />
                </g>
              ))}
              <line x1={s.X(h)} x2={s.X(h)} y1={0} y2={s.H} stroke="var(--accent)" strokeOpacity=".25" strokeDasharray="3 4" />
              <Handle x={s.X(h)} y={s.Y(k)} label={`(${n(h).replace('{,}', ',')}; ${n(k).replace('{,}', ',')})`} />
              {F.f(1) !== 0 && isFinite(scaleY) && <Handle x={s.X(scaleX)} y={s.Y(scaleY)} color="var(--c-fg)" r={5} />}
            </>
          )}
        </Plot>
        <div className="pointer-events-none absolute left-3 top-3 rounded border border-line bg-panel/95 px-3 py-2 text-lg">
          <Tex tex={equation(fk, a, b, h, k)} />
        </div>
        <div className="ui pointer-events-none absolute bottom-2 right-3 text-xs text-muted">Пунктир — исходный график y = {F.name}. Тяните цветную точку и чёрную.</div>
      </div>

      {mode === 'challenge' && (
        <div className={`ui flex flex-wrap items-center gap-3 rounded border px-3 py-2 text-sm ${won ? 'border-good' : 'border-line'}`}>
          {won ? <b>Готово: график проходит через все точки.</b> : <span>Подберите a, b, h, k так, чтобы график прошёл через все отмеченные точки.</span>}
          <span className="chip">Попало: {hits.filter(Boolean).length}/{hits.length}</span>
          <button className="btn btn-sm ml-auto" onClick={() => { setGoal(mkGoal(fk)); setWon(false); reset() }}>Другие точки</button>
        </div>
      )}

      <div className="grid gap-4 rounded-md border border-line bg-panel p-4 sm:grid-cols-2">
        <Slider label={<>a — растяжение по вертикали{a < 0 ? ', отражение' : ''}</>} value={a} min={-4} max={4} step={0.1} onChange={(v) => setA(v === 0 ? 0.1 : v)} />
        <Slider label={<>b — сжатие по горизонтали</>} value={b} min={-4} max={4} step={0.1} onChange={(v) => setB(Math.abs(v) < 0.1 ? 0.1 : v)} />
        <Slider label="h — сдвиг вправо" value={h} min={-7} max={7} step={0.5} onChange={setH} />
        <Slider label="k — сдвиг вверх" value={k} min={-5} max={5} step={0.5} onChange={setK} />
        <div className="text-sm text-muted sm:col-span-2">
          Сдвиг <b className="text-fg">вправо</b> на h даёт <Tex tex="x - h" /> внутри функции. Поэтому знак «минус» в скобках означает движение в положительную сторону — это самая частая ошибка.
        </div>
        <button className="btn btn-sm w-fit" onClick={reset}>Сбросить параметры</button>
      </div>
    </div>
  )
}

function mkGoal(fk: FamKey) {
  const r = (lo: number, hi: number, st = 1) => lo + Math.round((Math.random() * (hi - lo)) / st) * st
  for (let tries = 0; tries < 50; tries++) {
    const a = [-2, -1, -0.5, 0.5, 1, 2][r(0, 5)]
    const h = r(-3, 3)
    const k = r(-3, 3)
    const F = FAM[fk].f
    const g = (x: number) => a * F(x - h) + k
    const xs = fk === 'sqrt' ? [h, h + 1, h + 4] : fk === 'inv' ? [h - 1, h + 1, h + 2] : fk === 'lin' ? [h - 2, h + 2] : [h - 1, h, h + 2]
    const pts = xs.map((x) => [x, g(x)] as [number, number])
    if (pts.every(([x, y]) => isFinite(y) && Math.abs(y) < 5.5 && Math.abs(x) < 7.5)) return { pts }
  }
  return { pts: [[0, 0]] as [number, number][] }
}
