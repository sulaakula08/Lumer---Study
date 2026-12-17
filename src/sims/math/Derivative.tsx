import { useEffect, useRef, useState } from 'react'
import { Plot, Handle, samplePath } from '../../components/Plot'
import { Readout, Segmented, Slider, Toggle } from '../../components/Controls'
import { Tex } from '../../components/Tex'

const FUNCS = {
  cubic: { tex: 'f(x) = x^3 - 3x', dtex: "f'(x) = 3x^2 - 3", f: (x: number) => x ** 3 - 3 * x, df: (x: number) => 3 * x * x - 3, yd: [-4, 4] as [number, number], dyd: [-4, 10] as [number, number] },
  quad: { tex: 'f(x) = x^2', dtex: "f'(x) = 2x", f: (x: number) => x * x, df: (x: number) => 2 * x, yd: [-1, 9] as [number, number], dyd: [-6, 6] as [number, number] },
  sin: { tex: 'f(x) = \\sin x', dtex: "f'(x) = \\cos x", f: Math.sin, df: Math.cos, yd: [-1.8, 1.8] as [number, number], dyd: [-1.8, 1.8] as [number, number] },
  exp: { tex: 'f(x) = e^{x}', dtex: "f'(x) = e^{x}", f: Math.exp, df: Math.exp, yd: [-0.5, 8] as [number, number], dyd: [-0.5, 8] as [number, number] },
  inv: { tex: 'f(x) = \\dfrac{4}{x^2+1}', dtex: "f'(x) = -\\dfrac{8x}{(x^2+1)^2}", f: (x: number) => 4 / (x * x + 1), df: (x: number) => (-8 * x) / (x * x + 1) ** 2, yd: [-0.5, 4.5] as [number, number], dyd: [-2.2, 2.2] as [number, number] },
}
type FK = keyof typeof FUNCS

export default function Derivative() {
  const [fk, setFk] = useState<FK>('cubic')
  const [x0, setX0] = useState(-1.6)
  const [h, setH] = useState(1.5)
  const [secant, setSecant] = useState(true)
  const [trace, setTrace] = useState(true)
  const [anim, setAnim] = useState(false)
  const dragging = useRef(false)
  const F = FUNCS[fk]
  const xd: [number, number] = [-3.2, 3.2]

  useEffect(() => {
    if (!anim) return
    let raf = 0
    const tick = () => {
      setH((v) => {
        const n = v * 0.97
        if (Math.abs(n) < 0.01) { setAnim(false); return 0.01 }
        return n
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [anim])

  const y0 = F.f(x0)
  const m = F.df(x0)
  const ms = (F.f(x0 + h) - y0) / h
  const tangent = (x: number) => y0 + m * (x - x0)
  const sec = (x: number) => y0 + ms * (x - x0)

  const onPointer = (x: number, _y: number, kind: 'down' | 'move' | 'up') => {
    if (kind === 'down') dragging.current = true
    if (kind === 'up') { dragging.current = false; return }
    if (dragging.current) setX0(Math.max(xd[0] + 0.1, Math.min(xd[1] - 0.1, x)))
  }

  const kind = Math.abs(m) < 0.05 ? 'касательная горизонтальна — возможен экстремум' : m > 0 ? 'функция возрастает' : 'функция убывает'

  return (
    <div className="grid gap-3" style={{ ['--accent' as string]: 'var(--ink-math)' }}>
      <Segmented value={fk} onChange={(v) => { setFk(v); setX0(-1.2) }} options={[
        { value: 'cubic', label: 'x³ − 3x' }, { value: 'quad', label: 'x²' }, { value: 'sin', label: 'sin x' }, { value: 'exp', label: 'eˣ' }, { value: 'inv', label: '4/(x²+1)' },
      ]} />
      <div className="overflow-hidden rounded-md border border-line bg-panel">
        <div className="ui flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2 text-sm">
          <Tex tex={F.tex} />
          <span className="text-muted">Тяните по графику — точка поедет</span>
        </div>
        <Plot xd={xd} yd={F.yd} height={300} onPointer={onPointer}>
          {(s) => (
            <>
              <path d={samplePath(F.f, s)} fill="none" stroke="var(--c-fg)" strokeWidth="2.25" />
              {secant && Math.abs(h) > 0.011 && (
                <>
                  <path d={samplePath(sec, s, 2)} fill="none" stroke="var(--s2)" strokeWidth="1.75" strokeDasharray="6 4" />
                  <circle cx={s.X(x0 + h)} cy={s.Y(F.f(x0 + h))} r="5" fill="var(--s2)" stroke="var(--c-panel)" strokeWidth="2" />
                  <line x1={s.X(x0)} x2={s.X(x0 + h)} y1={s.Y(y0)} y2={s.Y(y0)} stroke="var(--c-muted)" strokeWidth="1" />
                  <line x1={s.X(x0 + h)} x2={s.X(x0 + h)} y1={s.Y(y0)} y2={s.Y(F.f(x0 + h))} stroke="var(--c-muted)" strokeWidth="1" />
                  <text x={(s.X(x0) + s.X(x0 + h)) / 2} y={s.Y(y0) + 14} fontSize="11" textAnchor="middle" fill="var(--c-muted)" fontFamily="IBM Plex Sans">h</text>
                  <text x={s.X(x0 + h) + 6} y={(s.Y(y0) + s.Y(F.f(x0 + h))) / 2} fontSize="11" fill="var(--c-muted)" fontFamily="IBM Plex Sans">Δy</text>
                </>
              )}
              <path d={samplePath(tangent, s, 2)} fill="none" stroke="var(--accent)" strokeWidth="2.25" />
              <Handle x={s.X(x0)} y={s.Y(y0)} />
            </>
          )}
        </Plot>
        <div className="ui flex flex-wrap items-center justify-between gap-2 border-y border-line px-3 py-2 text-sm">
          <Tex tex={F.dtex} />
          <span className="text-muted">График производной: значение = наклон касательной</span>
        </div>
        <Plot xd={xd} yd={F.dyd} height={220} onPointer={onPointer}>
          {(s) => (
            <>
              <path d={samplePath(F.df, s)} fill="none" stroke="var(--c-muted)" strokeWidth="1.25" strokeDasharray="3 4" opacity={trace ? 0.5 : 1} />
              {trace && <path d={samplePath(F.df, s, 300, xd[0], x0)} fill="none" stroke="var(--accent)" strokeWidth="2.5" />}
              <line x1={s.X(x0)} x2={s.X(x0)} y1={0} y2={s.H} stroke="var(--accent)" strokeOpacity=".3" />
              <Handle x={s.X(x0)} y={s.Y(m)} r={5} />
            </>
          )}
        </Plot>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="grid gap-3 rounded-md border border-line bg-panel p-4">
          <Slider label="Точка x₀" value={x0} min={-3} max={3} step={0.01} onChange={setX0} />
          <Slider label="Шаг секущей h" value={h} min={-2} max={2} step={0.01} onChange={(v) => setH(Math.abs(v) < 0.01 ? 0.01 : v)} />
          <div className="flex flex-wrap items-center gap-3">
            <button className="btn btn-primary btn-sm" onClick={() => { if (Math.abs(h) < 0.05) setH(1.5); setSecant(true); setAnim(true) }}>Устремить h → 0</button>
            <Toggle checked={secant} onChange={setSecant} label="Секущая" />
            <Toggle checked={trace} onChange={setTrace} label="Рисовать f′ по следу" />
          </div>
        </div>
        <div className="grid content-start gap-2 rounded-md border border-line bg-panel p-4">
          <div className="grid grid-cols-3 gap-2">
            <Readout label="f(x₀)" value={y0.toFixed(3)} />
            <Readout label="Наклон секущей Δy/h" value={ms.toFixed(3)} />
            <Readout label="f′(x₀)" value={m.toFixed(3)} />
          </div>
          <div className="text-sm text-muted">В точке x₀ = {x0.toFixed(2)} {kind}. Разница между секущей и касательной: {Math.abs(ms - m).toFixed(4)} — она исчезает при h → 0.</div>
          <Tex block tex={"f'(x_0)=\\lim_{h\\to 0}\\frac{f(x_0+h)-f(x_0)}{h}"} />
        </div>
      </div>
    </div>
  )
}
