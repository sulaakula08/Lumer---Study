import { useEffect, useRef, useState } from 'react'
import { Segmented, Slider, Toggle } from '../../components/Controls'
import { LineChart } from '../../components/LineChart'
import { Tex } from '../../components/Tex'
import { ru } from './chem'

/* Reaction rate and equilibrium as a particle simulation.
   A + B ⇌ C: a collision makes C only if its energy exceeds Eₐ; C can fall
   apart again (reverse reaction, its own barrier). Temperature sets speeds,
   a catalyst lowers both barriers. The concentration plot settles into
   equilibrium; Le Chatelier buttons disturb it. */

const W = 560, H = 360

interface P { x: number; y: number; vx: number; vy: number; t: 'A' | 'B' | 'C'; r: number; cool: number }
const COLOR = { A: '#3b82f6', B: '#e8723c', C: '#22a884' }

export default function Kinetics() {
  const [T, setT] = useState(320)
  const [Ea, setEa] = useState(60)
  const [cat, setCat] = useState(false)
  const [exo, setExo] = useState(true)
  const [view, setView] = useState<'box' | 'energy'>('box')
  const ref = useRef<HTMLCanvasElement>(null)
  const sim = useRef<{ ps: P[]; t: number; hist: { t: number; A: number; B: number; C: number }[]; fwd: number; rev: number }>({ ps: [], t: 0, hist: [], fwd: 0, rev: 0 })
  const [hist, setHist] = useState<{ t: number; A: number; B: number; C: number }[]>([])
  const [rates, setRates] = useState({ fwd: 0, rev: 0 })
  const params = useRef({ T, Ea, cat, exo })
  params.current = { T, Ea, cat, exo }

  const reset = (nA = 40, nB = 40, nC = 0) => {
    const ps: P[] = []
    const add = (t: P['t'], n: number) => { for (let i = 0; i < n; i++) ps.push(mk(t)) }
    add('A', nA); add('B', nB); add('C', nC)
    sim.current = { ps, t: 0, hist: [], fwd: 0, rev: 0 }
    setHist([])
  }
  const mk = (t: P['t'], x?: number, y?: number): P => {
    const v = speed(params.current.T)
    const a = Math.random() * Math.PI * 2
    return { x: x ?? 10 + Math.random() * (W - 20), y: y ?? 10 + Math.random() * (H - 20), vx: Math.cos(a) * v, vy: Math.sin(a) * v, t, r: t === 'C' ? 7 : 5, cool: 0 }
  }
  useEffect(() => { reset() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let raf = 0, last = performance.now(), acc = 0
    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000); last = now
      stepSim(dt)
      acc += dt
      if (acc > 0.25) {
        acc = 0
        const s = sim.current
        const c = { t: +s.t.toFixed(2), A: s.ps.filter((p) => p.t === 'A').length, B: s.ps.filter((p) => p.t === 'B').length, C: s.ps.filter((p) => p.t === 'C').length }
        s.hist.push(c)
        if (s.hist.length > 160) s.hist.shift()
        setHist([...s.hist])
        setRates({ fwd: s.fwd * 4, rev: s.rev * 4 })
        s.fwd = 0; s.rev = 0
      }
      draw()
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // thermostat: rescale speeds smoothly toward the set temperature
  const stepSim = (dt: number) => {
    const s = sim.current
    const { T, Ea, cat, exo } = params.current
    s.t += dt
    const target = speed(T)
    const eaF = (cat ? Ea * 0.55 : Ea)
    const eaR = eaF + (exo ? 30 : -20) // reverse barrier: higher for an exothermic forward reaction
    for (const p of s.ps) {
      const v = Math.hypot(p.vx, p.vy) || 1
      const k = 1 + (target / v - 1) * Math.min(1, dt * 1.5)
      p.vx *= k; p.vy *= k
      p.x += p.vx * dt; p.y += p.vy * dt
      if (p.x < p.r) { p.x = p.r; p.vx = Math.abs(p.vx) } else if (p.x > W - p.r) { p.x = W - p.r; p.vx = -Math.abs(p.vx) }
      if (p.y < p.r) { p.y = p.r; p.vy = Math.abs(p.vy) } else if (p.y > H - p.r) { p.y = H - p.r; p.vy = -Math.abs(p.vy) }
      if (p.cool > 0) p.cool -= dt
    }
    // collisions A + B → C
    const As = s.ps.filter((p) => p.t === 'A' && p.cool <= 0)
    const Bs = s.ps.filter((p) => p.t === 'B' && p.cool <= 0)
    const dead = new Set<P>()
    const born: P[] = []
    for (const a of As) {
      for (const b of Bs) {
        if (dead.has(b)) continue
        const dx = a.x - b.x, dy = a.y - b.y
        if (dx * dx + dy * dy > 100) continue
        const rel = Math.hypot(a.vx - b.vx, a.vy - b.vy)
        const E = rel * rel * 0.0012 // collision energy, arbitrary units
        if (E > eaF) {
          dead.add(a); dead.add(b)
          const c = mk('C', (a.x + b.x) / 2, (a.y + b.y) / 2)
          c.vx = (a.vx + b.vx) / 2; c.vy = (a.vy + b.vy) / 2; c.cool = 0.4
          born.push(c)
          s.fwd++
        } else {
          // elastic bounce
          const tvx = a.vx; a.vx = b.vx; b.vx = tvx
          const tvy = a.vy; a.vy = b.vy; b.vy = tvy
          a.cool = b.cool = 0.05
        }
        break
      }
    }
    // reverse: C → A + B, chance from the share of molecules hotter than the barrier
    const pRev = Math.exp(-eaR / (T * 0.17)) * 9 * dt
    for (const c of s.ps) {
      if (c.t !== 'C' || c.cool > 0 || dead.has(c)) continue
      if (Math.random() < pRev) {
        dead.add(c)
        const a = mk('A', c.x - 4, c.y), b = mk('B', c.x + 4, c.y)
        a.cool = b.cool = 0.4
        born.push(a, b)
        s.rev++
      }
    }
    if (dead.size) s.ps = s.ps.filter((p) => !dead.has(p)).concat(born)
    else if (born.length) s.ps = s.ps.concat(born)
  }

  const draw = () => {
    const c = ref.current
    if (!c) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    if (c.width !== W * dpr) { c.width = W * dpr; c.height = H * dpr }
    const g = c.getContext('2d')!
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, W, H)
    for (const p of sim.current.ps) {
      g.beginPath()
      if (p.t === 'C') {
        g.fillStyle = COLOR.A; g.arc(p.x - 3.5, p.y, 5, 0, Math.PI * 2); g.fill()
        g.beginPath(); g.fillStyle = COLOR.B; g.arc(p.x + 3.5, p.y, 5, 0, Math.PI * 2); g.fill()
        g.beginPath(); g.strokeStyle = COLOR.C; g.lineWidth = 2; g.arc(p.x, p.y, 9, 0, Math.PI * 2); g.stroke()
      } else {
        g.fillStyle = COLOR[p.t]; g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill()
      }
    }
  }

  const add = (t: P['t'], n: number) => { for (let i = 0; i < n; i++) sim.current.ps.push(mk(t)) }
  const remove = (t: P['t'], n: number) => {
    let k = n
    sim.current.ps = sim.current.ps.filter((p) => !(p.t === t && k-- > 0))
  }

  const last = hist[hist.length - 1]
  const Kc = last && last.A && last.B ? last.C / (last.A * last.B) : null

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]" style={{ ['--accent' as string]: 'var(--ink-chem)' }}>
      <div className="grid content-start gap-3">
        <Segmented size="md" value={view} onChange={setView} options={[{ value: 'box', label: 'Частицы' }, { value: 'energy', label: 'Энергетическая диаграмма' }]} />
        <div className="relative rounded-md border border-line bg-panel p-2">
          <canvas ref={ref} className={`block w-full ${view === 'box' ? '' : 'hidden'}`} style={{ aspectRatio: `${W}/${H}` }} aria-label="Частицы A, B и продукт C в сосуде" />
          {view === 'energy' && <EnergyDiagram Ea={Ea} cat={cat} exo={exo} T={T} />}
          <div className="ui pointer-events-none absolute left-4 top-3 flex gap-3 text-xs">
            <span className="flex items-center gap-1"><i className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: COLOR.A }} />A</span>
            <span className="flex items-center gap-1"><i className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: COLOR.B }} />B</span>
            <span className="flex items-center gap-1"><i className="inline-block h-2.5 w-2.5 rounded-full border-2" style={{ borderColor: COLOR.C }} />C = AB</span>
          </div>
        </div>
        <LineChart
          title="Число частиц во времени"
          height={190}
          xLabel="время, с"
          yLabel="частиц"
          series={[
            { name: 'A', color: 'var(--s1)', points: hist.map((h) => [h.t, h.A] as [number, number]) },
            { name: 'B', color: 'var(--s2)', points: hist.map((h) => [h.t, h.B] as [number, number]), dashed: true },
            { name: 'C', color: 'var(--s3)', points: hist.map((h) => [h.t, h.C] as [number, number]) },
          ]}
        />
      </div>
      <div className="grid content-start gap-3">
        <div className="rounded-md border border-line bg-panel px-4 py-3 text-center text-[19px]"><Tex tex={String.raw`\mathrm{A + B \rightleftarrows C}${exo ? '\\quad +Q' : '\\quad -Q'}`} /></div>
        <Slider label="Температура" value={T} min={200} max={600} step={5} unit=" K" onChange={setT} />
        <Slider label="Энергия активации Eₐ" value={Ea} min={20} max={120} step={1} unit=" у.е." onChange={setEa} />
        <Toggle checked={cat} onChange={setCat} label="Катализатор (снижает Eₐ)" />
        <Toggle checked={exo} onChange={setExo} label="Прямая реакция экзотермическая" />
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="ui rounded border border-line bg-panel-2 px-3 py-2"><div className="text-xs text-muted">Прямая реакция</div><b className="font-mono">{ru(rates.fwd, 0)}</b> <span className="text-xs text-muted">актов/с</span></div>
          <div className="ui rounded border border-line bg-panel-2 px-3 py-2"><div className="text-xs text-muted">Обратная реакция</div><b className="font-mono">{ru(rates.rev, 0)}</b> <span className="text-xs text-muted">актов/с</span></div>
        </div>
        <p className="ui text-sm text-muted">
          {Math.abs(rates.fwd - rates.rev) <= Math.max(2, rates.fwd * 0.25) && hist.length > 20
            ? 'Скорости прямой и обратной реакции почти равны — это химическое равновесие. Реакции не остановились, просто идут с одинаковой скоростью.'
            : rates.fwd === 0 && rates.rev === 0 ? 'Столкновений с достаточной энергией пока мало — подождите или нагрейте смесь.' : rates.fwd > rates.rev ? 'Прямая реакция идёт быстрее — продукта C становится больше.' : 'Обратная реакция идёт быстрее — C распадается.'}
          {Kc !== null && <> Отношение [C]/([A]·[B]) ≈ <b className="font-mono text-fg">{ru(Kc, 3)}</b>.</>}
        </p>
        <div className="ui rounded-md border border-line bg-panel p-3 text-sm">
          <div className="mb-2 font-semibold">Сместите равновесие (принцип Ле Шателье)</div>
          <div className="flex flex-wrap gap-1.5">
            <button className="btn btn-sm" onClick={() => add('A', 20)}>+20 A</button>
            <button className="btn btn-sm" onClick={() => remove('C', 15)}>Вывести 15 C</button>
            <button className="btn btn-sm" onClick={() => add('C', 20)}>+20 C</button>
            <button className="btn btn-sm" onClick={() => setT(Math.min(600, T + 80))}>Нагреть</button>
            <button className="btn btn-sm" onClick={() => setT(Math.max(200, T - 80))}>Охладить</button>
            <button className="btn btn-sm ml-auto" onClick={() => reset()}>Сначала</button>
          </div>
          <p className="mt-2 text-muted">Система противодействует изменению: добавили A — расходует A; нагрели — смещается в сторону эндотермической реакции.</p>
        </div>
      </div>
    </div>
  )
}

const speed = (T: number) => Math.sqrt(T) * 13

/** Energy profile: reactants, transition state, products; the shaded tail of the
    Maxwell–Boltzmann distribution is the share of collisions above Eₐ. */
function EnergyDiagram({ Ea, cat, exo, T }: { Ea: number; cat: boolean; exo: boolean; T: number }) {
  const Ew = 340, Eh = 230
  const base = 170, dH = exo ? 40 : -35
  const y = (e: number) => base - e * 1.1
  const ea = cat ? Ea * 0.55 : Ea
  const prof = (peak: number) => {
    const pts: string[] = []
    for (let i = 0; i <= 60; i++) {
      const s = i / 60
      const P = -dH
      const e = s * P + (peak - P / 2) * Math.sin(Math.PI * s) ** 2
      pts.push(`${30 + s * 280},${y(e)}`)
    }
    return 'M' + pts.join(' L')
  }
  // Maxwell–Boltzmann on the right
  const kT = T * 0.17
  const mb = (e: number) => Math.sqrt(e) * Math.exp(-e / kT)
  const mbMax = mb(kT / 2)
  const share = (() => { let tot = 0, hot = 0; for (let e = 0; e < 400; e += 1) { const v = mb(e); tot += v; if (e > ea) hot += v } return hot / tot })()
  return (
    <div className="grid gap-2">
      <svg viewBox={`0 0 ${Ew} ${Eh}`} className="w-full" aria-label="Энергетическая диаграмма реакции">
        <line x1="24" x2="24" y1="10" y2="210" stroke="var(--c-muted)" />
        <text x="18" y="16" fontSize="10" textAnchor="end" fill="var(--c-muted)" fontFamily="IBM Plex Sans" transform="rotate(-90 18 16)">энергия</text>
        <path d={prof(Ea)} fill="none" stroke="var(--c-fg)" strokeWidth="2" opacity={cat ? 0.3 : 1} strokeDasharray={cat ? '5 4' : undefined} />
        {cat && <path d={prof(ea)} fill="none" stroke="var(--ink-chem)" strokeWidth="2.5" />}
        <line x1="30" x2="170" y1={y(0)} y2={y(0)} stroke="var(--c-muted)" strokeDasharray="3 3" />
        <line x1="100" x2="100" y1={y(0)} y2={y(ea)} stroke="var(--ink-math)" strokeWidth="1.5" markerEnd="url(#ar)" />
        <text x="106" y={(y(0) + y(ea)) / 2} fontSize="12" fill="var(--c-fg)" fontFamily="IBM Plex Sans">Eₐ</text>
        <line x1="250" x2="250" y1={y(0)} y2={y(-dH)} stroke="var(--ink-phys)" strokeWidth="1.5" />
        <text x="256" y={(y(0) + y(-dH)) / 2 + 4} fontSize="12" fill="var(--c-fg)" fontFamily="IBM Plex Sans">{exo ? 'Q > 0' : 'Q < 0'}</text>
        <text x="40" y={y(0) + 16} fontSize="12" fill="var(--c-muted)" fontFamily="IBM Plex Sans">A + B</text>
        <text x="280" y={y(-dH) + 16} fontSize="12" fill="var(--c-muted)" fontFamily="IBM Plex Sans">C</text>
        <defs><marker id="ar" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10z" fill="var(--ink-math)" /></marker></defs>
      </svg>
      <div className="ui px-2 text-sm text-muted">
        Доля столкновений с энергией выше Eₐ при {T} K: <b className="font-mono text-fg">{ru(share * 100, 1)}%</b>. Нагрев на 10° обычно ускоряет реакцию в 2–4 раза (правило Вант-Гоффа).
      </div>
    </div>
  )
}
