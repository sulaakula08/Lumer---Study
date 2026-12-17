import { useEffect, useRef, useState } from 'react'
import { Plot, samplePath } from '../../components/Plot'
import { Readout, Segmented, Slider, Toggle } from '../../components/Controls'
import { Tex } from '../../components/Tex'
import { actions } from '../../lib/progress'

/* Unit circle: drag the point, watch sin/cos unroll into waves,
   solve sin x = a, cos x = a, tg x = a, and a find-the-angle game. */

const TAU = Math.PI * 2
const C1 = 'var(--s1)' // cos
const C2 = 'var(--s2)' // sin
const C3 = 'var(--s4)' // tg

export function piTex(t: number) {
  const r = t / Math.PI
  for (const d of [1, 2, 3, 4, 6]) {
    const n = Math.round(r * d)
    if (Math.abs(r * d - n) < 1e-6) {
      if (n === 0) return '0'
      const sign = n < 0 ? '-' : ''
      const an = Math.abs(n)
      if (d === 1) return `${sign}${an === 1 ? '' : an}\\pi`
      return `${sign}\\frac{${an === 1 ? '' : an}\\pi}{${d}}`
    }
  }
  return (t).toFixed(2).replace('.', '{,}')
}

const VAL: [number, string][] = [
  [0, '0'], [0.5, '\\tfrac12'], [Math.SQRT2 / 2, '\\tfrac{\\sqrt2}{2}'], [Math.sqrt(3) / 2, '\\tfrac{\\sqrt3}{2}'], [1, '1'],
]
export function valTex(v: number) {
  for (const [x, s] of VAL) {
    if (Math.abs(Math.abs(v) - x) < 1e-6) return (v < 0 ? '-' : '') + s
  }
  return v.toFixed(3).replace('.', '{,}')
}

const norm = (t: number) => ((t % TAU) + TAU) % TAU
const SPECIAL = Array.from({ length: 24 }, (_, i) => (i * Math.PI) / 12)
const SNAP = [0, 1, 2, 3, 4, 6, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 22].map((k) => (k * Math.PI) / 12)

type Mode = 'explore' | 'solve' | 'game'
type Fn = 'sin' | 'cos' | 'tg'

export default function UnitCircle() {
  const [mode, setMode] = useState<Mode>('explore')
  const [t, setT] = useState(Math.PI / 6)
  const [play, setPlay] = useState(false)
  const [snap, setSnap] = useState(true)
  const [showTan, setShowTan] = useState(false)
  const [fn, setFn] = useState<Fn>('sin')
  const [a, setA] = useState(0.5)
  const [task, setTask] = useState(() => mkTask())
  const [result, setResult] = useState<null | boolean>(null)
  const [streak, setStreak] = useState(0)
  const drag = useRef(false)
  const svg = useRef<SVGSVGElement>(null)

  useEffect(() => {
    if (!play) return
    let raf = 0
    let last = performance.now()
    const step = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      setT((v) => (v + dt * 0.9) % (TAU * 2))
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [play])

  const R = 120, CX = 160, CY = 160
  const px = (x: number) => CX + x * R
  const py = (y: number) => CY - y * R

  const onPointer = (e: React.PointerEvent, kind: 'down' | 'move' | 'up') => {
    if (kind === 'down') { drag.current = true; setPlay(false); (e.currentTarget as Element).setPointerCapture(e.pointerId) }
    if (kind === 'up') { drag.current = false; return }
    if (!drag.current) return
    const p = svg.current!.createSVGPoint()
    p.x = e.clientX; p.y = e.clientY
    const q = p.matrixTransform(svg.current!.getScreenCTM()!.inverse())
    let ang = norm(Math.atan2(CY - q.y, q.x - CX))
    if (snap) {
      const best = SNAP.concat([TAU]).reduce((b, s) => (Math.abs(s - ang) < Math.abs(b - ang) ? s : b), 0)
      if (Math.abs(best - ang) < 0.09) ang = best % TAU
    }
    setT(ang)
  }

  const c = Math.cos(t), s = Math.sin(t)
  const tg = Math.abs(c) < 1e-9 ? NaN : s / c
  const tn = norm(t)

  // solutions of the chosen equation on [-2π; 2π]
  const sols: number[] = []
  let base: number[] = []
  if (fn === 'sin' && Math.abs(a) <= 1) base = [Math.asin(a), Math.PI - Math.asin(a)]
  if (fn === 'cos' && Math.abs(a) <= 1) base = [Math.acos(a), -Math.acos(a)]
  if (fn === 'tg') base = [Math.atan(a)]
  const period = fn === 'tg' ? Math.PI : TAU
  for (const b0 of base) for (let k = -4; k <= 4; k++) {
    const x = b0 + k * period
    if (x >= -TAU - 1e-9 && x <= TAU + 1e-9 && !sols.some((y) => Math.abs(y - x) < 1e-6)) sols.push(x)
  }
  sols.sort((x, y) => x - y)

  const general = (() => {
    const at = valTex(a)
    if (fn === 'sin') {
      if (Math.abs(a) > 1) return '\\text{решений нет: } |\\sin x| \\le 1'
      if (Math.abs(a) < 1e-9) return 'x = \\pi n,\\ n\\in\\mathbb Z'
      if (Math.abs(a - 1) < 1e-9) return 'x = \\frac{\\pi}{2} + 2\\pi n'
      if (Math.abs(a + 1) < 1e-9) return 'x = -\\frac{\\pi}{2} + 2\\pi n'
      return `x = (-1)^n \\arcsin\\left(${at}\\right) + \\pi n = (-1)^n\\cdot ${piTex(Math.asin(a))} + \\pi n`
    }
    if (fn === 'cos') {
      if (Math.abs(a) > 1) return '\\text{решений нет: } |\\cos x| \\le 1'
      if (Math.abs(a) < 1e-9) return 'x = \\frac{\\pi}{2} + \\pi n,\\ n\\in\\mathbb Z'
      if (Math.abs(a - 1) < 1e-9) return 'x = 2\\pi n'
      if (Math.abs(a + 1) < 1e-9) return 'x = \\pi + 2\\pi n'
      return `x = \\pm\\arccos\\left(${at}\\right) + 2\\pi n = \\pm ${piTex(Math.acos(a))} + 2\\pi n`
    }
    return `x = \\operatorname{arctg}(${a.toFixed(2).replace('.', '{,}')}) + \\pi n = ${piTex(Math.atan(a))} + \\pi n`
  })()

  const check = () => {
    const ok = task.answers.some((ans) => Math.abs(norm(t) - norm(ans)) < 0.06)
    setResult(ok)
    if (ok) { setStreak((v) => v + 1); actions.addXp(5) } else setStreak(0)
  }

  // wave graph
  const xd: [number, number] = mode === 'solve' ? [-TAU - 0.3, TAU + 0.3] : [-0.3, TAU * 2 + 0.3]
  const yd: [number, number] = [-1.8, 1.8]
  const tt = mode === 'solve' ? tn : t

  return (
    <div className="grid gap-3" style={{ ['--accent' as string]: 'var(--ink-math)' }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented value={mode} onChange={(m) => { setMode(m); setPlay(false); setResult(null) }} options={[
          { value: 'explore', label: 'Окружность и волны' },
          { value: 'solve', label: 'Решение уравнений' },
          { value: 'game', label: 'Найди угол' },
        ]} />
        {mode === 'explore' && (
          <div className="flex items-center gap-2">
            <button className="btn btn-sm" onClick={() => setPlay((p) => !p)}>{play ? 'Пауза' : 'Запустить вращение'}</button>
            <button className="btn btn-sm" onClick={() => { setPlay(false); setT(0) }}>В ноль</button>
          </div>
        )}
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,360px)_1fr]">
        <div className="rounded-md border border-line bg-panel p-2">
          <svg ref={svg} viewBox="0 0 320 320" className="block w-full touch-none select-none"
            onPointerDown={(e) => onPointer(e, 'down')} onPointerMove={(e) => onPointer(e, 'move')} onPointerUp={(e) => onPointer(e, 'up')}>
            <line x1={10} x2={310} y1={CY} y2={CY} stroke="var(--c-muted)" />
            <line y1={10} y2={310} x1={CX} x2={CX} stroke="var(--c-muted)" />
            <circle cx={CX} cy={CY} r={R} fill="none" stroke="var(--c-fg)" strokeOpacity=".5" strokeWidth="1.5" />
            {SPECIAL.map((sp, i) => (
              <circle key={i} cx={px(Math.cos(sp))} cy={py(Math.sin(sp))} r={SNAP.some((v) => Math.abs(v - sp) < 1e-9) ? 2.5 : 1.2} fill="var(--c-muted)" />
            ))}
            {[0, 1, 2, 3].map((k) => (
              <text key={k} x={px(Math.cos((k * Math.PI) / 2) * 1.17)} y={py(Math.sin((k * Math.PI) / 2) * 1.17) + 4} fontSize="11" textAnchor="middle" fill="var(--c-muted)" fontFamily="IBM Plex Sans">
                {['0', 'π/2', 'π', '3π/2'][k]}
              </text>
            ))}

            {mode === 'solve' && fn === 'sin' && Math.abs(a) <= 1.3 && (
              <line x1={px(-1.3)} x2={px(1.3)} y1={py(a)} y2={py(a)} stroke={C2} strokeDasharray="5 4" strokeWidth="1.5" />
            )}
            {mode === 'solve' && fn === 'cos' && Math.abs(a) <= 1.3 && (
              <line y1={py(-1.3)} y2={py(1.3)} x1={px(a)} x2={px(a)} stroke={C1} strokeDasharray="5 4" strokeWidth="1.5" />
            )}
            {mode === 'solve' && fn === 'tg' && (
              <>
                <line x1={px(1)} x2={px(1)} y1={py(-1.3)} y2={py(1.3)} stroke={C3} strokeOpacity=".6" />
                <line x1={px(-1.3)} y1={py(-1.3 * a)} x2={px(1.3)} y2={py(1.3 * a)} stroke={C3} strokeDasharray="5 4" strokeWidth="1.5" />
                <circle cx={px(1)} cy={py(a)} r="4" fill={C3} />
              </>
            )}
            {mode === 'solve' && base.map((b0, i) => (
              <g key={i}>
                <line x1={CX} y1={CY} x2={px(Math.cos(b0))} y2={py(Math.sin(b0))} stroke="var(--accent)" strokeWidth="1.5" />
                <circle cx={px(Math.cos(b0))} cy={py(Math.sin(b0))} r="7" fill="var(--accent)" stroke="var(--c-panel)" strokeWidth="2" />
                {fn === 'tg' && <circle cx={px(-Math.cos(b0))} cy={py(-Math.sin(b0))} r="7" fill="var(--accent)" stroke="var(--c-panel)" strokeWidth="2" />}
              </g>
            ))}

            {mode !== 'solve' && (
              <>
                {/* angle arc */}
                <path d={arc(CX, CY, 26, 0, tn)} fill="none" stroke="var(--accent)" strokeWidth="2" />
                {/* projections */}
                <line x1={px(c)} y1={py(s)} x2={px(c)} y2={CY} stroke={C2} strokeWidth="1" strokeDasharray="3 3" />
                <line x1={px(c)} y1={py(s)} x2={CX} y2={py(s)} stroke={C1} strokeWidth="1" strokeDasharray="3 3" />
                <line x1={CX} y1={CY} x2={px(c)} y2={CY} stroke={C1} strokeWidth="4" strokeLinecap="round" />
                <line x1={px(c)} y1={CY} x2={px(c)} y2={py(s)} stroke={C2} strokeWidth="4" strokeLinecap="round" />
                {showTan && isFinite(tg) && Math.abs(tg) < 2.2 && (
                  <>
                    <line x1={px(1)} x2={px(1)} y1={py(-1.3)} y2={py(1.3)} stroke={C3} strokeOpacity=".4" />
                    <line x1={CX} y1={CY} x2={px(1)} y2={py(tg)} stroke={C3} strokeOpacity=".5" strokeDasharray="3 3" />
                    <line x1={px(1)} y1={CY} x2={px(1)} y2={py(tg)} stroke={C3} strokeWidth="4" strokeLinecap="round" />
                  </>
                )}
                <line x1={CX} y1={CY} x2={px(c)} y2={py(s)} stroke="var(--c-fg)" strokeWidth="2" />
                <circle cx={px(c)} cy={py(s)} r="18" fill="transparent" className="cursor-grab" />
                <circle cx={px(c)} cy={py(s)} r="8" fill="var(--accent)" stroke="var(--c-panel)" strokeWidth="2.5" className="cursor-grab" />
              </>
            )}
          </svg>
          {mode !== 'solve' && (
            <div className="ui flex flex-wrap items-center gap-3 px-2 pb-1 text-sm">
              <Toggle checked={snap} onChange={setSnap} label="Притягивать к «табличным» углам" />
              {mode === 'explore' && <Toggle checked={showTan} onChange={setShowTan} label="Линия тангенсов" />}
            </div>
          )}
        </div>

        <div className="grid content-start gap-3">
          <div className="overflow-hidden rounded-md border border-line bg-panel">
            <Plot xd={xd} yd={yd} height={260} labels={false}>
              {(S) => (
                <>
                  {Array.from({ length: 17 }, (_, i) => -TAU + (i * Math.PI) / 2).filter((v) => v >= xd[0] && v <= xd[1]).map((v) => (
                    <text key={v} x={S.X(v)} y={S.Y(0) + 14} fontSize="10" textAnchor="middle" fill="var(--c-muted)" fontFamily="IBM Plex Sans">{piLabel(v)}</text>
                  ))}
                  {[-1, 1].map((v) => <text key={v} x={S.X(0) - 4} y={S.Y(v) + 4} fontSize="10" textAnchor="end" fill="var(--c-muted)">{v}</text>)}
                  {mode !== 'solve' ? (
                    <>
                      <path d={samplePath(Math.cos, S, 600)} fill="none" stroke={C1} strokeOpacity=".22" strokeWidth="2" />
                      <path d={samplePath(Math.sin, S, 600)} fill="none" stroke={C2} strokeOpacity=".22" strokeWidth="2" />
                      <path d={samplePath(Math.cos, S, 600, 0, tt)} fill="none" stroke={C1} strokeWidth="2.5" />
                      <path d={samplePath(Math.sin, S, 600, 0, tt)} fill="none" stroke={C2} strokeWidth="2.5" />
                      {showTan && <path d={samplePath(Math.tan, S, 900, 0, tt)} fill="none" stroke={C3} strokeWidth="2" />}
                      <line x1={S.X(tt)} x2={S.X(tt)} y1={0} y2={S.H} stroke="var(--accent)" strokeOpacity=".35" />
                      <circle cx={S.X(tt)} cy={S.Y(Math.cos(tt))} r="5" fill={C1} />
                      <circle cx={S.X(tt)} cy={S.Y(Math.sin(tt))} r="5" fill={C2} />
                    </>
                  ) : (
                    <>
                      <path d={samplePath(fn === 'sin' ? Math.sin : fn === 'cos' ? Math.cos : Math.tan, S, 1200)} fill="none" stroke={fn === 'sin' ? C2 : fn === 'cos' ? C1 : C3} strokeWidth="2.5" />
                      <line x1={0} x2={S.W} y1={S.Y(a)} y2={S.Y(a)} stroke="var(--accent)" strokeDasharray="6 4" strokeWidth="1.5" />
                      {sols.map((x) => (
                        <g key={x}>
                          <line x1={S.X(x)} x2={S.X(x)} y1={S.Y(a)} y2={S.Y(0)} stroke="var(--accent)" strokeOpacity=".5" strokeDasharray="2 3" />
                          <circle cx={S.X(x)} cy={S.Y(a)} r="5" fill="var(--accent)" stroke="var(--c-panel)" strokeWidth="2" />
                        </g>
                      ))}
                    </>
                  )}
                </>
              )}
            </Plot>
            <div className="ui flex flex-wrap gap-4 border-t border-line px-3 py-1.5 text-xs text-muted">
              {mode !== 'solve' ? (
                <>
                  <span><i className="mr-1 inline-block h-0.5 w-4 align-middle" style={{ background: C1 }} />cos x — проекция на ось Ox</span>
                  <span><i className="mr-1 inline-block h-0.5 w-4 align-middle" style={{ background: C2 }} />sin x — проекция на ось Oy</span>
                  {showTan && <span><i className="mr-1 inline-block h-0.5 w-4 align-middle" style={{ background: C3 }} />tg x</span>}
                </>
              ) : (
                <span>Решения на отрезке [−2π; 2π]: {sols.length ? sols.map((x) => piLabel(x)).join(';  ') : 'нет'}</span>
              )}
            </div>
          </div>

          {mode === 'explore' && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Readout label="угол, рад" value={<Tex tex={piTex(snapVal(tn))} />} />
              <Readout label="угол, °" value={`${((tn * 180) / Math.PI).toFixed(0)}°`} />
              <Readout label="cos" value={<Tex tex={valTex(c)} />} />
              <Readout label="sin" value={<Tex tex={valTex(s)} />} />
              {showTan && <Readout label="tg" value={isFinite(tg) && Math.abs(tg) < 1e6 ? <Tex tex={Math.abs(Math.abs(tg) - 1) < 1e-6 || Math.abs(tg) < 1e-6 ? valTex(tg) : tg.toFixed(3).replace('.', ',')} /> : 'не определён'} />}
              <div className="col-span-2 rounded border border-line bg-panel-2 px-3 py-2 text-sm sm:col-span-4">
                <Tex tex={`\\sin^2 x + \\cos^2 x = (${s.toFixed(2)})^2 + (${c.toFixed(2)})^2 = 1`} />
                <div className="mt-1 text-muted">Синус — это высота точки, косинус — её «сдвиг» вправо. Волны справа — те же числа, развёрнутые во времени.</div>
              </div>
            </div>
          )}

          {mode === 'solve' && (
            <div className="grid gap-3 rounded-md border border-line bg-panel p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Segmented value={fn} onChange={(f) => { setFn(f); if (f !== 'tg' && Math.abs(a) > 1) setA(0.5) }} options={[{ value: 'sin', label: 'sin x = a' }, { value: 'cos', label: 'cos x = a' }, { value: 'tg', label: 'tg x = a' }]} />
                <div className="flex flex-wrap gap-1">
                  {(fn === 'tg' ? [-Math.sqrt(3), -1, 0, 1 / Math.sqrt(3), 1, Math.sqrt(3)] : [-1, -Math.sqrt(3) / 2, -0.5, 0, 0.5, Math.SQRT2 / 2, Math.sqrt(3) / 2, 1]).map((v) => (
                    <button key={v} className="btn btn-sm" onClick={() => setA(v)}><Tex tex={fn === 'tg' ? tgTex(v) : valTex(v)} /></button>
                  ))}
                </div>
              </div>
              <Slider label="a" value={a} min={fn === 'tg' ? -3 : -1.3} max={fn === 'tg' ? 3 : 1.3} step={0.01} onChange={setA} digits={2} />
              <div className="overflow-x-auto rounded border border-line bg-panel-2 px-3 py-2 text-[17px]"><Tex tex={general} block /></div>
              <div className="text-sm text-muted">
                {fn === 'sin' && 'Проведите горизонталь y = a: она пересекает окружность в двух точках, симметричных относительно оси Oy. Это углы arcsin a и π − arcsin a.'}
                {fn === 'cos' && 'Проведите вертикаль x = a: две точки пересечения симметричны относительно оси Ox — углы ±arccos a.'}
                {fn === 'tg' && 'Отметьте a на линии тангенсов (x = 1) и проведите прямую через центр: две диаметрально противоположные точки, поэтому период π.'}
              </div>
            </div>
          )}

          {mode === 'game' && (
            <div className={`grid gap-3 rounded-md border bg-panel p-4 ${result === true ? 'border-good' : result === false ? 'border-bad' : 'border-line'}`}>
              <div className="text-lg">Поставьте точку на угол α, для которого <Tex tex={task.tex} /></div>
              <div className="flex flex-wrap items-center gap-2">
                <button className="btn btn-sm btn-primary" onClick={check}>Проверить</button>
                <button className="btn btn-sm" onClick={() => { setTask(mkTask()); setResult(null) }}>Другое задание</button>
                <span className="chip">Серия: {streak}</span>
              </div>
              {result !== null && (
                <div className={`text-sm ${result ? 'text-good' : 'text-bad'}`}>
                  {result ? 'Верно! +5 XP' : <>Пока нет. Ответ: <Tex tex={task.answers.map(piTex).join('\\ \\text{или}\\ ')} /></>}
                </div>
              )}
              <div className="text-sm text-muted">Сейчас: <Tex tex={`\\alpha = ${piTex(snapVal(tn))},\\ \\cos\\alpha = ${valTex(c)},\\ \\sin\\alpha = ${valTex(s)}`} /></div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function snapVal(t: number) {
  for (const sp of SNAP.concat([TAU])) if (Math.abs(sp - t) < 1e-6) return sp % TAU
  return t
}
function tgTex(v: number) {
  if (Math.abs(v) < 1e-9) return '0'
  const sg = v < 0 ? '-' : ''
  const av = Math.abs(v)
  if (Math.abs(av - 1) < 1e-9) return sg + '1'
  if (Math.abs(av - Math.sqrt(3)) < 1e-9) return sg + '\\sqrt3'
  return sg + '\\tfrac{\\sqrt3}{3}'
}
function piLabel(x: number) {
  const r = x / Math.PI
  for (const d of [1, 2, 3, 4, 6]) {
    const n = Math.round(r * d)
    if (Math.abs(r * d - n) < 1e-6) {
      if (n === 0) return '0'
      const an = Math.abs(n)
      const sg = n < 0 ? '−' : ''
      return d === 1 ? `${sg}${an === 1 ? '' : an}π` : `${sg}${an === 1 ? '' : an}π/${d}`
    }
  }
  return x.toFixed(2).replace('.', ',')
}
function arc(cx: number, cy: number, r: number, a0: number, a1: number) {
  const x0 = cx + r * Math.cos(a0), y0 = cy - r * Math.sin(a0)
  const x1 = cx + r * Math.cos(a1), y1 = cy - r * Math.sin(a1)
  const large = a1 - a0 > Math.PI ? 1 : 0
  return `M${x0},${y0} A${r},${r} 0 ${large} 0 ${x1},${y1}`
}

function mkTask() {
  const pool: { tex: string; answers: number[] }[] = []
  const angs = SNAP
  const fnPick = Math.random()
  const ang = angs[Math.floor(Math.random() * angs.length)]
  if (fnPick < 0.4) {
    const v = Math.cos(ang)
    const inHalf = ang <= Math.PI + 1e-9
    pool.push({ tex: `\\cos\\alpha = ${valTex(v)},\\ \\alpha\\in[0;\\pi]`, answers: [inHalf ? ang : TAU - ang] })
  } else if (fnPick < 0.8) {
    const v = Math.sin(ang)
    const inHalf = ang <= Math.PI / 2 + 1e-9 || ang >= (3 * Math.PI) / 2 - 1e-9
    const a2 = inHalf ? ang : Math.PI - ang
    pool.push({ tex: `\\sin\\alpha = ${valTex(v)},\\ \\alpha\\in\\left[-\\frac{\\pi}{2};\\frac{\\pi}{2}\\right]`, answers: [a2] })
  } else {
    pool.push({ tex: `\\cos\\alpha = ${valTex(Math.cos(ang))},\\ \\sin\\alpha = ${valTex(Math.sin(ang))}`, answers: [ang] })
  }
  return pool[0]
}
