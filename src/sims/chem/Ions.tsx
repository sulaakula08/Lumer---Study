import { useEffect, useMemo, useRef, useState } from 'react'
import { Segmented, Toggle } from '../../components/Controls'
import { Tex } from '../../components/Tex'
import { actions } from '../../lib/progress'
import { ftex, ru } from './chem'

/* Ions in solution.
   Dissociation: strong, weak and non-electrolytes in a beaker with a conductivity lamp.
   Mixing: pour one solution into another; ions that form a precipitate, a gas or water
   find each other, everything else stays as spectators. The full and short ionic
   equations are built from the same rules. */

type Cat = 'Ag' | 'Na' | 'Ba' | 'H' | 'Cu' | 'Fe' | 'K' | 'Ca' | 'Mg' | 'NH4'
type An = 'NO3' | 'Cl' | 'SO4' | 'CO3' | 'OH' | 'PO4'

export const CAT: Record<Cat, { q: number; color: string }> = {
  Ag: { q: 1, color: '#c7ccd6' }, Na: { q: 1, color: '#9b7be0' }, K: { q: 1, color: '#c08ae8' }, H: { q: 1, color: '#ffffff' },
  Ba: { q: 2, color: '#3fb7a5' }, Cu: { q: 2, color: '#3b82f6' }, Fe: { q: 3, color: '#e08a3c' }, Ca: { q: 2, color: '#7cbf6a' },
  Mg: { q: 2, color: '#5fae8a' }, NH4: { q: 1, color: '#e6b3d0' },
}
export const AN: Record<An, { q: number; color: string; poly: boolean }> = {
  NO3: { q: 1, color: '#7cc4e8', poly: true }, Cl: { q: 1, color: '#4cc35a', poly: false }, SO4: { q: 2, color: '#e8c53a', poly: true },
  CO3: { q: 2, color: '#8d95a8', poly: true }, OH: { q: 1, color: '#e0463a', poly: true }, PO4: { q: 3, color: '#f08a24', poly: true },
}

/** Solubility in water: R soluble, M slightly, N insoluble, '-' decomposes / does not exist. */
export const SOLUB: Record<Cat, Record<An, 'Р' | 'М' | 'Н' | '—'>> = {
  H: { NO3: 'Р', Cl: 'Р', SO4: 'Р', CO3: '—', OH: 'Р', PO4: 'Р' },
  NH4: { NO3: 'Р', Cl: 'Р', SO4: 'Р', CO3: 'Р', OH: 'Р', PO4: 'Р' },
  Na: { NO3: 'Р', Cl: 'Р', SO4: 'Р', CO3: 'Р', OH: 'Р', PO4: 'Р' },
  K: { NO3: 'Р', Cl: 'Р', SO4: 'Р', CO3: 'Р', OH: 'Р', PO4: 'Р' },
  Ag: { NO3: 'Р', Cl: 'Н', SO4: 'М', CO3: 'Н', OH: '—', PO4: 'Н' },
  Ba: { NO3: 'Р', Cl: 'Р', SO4: 'Н', CO3: 'Н', OH: 'Р', PO4: 'Н' },
  Ca: { NO3: 'Р', Cl: 'Р', SO4: 'М', CO3: 'Н', OH: 'М', PO4: 'Н' },
  Mg: { NO3: 'Р', Cl: 'Р', SO4: 'Р', CO3: 'М', OH: 'Н', PO4: 'Н' },
  Cu: { NO3: 'Р', Cl: 'Р', SO4: 'Р', CO3: '—', OH: 'Н', PO4: 'Н' },
  Fe: { NO3: 'Р', Cl: 'Р', SO4: 'Р', CO3: '—', OH: 'Н', PO4: 'Н' },
}
const PPT_COLOR: Record<string, string> = { 'Ag-Cl': '#f4f4f4', 'Ag-PO4': '#f2d65a', 'Ag-CO3': '#efe7c4', 'Ba-SO4': '#ffffff', 'Ba-CO3': '#f3f3f3', 'Ba-PO4': '#f3f3f3', 'Cu-OH': '#3f8fe8', 'Fe-OH': '#a0522d', 'Ca-CO3': '#f5f5f5', 'Mg-OH': '#f0f0f0', 'Ca-PO4': '#f5f5f5', 'Cu-PO4': '#6fb0e0', 'Fe-PO4': '#e8d9a0', 'Mg-PO4': '#f0f0f0' }

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
export function comp(c: Cat, a: An) {
  const g = gcd(CAT[c].q, AN[a].q)
  return { nc: AN[a].q / g, na: CAT[c].q / g }
}
export function salt(c: Cat, a: An) {
  if (c === 'H' && a === 'OH') return 'H2O'
  const { nc, na } = comp(c, a)
  const cs = c === 'NH4' && nc > 1 ? `(NH4)${nc}` : c + (nc > 1 ? nc : '')
  const as = na > 1 ? (AN[a].poly ? `(${a})${na}` : a + na) : a
  return cs + as
}
const ionTex = (s: Cat | An, q: number, sign: '+' | '-') => `\\mathrm{${s.replace(/(\d)/g, '_$1')}^{${q > 1 ? q : ''}${sign}}}`
const catTex = (c: Cat) => ionTex(c, CAT[c].q, '+')
const anTex = (a: An) => ionTex(a, AN[a].q, '-')

export const MIX: { c: Cat; a: An }[] = [
  { c: 'Ag', a: 'NO3' }, { c: 'Na', a: 'Cl' }, { c: 'Ba', a: 'Cl' }, { c: 'Na', a: 'SO4' }, { c: 'Na', a: 'CO3' }, { c: 'H', a: 'Cl' },
  { c: 'H', a: 'SO4' }, { c: 'Na', a: 'OH' }, { c: 'Cu', a: 'SO4' }, { c: 'Fe', a: 'Cl' }, { c: 'K', a: 'NO3' }, { c: 'Ca', a: 'Cl' }, { c: 'Na', a: 'PO4' },
]

type Outcome = { kind: 'ppt' | 'gas' | 'water' | 'none' | 'decomp'; c?: Cat; a?: An; product?: string; shortTex?: string; collector?: 'c' | 'a'; need?: number; color?: string }

/** What happens when cation c meets anion a in solution. */
export function outcome(c: Cat, a: An): Outcome {
  if (c === 'H' && a === 'OH') return { kind: 'water', c, a, product: 'H2O', shortTex: `\\mathrm{H^+ + OH^- \\rightarrow H_2O}`, collector: 'a', need: 1 }
  if (c === 'H' && a === 'CO3') return { kind: 'gas', c, a, product: 'CO2', shortTex: `\\mathrm{2H^+ + CO_3^{2-} \\rightarrow CO_2\\uparrow + H_2O}`, collector: 'a', need: 2 }
  const s = SOLUB[c][a]
  if (s === '—') return { kind: 'decomp', c, a }
  if (s === 'Н') {
    const { nc, na } = comp(c, a)
    const tex = `${nc > 1 ? nc : ''}${catTex(c)} + ${na > 1 ? na : ''}${anTex(a)} \\rightarrow ${ftex(salt(c, a))}\\downarrow`
    return { kind: 'ppt', c, a, product: salt(c, a), shortTex: tex, collector: nc <= na ? 'c' : 'a', need: nc <= na ? na : nc, color: PPT_COLOR[`${c}-${a}`] ?? '#eee' }
  }
  return { kind: 'none', c, a }
}

/** The molecular equation for mixing two salts, balanced by small integer search. */
function molecular(A: { c: Cat; a: An }, B: { c: Cat; a: An }) {
  const p1 = { c: A.c, a: B.a }, p2 = { c: B.c, a: A.a }
  const name = (x: { c: Cat; a: An }) => (x.c === 'H' && x.a === 'CO3' ? 'CO2+H2O' : salt(x.c, x.a))
  const count = (x: { c: Cat; a: An }, k: number, into: Record<string, number>) => {
    const { nc, na } = comp(x.c, x.a)
    into[x.c] = (into[x.c] ?? 0) + nc * k
    into[x.a] = (into[x.a] ?? 0) + na * k
  }
  for (let s = 4; s <= 24; s++)
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = 1; c <= 6; c++) for (let d = 1; d <= 6; d++) {
      if (a + b + c + d !== s) continue
      const L: Record<string, number> = {}, R: Record<string, number> = {}
      count(A, a, L); count(B, b, L); count(p1, c, R); count(p2, d, R)
      if (Object.keys({ ...L, ...R }).every((k) => L[k] === R[k])) return { k: [a, b, c, d], p1, p2, name }
    }
  return null
}

export default function Ions() {
  const [mode, setMode] = useState<'dissoc' | 'mix' | 'table'>('mix')
  return (
    <div className="grid gap-4" style={{ ['--accent' as string]: 'var(--ink-chem)' }}>
      <Segmented size="md" value={mode} onChange={setMode} options={[
        { value: 'dissoc', label: 'Диссоциация' }, { value: 'mix', label: 'Смешай растворы' }, { value: 'table', label: 'Таблица растворимости' },
      ]} />
      {mode === 'dissoc' && <Dissociation />}
      {mode === 'mix' && <Mixing />}
      {mode === 'table' && <SolubilityTable />}
    </div>
  )
}

/* ---------------- particle engine ---------------- */

interface P { x: number; y: number; vx: number; vy: number; r: number; color: string; label: string; kind: 'cat' | 'an' | 'mol' | 'ppt' | 'gas' | 'water'; id: Cat | An | string; q: number; got: number; partner?: number; life: number; dead?: boolean }

const W = 640, H = 380, TOP = 60, BOT = 350, LEFT = 120, RIGHT = 520

function useLoop(cb: (dt: number) => void, deps: unknown[]) {
  useEffect(() => {
    let raf = 0, last = performance.now()
    const tick = (t: number) => { cb(Math.min(0.05, (t - last) / 1000)); last = t; raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps
}

function spawn(kind: P['kind'], id: string, color: string, label: string, q = 0, y?: number): P {
  return { x: LEFT + 20 + Math.random() * (RIGHT - LEFT - 40), y: y ?? TOP + 30 + Math.random() * (BOT - TOP - 50), vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, r: kind === 'mol' ? 11 : 9, color, label, kind, id, q, got: 0, life: 0 }
}

function drawBeaker(ctx: CanvasRenderingContext2D, fg: string, liquid: string, level = TOP + 10) {
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = liquid
  ctx.fillRect(LEFT, level, RIGHT - LEFT, BOT - level)
  ctx.strokeStyle = fg
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(LEFT - 8, TOP - 30); ctx.lineTo(LEFT, TOP - 24); ctx.lineTo(LEFT, BOT); ctx.lineTo(RIGHT, BOT); ctx.lineTo(RIGHT, TOP - 24); ctx.lineTo(RIGHT + 8, TOP - 30)
  ctx.stroke()
  ctx.globalAlpha = 0.35
  for (let i = 1; i <= 4; i++) { const y = BOT - i * 60; ctx.beginPath(); ctx.moveTo(RIGHT - 18, y); ctx.lineTo(RIGHT, y); ctx.stroke() }
  ctx.globalAlpha = 1
}

function drawParticle(ctx: CanvasRenderingContext2D, p: P) {
  ctx.globalAlpha = p.kind === 'water' ? Math.max(0, 1 - p.life / 2) : p.kind === 'gas' ? 0.85 : 1
  ctx.beginPath()
  if (p.kind === 'gas') {
    ctx.strokeStyle = '#9fb7d6'; ctx.lineWidth = 1.5; ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke()
  } else {
    ctx.fillStyle = p.color
    if (p.kind === 'ppt') { ctx.rect(p.x - p.r, p.y - p.r * 0.7, p.r * 2, p.r * 1.4) } else ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1; ctx.stroke()
  }
  if (p.label) {
    ctx.fillStyle = p.kind === 'ppt' || ['#ffffff', '#f4f4f4', '#c7ccd6', '#e8c53a', '#e6b3d0', '#f3f3f3', '#f5f5f5', '#f0f0f0', '#efe7c4', '#f2d65a'].includes(p.color) ? '#222' : '#fff'
    ctx.font = '600 9px IBM Plex Sans, sans-serif'
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText(p.label, p.x, p.y + 0.5)
  }
  ctx.globalAlpha = 1
}

function move(p: P, dt: number, drift = 0) {
  p.vx += (Math.random() - 0.5) * 240 * dt + drift * dt
  p.vy += (Math.random() - 0.5) * 240 * dt
  p.vx *= 0.97; p.vy *= 0.97
  p.x += p.vx * dt; p.y += p.vy * dt
  if (p.x < LEFT + p.r) { p.x = LEFT + p.r; p.vx = Math.abs(p.vx) }
  if (p.x > RIGHT - p.r) { p.x = RIGHT - p.r; p.vx = -Math.abs(p.vx) }
  if (p.y < TOP + 10 + p.r) { p.y = TOP + 10 + p.r; p.vy = Math.abs(p.vy) }
  if (p.y > BOT - p.r) { p.y = BOT - p.r; p.vy = -Math.abs(p.vy) }
}

function useCanvas() {
  const ref = useRef<HTMLCanvasElement>(null)
  const ctx = () => {
    const c = ref.current
    if (!c) return null
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    if (c.width !== W * dpr) { c.width = W * dpr; c.height = H * dpr }
    const g = c.getContext('2d')!
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    return g
  }
  const css = () => {
    const s = getComputedStyle(document.documentElement)
    return { fg: s.getPropertyValue('--c-fg').trim() || '#111', muted: s.getPropertyValue('--c-muted').trim() || '#888' }
  }
  return { ref, ctx, css }
}

const sup = (q: number, s: '+' | '−') => (q > 1 ? q : '') + s
const lbl = (id: string) => id

/* ---------------- dissociation ---------------- */

const ELECTROLYTES = [
  { f: 'NaCl', kind: 'strong', ions: [['Na', 1, 1], ['Cl', -1, 1]], tex: String.raw`\mathrm{NaCl \rightarrow Na^+ + Cl^-}` },
  { f: 'HCl', kind: 'strong', ions: [['H', 1, 1], ['Cl', -1, 1]], tex: String.raw`\mathrm{HCl \rightarrow H^+ + Cl^-}` },
  { f: 'NaOH', kind: 'strong', ions: [['Na', 1, 1], ['OH', -1, 1]], tex: String.raw`\mathrm{NaOH \rightarrow Na^+ + OH^-}` },
  { f: 'CaCl2', kind: 'strong', ions: [['Ca', 2, 1], ['Cl', -1, 2]], tex: String.raw`\mathrm{CaCl_2 \rightarrow Ca^{2+} + 2Cl^-}` },
  { f: 'AlCl3', kind: 'strong', ions: [['Al', 3, 1], ['Cl', -1, 3]], tex: String.raw`\mathrm{AlCl_3 \rightarrow Al^{3+} + 3Cl^-}` },
  { f: 'H2SO4', kind: 'strong', ions: [['H', 1, 2], ['SO4', -2, 1]], tex: String.raw`\mathrm{H_2SO_4 \rightarrow 2H^+ + SO_4^{2-}}` },
  { f: 'CH3COOH', kind: 'weak', ions: [['H', 1, 1], ['Ac', -1, 1]], tex: String.raw`\mathrm{CH_3COOH \rightleftarrows H^+ + CH_3COO^-}` },
  { f: 'NH3·H2O', kind: 'weak', ions: [['NH4', 1, 1], ['OH', -1, 1]], tex: String.raw`\mathrm{NH_3\cdot H_2O \rightleftarrows NH_4^+ + OH^-}` },
  { f: 'C12H22O11', kind: 'non', ions: [], tex: String.raw`\text{сахароза в растворе остаётся молекулами}` },
] as const
const ION_COLOR: Record<string, string> = { Na: '#9b7be0', Cl: '#4cc35a', H: '#ffffff', OH: '#e0463a', Ca: '#7cbf6a', Al: '#b9a3a3', SO4: '#e8c53a', Ac: '#7cc4e8', NH4: '#e6b3d0' }

function Dissociation() {
  const [i, setI] = useState(0)
  const [current, setCurrent] = useState(false)
  const el = ELECTROLYTES[i]
  const { ref, ctx, css } = useCanvas()
  const parts = useRef<P[]>([])
  const [ions, setIons] = useState(0)

  useEffect(() => {
    const ps: P[] = []
    const units = 10
    for (let u = 0; u < units; u++) {
      const dissociated = el.kind === 'strong' || (el.kind === 'weak' && u < 1)
      if (!dissociated) { ps.push(spawn('mol', el.f, el.kind === 'non' ? '#d9c38a' : '#b9c7d8', el.kind === 'non' ? 'C₁₂' : el.f === 'CH3COOH' ? 'AcH' : 'NH₃')); continue }
      for (const [s, q, n] of el.ions) for (let k = 0; k < n; k++) ps.push(spawn(q > 0 ? 'cat' : 'an', s, ION_COLOR[s], lbl(s === 'Ac' ? 'Ac' : s) + (q > 0 ? sup(q, '+') : sup(-q, '−')), q))
    }
    parts.current = ps
  }, [i, el])

  useLoop((dt) => {
    const g = ctx()
    if (!g) return
    const { fg } = css()
    drawBeaker(g, fg, 'rgba(120,170,230,0.10)')
    // electrodes
    g.fillStyle = '#777'
    g.fillRect(LEFT + 24, TOP - 40, 8, 230); g.fillRect(RIGHT - 32, TOP - 40, 8, 230)
    g.fillStyle = fg; g.font = '600 13px IBM Plex Sans'; g.textAlign = 'center'
    g.fillText('−', LEFT + 28, TOP - 48); g.fillText('+', RIGHT - 28, TOP - 48)
    let n = 0
    // weak electrolytes: molecules dissociate and ions recombine dynamically
    if (el.kind === 'weak' && Math.random() < dt * 0.6) {
      const mols = parts.current.filter((p) => p.kind === 'mol')
      const cats = parts.current.filter((p) => p.kind === 'cat')
      if (cats.length > 1 && Math.random() < 0.5) {
        const c = cats[0]; const a = parts.current.find((p) => p.kind === 'an')
        if (a) { c.dead = true; a.dead = true; parts.current.push({ ...spawn('mol', el.f, '#b9c7d8', el.f === 'CH3COOH' ? 'AcH' : 'NH₃'), x: c.x, y: c.y }) }
      } else if (mols.length) {
        const m = mols[Math.floor(Math.random() * mols.length)]
        m.dead = true
        for (const [s, q] of el.ions) parts.current.push({ ...spawn(q > 0 ? 'cat' : 'an', s, ION_COLOR[s], (s === 'Ac' ? 'Ac' : s) + (q > 0 ? sup(q, '+') : sup(-q, '−')), q), x: m.x + (q > 0 ? -8 : 8), y: m.y })
      }
      parts.current = parts.current.filter((p) => !p.dead)
    }
    for (const p of parts.current) {
      move(p, dt, current ? -p.q * 90 : 0)
      if (p.kind === 'cat' || p.kind === 'an') n++
      drawParticle(g, p)
    }
    setIons((prev) => (prev === n ? prev : n))
    // lamp
    const glow = current ? Math.min(1, n / 20) : 0
    g.beginPath(); g.arc(W / 2, 26, 16, 0, Math.PI * 2)
    g.fillStyle = `rgba(255, 210, 80, ${0.08 + glow * 0.9})`; g.fill()
    g.strokeStyle = fg; g.lineWidth = 1.5; g.stroke()
    if (glow > 0.05) { g.beginPath(); g.arc(W / 2, 26, 16 + glow * 18, 0, Math.PI * 2); g.fillStyle = `rgba(255,210,80,${glow * 0.25})`; g.fill() }
    g.strokeStyle = fg; g.lineWidth = 1
    g.beginPath(); g.moveTo(LEFT + 28, TOP - 40); g.lineTo(LEFT + 28, 26); g.lineTo(W / 2 - 16, 26); g.moveTo(W / 2 + 16, 26); g.lineTo(RIGHT - 28, 26); g.lineTo(RIGHT - 28, TOP - 40); g.stroke()
  }, [el, current])

  const total = el.kind === 'non' ? 0 : 10
  const alpha = el.kind === 'strong' ? 1 : el.kind === 'weak' ? 0.013 : 0
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="rounded-md border border-line bg-panel p-3">
        <canvas ref={ref} className="block w-full" style={{ aspectRatio: `${W}/${H}` }} aria-label="Стакан с раствором и прибором для проверки проводимости" />
      </div>
      <div className="grid content-start gap-3">
        <div className="flex flex-wrap gap-1">
          {ELECTROLYTES.map((e, j) => <button key={e.f} className={`btn btn-sm ${i === j ? 'btn-on' : ''}`} onClick={() => setI(j)}><Tex tex={ftex(e.f)} /></button>)}
        </div>
        <Toggle checked={current} onChange={setCurrent} label="Замкнуть цепь (подать напряжение)" />
        <div className="rounded-md border border-line bg-panel px-4 py-3 text-center text-[18px]"><Tex tex={el.tex} /></div>
        <div className="ui grid grid-cols-3 gap-2 text-sm">
          <div className="rounded border border-line bg-panel-2 px-3 py-2"><div className="text-xs text-muted">Тип</div><b>{el.kind === 'strong' ? 'сильный' : el.kind === 'weak' ? 'слабый' : 'неэлектролит'}</b></div>
          <div className="rounded border border-line bg-panel-2 px-3 py-2"><div className="text-xs text-muted">Степень α</div><b className="font-mono">{el.kind === 'weak' ? '≈ 1–4%' : ru(alpha * 100, 0) + '%'}</b></div>
          <div className="rounded border border-line bg-panel-2 px-3 py-2"><div className="text-xs text-muted">Ионов в стакане</div><b className="font-mono">{ions}</b></div>
        </div>
        <p className="ui text-sm text-muted">
          {el.kind === 'strong' && 'Сильный электролит распадается на ионы полностью. Лампа горит ярко. Если замкнуть цепь, катионы идут к катоду (−), анионы — к аноду (+).'}
          {el.kind === 'weak' && `Слабый электролит: из ${total} молекул на ионы распадается лишь малая часть, и они снова соединяются — это равновесие. Лампа горит тускло.`}
          {el.kind === 'non' && 'Неэлектролит: молекулы не распадаются на ионы, переносить заряд нечему — лампа не горит.'}
        </p>
      </div>
    </div>
  )
}

/* ---------------- mixing ---------------- */

function Mixing() {
  const [A, setA] = useState(3) // Na2SO4
  const [B, setB] = useState(2) // BaCl2
  const [poured, setPoured] = useState(false)
  const [seen, setSeen] = useState<Set<string>>(new Set())
  const { ref, ctx, css } = useCanvas()
  const parts = useRef<P[]>([])
  const queue = useRef<P[]>([])
  const sa = MIX[A], sb = MIX[B]
  const outs = useMemo(() => [outcome(sa.c, sb.a), outcome(sb.c, sa.a)], [sa, sb])
  const active = outs.filter((o) => o.kind === 'ppt' || o.kind === 'gas' || o.kind === 'water')
  const decomp = outs.find((o) => o.kind === 'decomp')
  const mol = useMemo(() => molecular(sa, sb), [sa, sb])
  const same = sa.c === sb.c && sa.a === sb.a

  const ionsOf = (s: { c: Cat; a: An }, units: number, y?: number) => {
    const { nc, na } = comp(s.c, s.a)
    const out: P[] = []
    for (let u = 0; u < units; u++) {
      for (let k = 0; k < nc; k++) out.push(spawn('cat', s.c, CAT[s.c].color, s.c + sup(CAT[s.c].q, '+'), CAT[s.c].q, y))
      for (let k = 0; k < na; k++) out.push(spawn('an', s.a, AN[s.a].color, s.a + sup(AN[s.a].q, '−'), -AN[s.a].q, y))
    }
    return out
  }

  useEffect(() => {
    parts.current = ionsOf(sa, 4)
    queue.current = []
    setPoured(false)
  }, [A, B]) // eslint-disable-line react-hooks/exhaustive-deps

  const pour = () => {
    if (poured) return
    queue.current = ionsOf(sb, 4, TOP - 20).map((p) => ({ ...p, x: LEFT + 60 + Math.random() * 60, vy: 120 }))
    setPoured(true)
    const key = `${A}-${B}`
    if (!seen.has(key) && active.length) { setSeen(new Set(seen).add(key)); actions.addXp(5) }
  }

  useLoop((dt) => {
    const g = ctx()
    if (!g) return
    const { fg } = css()
    const tint = parts.current.some((p) => p.id === 'Cu' && p.kind === 'cat') ? 'rgba(60,130,240,0.16)' : parts.current.some((p) => p.id === 'Fe' && p.kind === 'cat') ? 'rgba(230,160,60,0.16)' : 'rgba(120,170,230,0.10)'
    drawBeaker(g, fg, tint)
    // pouring stream
    if (queue.current.length) {
      g.fillStyle = 'rgba(120,170,230,0.35)'; g.fillRect(LEFT + 70, TOP - 50, 30, 60)
      if (Math.random() < 0.6) parts.current.push(queue.current.shift()!)
    }
    // reactions: collector ions grab partners
    for (const o of active) {
      const colId = o.collector === 'c' ? o.c : o.a
      const partId = o.collector === 'c' ? o.a : o.c
      for (const p of parts.current) {
        if (p.dead || p.id !== colId || (p.kind !== 'cat' && p.kind !== 'an')) continue
        for (const q of parts.current) {
          if (q.dead || q.id !== partId || (q.kind !== 'cat' && q.kind !== 'an')) continue
          const d = Math.hypot(p.x - q.x, p.y - q.y)
          if (d < 60) { p.vx += (q.x - p.x) * 3 * dt; p.vy += (q.y - p.y) * 3 * dt }
          if (d < p.r + q.r + 2) {
            q.dead = true
            p.got++
            if (p.got >= (o.need ?? 1)) {
              p.dead = true
              const np: P = { ...p, dead: false, got: 0, life: 0, kind: o.kind === 'ppt' ? 'ppt' : o.kind === 'gas' ? 'gas' : 'water', color: o.color ?? '#cfe3f7', label: o.kind === 'ppt' ? o.product!.replace(/\d/g, (m) => '₀₁₂₃₄₅₆₇₈₉'[+m]) : o.kind === 'gas' ? 'CO₂' : 'H₂O', r: o.kind === 'gas' ? 7 : 10, vx: 0, vy: 0 }
              parts.current.push(np)
            }
            break
          }
        }
      }
    }
    parts.current = parts.current.filter((p) => !p.dead)
    for (const p of parts.current) {
      p.life += dt
      if (p.kind === 'ppt') {
        p.vy += 160 * dt; p.vx *= 0.9; p.x += p.vx * dt; p.y += p.vy * dt
        if (p.y > BOT - 7) { p.y = BOT - 7 - (p.x % 3); p.vy = 0 }
      } else if (p.kind === 'gas') {
        p.vy -= 200 * dt; p.y += p.vy * dt; p.x += Math.sin(p.life * 8) * 0.6
        if (p.y < TOP - 40) p.dead = true
      } else if (p.kind === 'water') {
        move(p, dt); if (p.life > 2) p.dead = true
      } else move(p, dt)
      drawParticle(g, p)
    }
    parts.current = parts.current.filter((p) => !p.dead)
  }, [A, B, active])

  // equations
  let fullL = '', fullR = '', molTex = ''
  if (mol) {
    const [a, b, c, d] = mol.k
    const term = (k: number, s: { c: Cat; a: An }, product: boolean) => {
      const o = outcome(s.c, s.a)
      const kk = k > 1 ? k : ''
      if (product && (o.kind === 'ppt')) return `${kk}${ftex(salt(s.c, s.a))}\\downarrow`
      if (product && o.kind === 'water') return `${kk}\\mathrm{H_2O}`
      if (product && o.kind === 'gas') return `${kk}\\mathrm{CO_2}\\uparrow + ${kk}\\mathrm{H_2O}`
      const { nc, na } = comp(s.c, s.a)
      return `${k * nc > 1 ? k * nc : ''}${catTex(s.c)} + ${k * na > 1 ? k * na : ''}${anTex(s.a)}`
    }
    const mterm = (k: number, s: { c: Cat; a: An }, product: boolean) => {
      const o = outcome(s.c, s.a)
      const kk = k > 1 ? k : ''
      if (product && o.kind === 'gas') return `${kk}\\mathrm{CO_2}\\uparrow + ${kk}\\mathrm{H_2O}`
      return `${kk}${ftex(salt(s.c, s.a))}${product && o.kind === 'ppt' ? '\\downarrow' : ''}`
    }
    molTex = `${mterm(a, sa, false)} + ${mterm(b, sb, false)} \\rightarrow ${mterm(c, mol.p1, true)} + ${mterm(d, mol.p2, true)}`
    fullL = `${term(a, sa, false)} + ${term(b, sb, false)}`
    fullR = `${term(c, mol.p1, true)} + ${term(d, mol.p2, true)}`
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="rounded-md border border-line bg-panel p-3">
        <canvas ref={ref} className="block w-full" style={{ aspectRatio: `${W}/${H}` }} aria-label="Стакан, в который приливают второй раствор" />
        <div className="ui mt-2 flex flex-wrap items-center gap-2 text-sm">
          <button className="btn btn-primary btn-sm" onClick={pour} disabled={poured || same}>Прилить раствор <Tex tex={ftex(salt(sb.c, sb.a))} /></button>
          <button className="btn btn-sm" onClick={() => { parts.current = ionsOf(sa, 4); queue.current = []; setPoured(false) }}>Заново</button>
          <span className="ml-auto text-muted">Открыто реакций: {seen.size}</span>
        </div>
      </div>
      <div className="grid content-start gap-3">
        <div className="ui grid grid-cols-2 gap-2 text-sm">
          <label className="grid gap-1"><span className="text-muted">В стакане</span>
            <select value={A} onChange={(e) => setA(+e.target.value)}>{MIX.map((s, i) => <option key={i} value={i}>{salt(s.c, s.a)}</option>)}</select>
          </label>
          <label className="grid gap-1"><span className="text-muted">Приливаем</span>
            <select value={B} onChange={(e) => setB(+e.target.value)}>{MIX.map((s, i) => <option key={i} value={i}>{salt(s.c, s.a)}</option>)}</select>
          </label>
        </div>
        {same ? <p className="ui text-sm text-muted">Выберите два разных раствора.</p> : !poured ? (
          <p className="ui rounded-md border border-dashed border-line px-4 py-3 text-sm text-muted">Сначала предскажите: выпадет осадок, выделится газ, образуется вода — или ничего не произойдёт? Затем прилейте раствор.</p>
        ) : (
          <>
            <div className={`pop rounded-md border px-4 py-3 ${active.length ? 'border-good' : 'border-line'}`}>
              <div className="ui mb-1 text-sm font-semibold">
                {active.length ? active.map((o) => (o.kind === 'ppt' ? `Выпадает осадок ${o.product}` : o.kind === 'gas' ? 'Выделяется углекислый газ' : 'Образуется вода (нейтрализация)')).join('; ') : decomp ? 'В таблице растворимости здесь прочерк: вещество разлагается водой.' : 'Реакция не идёт: все ионы остаются в растворе.'}
              </div>
              <div className="ui text-xs text-muted">Реакция ионного обмена идёт до конца, если образуется осадок, газ или слабый электролит (вода).</div>
            </div>
            {mol && (
              <div className="grid gap-2 rounded-md border border-line bg-panel p-4 text-[15px]">
                <div className="ui text-xs text-muted">Молекулярное уравнение</div>
                <div className="overflow-x-auto"><Tex tex={molTex} /></div>
                <div className="ui mt-1 text-xs text-muted">Полное ионное</div>
                <div className="overflow-x-auto"><Tex tex={`${fullL} \\rightarrow ${fullR}`} /></div>
                <div className="ui mt-1 text-xs text-muted">Сокращённое ионное</div>
                <div className="overflow-x-auto font-semibold">{active.length ? active.map((o) => <div key={o.shortTex}><Tex tex={o.shortTex!} /></div>) : <span className="ui text-sm text-muted">нет — все ионы сокращаются</span>}</div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

/* ---------------- solubility table ---------------- */

function SolubilityTable() {
  const cats = Object.keys(SOLUB) as Cat[]
  const ans = Object.keys(AN) as An[]
  const [sel, setSel] = useState<{ c: Cat; a: An } | null>({ c: 'Ba', a: 'SO4' })
  const bg = (v: string) => (v === 'Р' ? 'transparent' : v === 'М' ? 'color-mix(in oklab, var(--ink-chem) 22%, transparent)' : v === 'Н' ? 'color-mix(in oklab, var(--ink-chem) 55%, transparent)' : 'var(--c-panel-2)')
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div className="overflow-x-auto rounded-md border border-line bg-panel p-3">
        <table className="ui w-full border-collapse text-center text-sm">
          <thead>
            <tr><th className="p-1" />{cats.map((c) => <th key={c} className="p-1 font-normal"><Tex tex={catTex(c)} /></th>)}</tr>
          </thead>
          <tbody>
            {ans.map((a) => (
              <tr key={a}>
                <th className="p-1 text-left font-normal"><Tex tex={anTex(a)} /></th>
                {cats.map((c) => {
                  const v = SOLUB[c][a]
                  const on = sel?.c === c && sel?.a === a
                  return (
                    <td key={c} className="p-0.5">
                      <button
                        onClick={() => setSel({ c, a })}
                        className={`h-8 w-full min-w-[34px] rounded-[3px] font-mono font-semibold transition ${on ? 'outline outline-2 outline-[var(--c-fg)]' : ''}`}
                        style={{ background: bg(v) }}
                        aria-label={`${salt(c, a)}: ${v}`}
                      >
                        {v}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="ui mt-3 flex flex-wrap gap-4 text-xs text-muted">
          {(['Р', 'М', 'Н', '—'] as const).map((v) => <span key={v} className="inline-flex items-center gap-1.5"><span className="inline-block h-3 w-5 rounded-[2px] border border-line" style={{ background: bg(v) }} />{v === 'Р' ? 'растворимо' : v === 'М' ? 'малорастворимо' : v === 'Н' ? 'нерастворимо' : 'разлагается водой / не существует'}</span>)}
        </div>
      </div>
      {sel && (
        <div className="pop rounded-md border border-line bg-panel p-4" key={sel.c + sel.a}>
          <div className="text-[28px]"><Tex tex={ftex(salt(sel.c, sel.a))} /></div>
          <p className="ui mt-2 text-sm text-muted">
            {SOLUB[sel.c][sel.a] === 'Н' ? 'Нерастворимо: если смешать растворы, содержащие эти ионы, выпадет осадок.' : SOLUB[sel.c][sel.a] === 'М' ? 'Малорастворимо: при больших концентрациях может выпасть осадок.' : SOLUB[sel.c][sel.a] === '—' ? 'В воде такое вещество не существует: оно разлагается.' : 'Растворимо: в растворе существует в виде ионов.'}
          </p>
          {SOLUB[sel.c][sel.a] === 'Н' && (
            <>
              <div className="mt-3 flex items-center gap-3">
                <span className="h-8 w-8 rounded-[3px] border border-line" style={{ background: PPT_COLOR[`${sel.c}-${sel.a}`] ?? '#eee' }} />
                <span className="ui text-sm">цвет осадка</span>
              </div>
              <div className="mt-3 text-[17px]"><Tex tex={outcome(sel.c, sel.a).shortTex ?? ''} /></div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
