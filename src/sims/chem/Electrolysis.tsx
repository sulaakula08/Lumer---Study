import { useEffect, useRef, useState } from 'react'
import { Readout, Slider, Toggle } from '../../components/Controls'
import { Tex } from '../../components/Tex'
import { F, ru, VM } from './chem'

/* Electrolysis with inert electrodes: ions drift to the electrodes, products
   appear by the school rules, and Faraday's law gives the amounts. */

interface Prod { what: string; tex: string; kind: 'metal' | 'gas' | 'colour'; color: string; M: number; n: number; gas?: boolean }
interface Ely { name: string; f: string; melt?: boolean; cat: { s: string; c: string; q: number }; an: { s: string; c: string; q: number }; cathode: Prod; anode: Prod; total: string; why: [string, string]; after: string; pheno?: boolean }

export const ELY: Ely[] = [
  {
    name: 'Расплав NaCl', f: 'NaCl', melt: true, cat: { s: 'Na⁺', c: '#9b7be0', q: 1 }, an: { s: 'Cl⁻', c: '#4cc35a', q: -1 },
    cathode: { what: 'натрий', tex: 'Na^+ + e^- \\rightarrow Na', kind: 'metal', color: '#c9c9d2', M: 23, n: 1 },
    anode: { what: 'хлор', tex: '2Cl^- - 2e^- \\rightarrow Cl_2\\uparrow', kind: 'gas', color: '#b8e07a', M: 71, n: 2, gas: true },
    total: '2NaCl \\xrightarrow{\\text{ток}} 2Na + Cl_2', why: ['В расплаве воды нет: восстанавливается сам натрий.', 'Хлорид-ион окисляется до хлора.'], after: 'Так в промышленности получают натрий.',
  },
  {
    name: 'Раствор CuCl₂', f: 'CuCl2', cat: { s: 'Cu²⁺', c: '#3b82f6', q: 2 }, an: { s: 'Cl⁻', c: '#4cc35a', q: -1 },
    cathode: { what: 'медь', tex: 'Cu^{2+} + 2e^- \\rightarrow Cu', kind: 'metal', color: '#d9824a', M: 64, n: 2 },
    anode: { what: 'хлор', tex: '2Cl^- - 2e^- \\rightarrow Cl_2\\uparrow', kind: 'gas', color: '#b8e07a', M: 71, n: 2, gas: true },
    total: 'CuCl_2 \\xrightarrow{\\text{ток}} Cu + Cl_2', why: ['Медь стоит после водорода в ряду напряжений — восстанавливается металл.', 'Бескислородный анион Cl⁻ окисляется сам.'], after: 'Голубая окраска бледнеет: ионов Cu²⁺ становится меньше.',
  },
  {
    name: 'Раствор NaCl', f: 'NaCl', cat: { s: 'Na⁺', c: '#9b7be0', q: 1 }, an: { s: 'Cl⁻', c: '#4cc35a', q: -1 }, pheno: true,
    cathode: { what: 'водород', tex: '2H_2O + 2e^- \\rightarrow H_2\\uparrow + 2OH^-', kind: 'gas', color: '#e8eef8', M: 2, n: 2, gas: true },
    anode: { what: 'хлор', tex: '2Cl^- - 2e^- \\rightarrow Cl_2\\uparrow', kind: 'gas', color: '#b8e07a', M: 71, n: 2, gas: true },
    total: '2NaCl + 2H_2O \\xrightarrow{\\text{ток}} H_2 + Cl_2 + 2NaOH', why: ['Натрий — активный металл (до Al): вместо него восстанавливается вода.', 'Cl⁻ окисляется до хлора.'], after: 'У катода копится щёлочь NaOH: фенолфталеин краснеет.',
  },
  {
    name: 'Раствор CuSO₄', f: 'CuSO4', cat: { s: 'Cu²⁺', c: '#3b82f6', q: 2 }, an: { s: 'SO₄²⁻', c: '#e8c53a', q: -2 },
    cathode: { what: 'медь', tex: 'Cu^{2+} + 2e^- \\rightarrow Cu', kind: 'metal', color: '#d9824a', M: 64, n: 2 },
    anode: { what: 'кислород', tex: '2H_2O - 4e^- \\rightarrow O_2\\uparrow + 4H^+', kind: 'gas', color: '#e8eef8', M: 32, n: 4, gas: true },
    total: '2CuSO_4 + 2H_2O \\xrightarrow{\\text{ток}} 2Cu + O_2 + 2H_2SO_4', why: ['Медь после водорода — осаждается на катоде.', 'Кислородсодержащий SO₄²⁻ не окисляется — окисляется вода.'], after: 'В растворе накапливается серная кислота.',
  },
  {
    name: 'Раствор Na₂SO₄', f: 'Na2SO4', cat: { s: 'Na⁺', c: '#9b7be0', q: 1 }, an: { s: 'SO₄²⁻', c: '#e8c53a', q: -2 },
    cathode: { what: 'водород', tex: '2H_2O + 2e^- \\rightarrow H_2\\uparrow + 2OH^-', kind: 'gas', color: '#e8eef8', M: 2, n: 2, gas: true },
    anode: { what: 'кислород', tex: '2H_2O - 4e^- \\rightarrow O_2\\uparrow + 4H^+', kind: 'gas', color: '#e8eef8', M: 32, n: 4, gas: true },
    total: '2H_2O \\xrightarrow{\\text{ток}} 2H_2 + O_2', why: ['Натрий активный — восстанавливается вода.', 'SO₄²⁻ кислородсодержащий — окисляется вода.'], after: 'Фактически разлагается вода: водорода выделяется вдвое больше по объёму, чем кислорода.',
  },
  {
    name: 'Раствор KI', f: 'KI', cat: { s: 'K⁺', c: '#c08ae8', q: 1 }, an: { s: 'I⁻', c: '#8a4fc0', q: -1 }, pheno: true,
    cathode: { what: 'водород', tex: '2H_2O + 2e^- \\rightarrow H_2\\uparrow + 2OH^-', kind: 'gas', color: '#e8eef8', M: 2, n: 2, gas: true },
    anode: { what: 'иод', tex: '2I^- - 2e^- \\rightarrow I_2', kind: 'colour', color: '#8a4b1c', M: 254, n: 2 },
    total: '2KI + 2H_2O \\xrightarrow{\\text{ток}} H_2 + I_2 + 2KOH', why: ['Калий активный — восстанавливается вода.', 'Иодид-ион окисляется: у анода раствор буреет.'], after: 'У анода появляется бурый иод, у катода — щёлочь.',
  },
  {
    name: 'Раствор AgNO₃', f: 'AgNO3', cat: { s: 'Ag⁺', c: '#c7ccd6', q: 1 }, an: { s: 'NO₃⁻', c: '#7cc4e8', q: -1 },
    cathode: { what: 'серебро', tex: 'Ag^+ + e^- \\rightarrow Ag', kind: 'metal', color: '#e2e5ea', M: 108, n: 1 },
    anode: { what: 'кислород', tex: '2H_2O - 4e^- \\rightarrow O_2\\uparrow + 4H^+', kind: 'gas', color: '#e8eef8', M: 32, n: 4, gas: true },
    total: '4AgNO_3 + 2H_2O \\xrightarrow{\\text{ток}} 4Ag + O_2 + 4HNO_3', why: ['Серебро после водорода — осаждается металл.', 'NO₃⁻ кислородсодержащий — окисляется вода.'], after: 'Так серебрят и золотят изделия: гальванотехника.',
  },
]

const W = 640, H = 380, LX = 150, RX = 490, TOP = 80, BOT = 350

interface P { x: number; y: number; vx: number; vy: number; kind: 'cat' | 'an' | 'bub' | 'tint'; side?: 'L' | 'R'; life: number; r: number; color: string; dead?: boolean }

export default function Electrolysis() {
  const [i, setI] = useState(1)
  const [I, setCur] = useState(2)
  const [t, setT] = useState(30)
  const [on, setOn] = useState(true)
  const e = ELY[i]
  const ref = useRef<HTMLCanvasElement>(null)
  const st = useRef({ parts: [] as P[], layer: 0, tintL: 0, tintR: 0, spent: 0, wire: 0 })

  useEffect(() => {
    const parts: P[] = []
    for (let k = 0; k < 14; k++) parts.push(ion('cat'))
    for (let k = 0; k < 14; k++) parts.push(ion('an'))
    st.current = { parts, layer: 0, tintL: 0, tintR: 0, spent: 0, wire: 0 }
    function ion(kind: 'cat' | 'an'): P {
      return { x: LX + 30 + Math.random() * (RX - LX - 60), y: TOP + 20 + Math.random() * (BOT - TOP - 40), vx: 0, vy: 0, kind, life: 0, r: 9, color: kind === 'cat' ? e.cat.c : e.an.c }
    }
  }, [i, e])

  useEffect(() => {
    let raf = 0, last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      const c = ref.current
      if (c) {
        const dpr = Math.min(2, window.devicePixelRatio || 1)
        if (c.width !== W * dpr) { c.width = W * dpr; c.height = H * dpr }
        const g = c.getContext('2d')!
        g.setTransform(dpr, 0, 0, dpr, 0, 0)
        step(dt)
        draw(g)
      }
      raf = requestAnimationFrame(tick)
    }
    const step = (dt: number) => {
      const s = st.current
      const drive = on ? I : 0
      for (const p of s.parts) {
        p.life += dt
        if (p.kind === 'cat' || p.kind === 'an') {
          const toward = p.kind === 'cat' ? LX + 16 : RX - 16
          p.vx += ((toward - p.x) > 0 ? 1 : -1) * drive * 22 * dt + (Math.random() - 0.5) * 200 * dt
          p.vy += (Math.random() - 0.5) * 200 * dt
          p.vx *= 0.95; p.vy *= 0.95
          p.x += p.vx * dt; p.y += p.vy * dt
          p.y = Math.max(TOP + 12, Math.min(BOT - 10, p.y))
          p.x = Math.max(LX + 14, Math.min(RX - 14, p.x))
          // discharge at the electrode if this ion is the one that reacts
          const atCathode = p.kind === 'cat' && p.x <= LX + 16
          const atAnode = p.kind === 'an' && p.x >= RX - 16
          if (on && atCathode && e.cathode.kind === 'metal' && Math.random() < dt * drive * 1.2) { p.dead = true; s.layer = Math.min(14, s.layer + 0.35) }
          if (on && atAnode && e.anode.what !== 'кислород' && Math.random() < dt * drive * 1.2) {
            p.dead = true
            if (e.anode.kind === 'gas') bubble('R')
            else s.tintR = Math.min(1, s.tintR + 0.06)
          }
          if (p.x < LX + 16) p.vx = Math.abs(p.vx) * 0.3
          if (p.x > RX - 16) p.vx = -Math.abs(p.vx) * 0.3
        } else if (p.kind === 'bub') {
          p.vy -= 160 * dt; p.y += p.vy * dt; p.x += Math.sin(p.life * 9) * 0.4
          if (p.y < TOP) p.dead = true
        }
      }
      // water reactions at the electrodes produce gas at a rate set by the current
      if (on) {
        if (e.cathode.what === 'водород' && Math.random() < dt * drive * 2.4) { bubble('L'); s.tintL = Math.min(1, s.tintL + 0.01) }
        if (e.anode.what === 'кислород' && Math.random() < dt * drive * 1.2) bubble('R')
        s.wire = (s.wire + dt * drive * 40) % 24
      }
      // keep the solution stocked with ions (the salt stays in excess)
      const cats = s.parts.filter((p) => p.kind === 'cat' && !p.dead).length
      const ans = s.parts.filter((p) => p.kind === 'an' && !p.dead).length
      if (cats < 10) s.parts.push({ x: RX - 40, y: TOP + 20 + Math.random() * 200, vx: 0, vy: 0, kind: 'cat', life: 0, r: 9, color: e.cat.c })
      if (ans < 10) s.parts.push({ x: LX + 40, y: TOP + 20 + Math.random() * 200, vx: 0, vy: 0, kind: 'an', life: 0, r: 9, color: e.an.c })
      s.parts = s.parts.filter((p) => !p.dead)
      function bubble(side: 'L' | 'R') {
        s.parts.push({ x: side === 'L' ? LX + 12 + Math.random() * 6 : RX - 12 - Math.random() * 6, y: BOT - 20 - Math.random() * 180, vx: 0, vy: -20, kind: 'bub', side, life: 0, r: 2.5 + Math.random() * 2.5, color: side === 'L' ? e.cathode.color : e.anode.color })
      }
    }
    const draw = (g: CanvasRenderingContext2D) => {
      const s = st.current
      const fg = getComputedStyle(document.documentElement).getPropertyValue('--c-fg').trim() || '#111'
      g.clearRect(0, 0, W, H)
      // solution
      const base = e.cat.c === '#3b82f6' ? `rgba(59,130,246,${0.16})` : e.melt ? 'rgba(255,170,80,0.14)' : 'rgba(120,170,230,0.10)'
      g.fillStyle = base; g.fillRect(LX - 40, TOP, RX - LX + 80, BOT - TOP)
      if (e.pheno && s.tintL > 0) { const gr = g.createLinearGradient(LX, 0, LX + 160, 0); gr.addColorStop(0, `rgba(220,40,130,${0.45 * s.tintL})`); gr.addColorStop(1, 'rgba(220,40,130,0)'); g.fillStyle = gr; g.fillRect(LX - 40, TOP, 200, BOT - TOP) }
      if (s.tintR > 0) { const gr = g.createLinearGradient(RX, 0, RX - 170, 0); gr.addColorStop(0, `rgba(140,75,28,${0.55 * s.tintR})`); gr.addColorStop(1, 'rgba(140,75,28,0)'); g.fillStyle = gr; g.fillRect(RX - 170, TOP, 210, BOT - TOP) }
      // vessel
      g.strokeStyle = fg; g.lineWidth = 2
      g.beginPath(); g.moveTo(LX - 40, TOP - 20); g.lineTo(LX - 40, BOT); g.lineTo(RX + 40, BOT); g.lineTo(RX + 40, TOP - 20); g.stroke()
      // electrodes
      g.fillStyle = '#5c6270'; g.fillRect(LX - 6, TOP - 50, 12, BOT - TOP + 20); g.fillRect(RX - 6, TOP - 50, 12, BOT - TOP + 20)
      if (s.layer > 0) { g.fillStyle = e.cathode.color; g.fillRect(LX + 6, TOP + 10, s.layer, BOT - TOP - 20); g.fillRect(LX - 6 - s.layer, TOP + 10, s.layer, BOT - TOP - 20) }
      g.font = '600 14px IBM Plex Sans'; g.textAlign = 'center'; g.fillStyle = fg
      g.fillText('катод (−)', LX, TOP - 58); g.fillText('анод (+)', RX, TOP - 58)
      // wire + battery
      g.strokeStyle = fg; g.lineWidth = 1.5
      g.beginPath(); g.moveTo(LX, TOP - 50); g.lineTo(LX, 24); g.lineTo(W / 2 - 14, 24); g.moveTo(W / 2 + 14, 24); g.lineTo(RX, 24); g.lineTo(RX, TOP - 50); g.stroke()
      g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 - 6, 12); g.lineTo(W / 2 - 6, 36); g.stroke()
      g.lineWidth = 1.5; g.beginPath(); g.moveTo(W / 2 + 6, 16); g.lineTo(W / 2 + 6, 32); g.stroke()
      if (on) {
        // electrons in the wire go from anode to cathode
        g.fillStyle = '#f2c94c'
        const path = (d: number) => {
          const L1 = TOP - 50 - 24, L2 = RX - (W / 2 + 14)
          if (d < L1) return [RX, TOP - 50 - d]
          if (d < L1 + L2) return [RX - (d - L1), 24]
          return null
        }
        for (let d = s.wire; d < 400; d += 24) { const p = path(d); if (p) { g.beginPath(); g.arc(p[0], p[1], 3, 0, Math.PI * 2); g.fill() } }
        const path2 = (d: number) => {
          const L1 = W / 2 - 14 - LX
          if (d < L1) return [W / 2 - 14 - d, 24]
          if (d < L1 + TOP - 74) return [LX, 24 + (d - L1)]
          return null
        }
        for (let d = s.wire; d < 400; d += 24) { const p = path2(d); if (p) { g.beginPath(); g.arc(p[0], p[1], 3, 0, Math.PI * 2); g.fill() } }
      }
      // particles
      for (const p of s.parts) {
        g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        if (p.kind === 'bub') { g.strokeStyle = p.color === '#e8eef8' ? '#9fb7d6' : p.color; g.lineWidth = 1.5; g.stroke(); continue }
        g.fillStyle = p.color; g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; g.stroke()
        g.fillStyle = ['#c7ccd6', '#e8c53a'].includes(p.color) ? '#222' : '#fff'
        g.font = '700 10px IBM Plex Sans'; g.textBaseline = 'middle'
        g.fillText(p.kind === 'cat' ? '+' : '−', p.x, p.y + 0.5)
      }
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [e, I, on])

  const Q = I * t * 60
  const nE = Q / F
  const cat = e.cathode, an = e.anode
  const amount = (p: Prod) => {
    const n = nE / p.n
    return p.gas ? { main: `${ru(n * VM * 1000, 0)} мл`, sub: `${ru(n * p.M, 3)} г` } : { main: `${ru(n * p.M, 3)} г`, sub: `${ru(n, 4)} моль` }
  }
  const a1 = amount(cat), a2 = amount(an)

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]" style={{ ['--accent' as string]: 'var(--ink-chem)' }}>
      <div className="grid content-start gap-3">
        <div className="rounded-md border border-line bg-panel p-3">
          <canvas ref={ref} className="block w-full" style={{ aspectRatio: `${W}/${H}` }} aria-label="Электролизёр: ионы движутся к электродам" />
        </div>
        <div className="grid gap-2 rounded-md border border-line bg-panel p-4 text-[16px] sm:grid-cols-2">
          <div><div className="ui text-xs text-muted">Катод (−): восстановление</div><Tex tex={`\\mathrm{${cat.tex}}`} /><div className="ui mt-1 text-xs text-muted">{e.why[0]}</div></div>
          <div><div className="ui text-xs text-muted">Анод (+): окисление</div><Tex tex={`\\mathrm{${an.tex}}`} /><div className="ui mt-1 text-xs text-muted">{e.why[1]}</div></div>
          <div className="sm:col-span-2"><div className="ui text-xs text-muted">Суммарно</div><Tex tex={`\\mathrm{${e.total}}`} /><div className="ui mt-1 text-xs text-muted">{e.after}</div></div>
        </div>
      </div>
      <div className="grid content-start gap-3">
        <div className="flex flex-wrap gap-1">
          {ELY.map((x, j) => <button key={x.name} className={`btn btn-sm ${i === j ? 'btn-on' : ''}`} onClick={() => setI(j)}>{x.name}</button>)}
        </div>
        <Toggle checked={on} onChange={setOn} label="Ток включён" />
        <Slider label="Сила тока I" value={I} min={0.5} max={5} step={0.1} unit=" А" onChange={setCur} />
        <Slider label="Время t" value={t} min={1} max={120} step={1} unit=" мин" onChange={setT} />
        <div className="grid grid-cols-2 gap-2">
          <Readout label="Заряд Q = It" value={ru(Q, 0)} unit="Кл" />
          <Readout label="Электронов n(e⁻)" value={ru(nE, 4)} unit="моль" />
          <Readout label={`На катоде: ${cat.what}`} value={a1.main} hint={a1.sub} />
          <Readout label={`На аноде: ${an.what}`} value={a2.main} hint={a2.sub} />
        </div>
        <div className="rounded-md border border-line bg-panel px-4 py-3 text-center text-[17px]"><Tex tex={String.raw`m = \dfrac{M\cdot I\cdot t}{z\cdot F},\quad F = 96\,485\ \text{Кл/моль}`} /></div>
        <details className="ui rounded-md border border-line bg-panel px-4 py-3 text-sm">
          <summary className="cursor-pointer font-semibold">Правила для водных растворов</summary>
          <p className="mt-2 text-muted"><b className="text-fg">Катод.</b> Металлы после водорода (Cu, Ag, Au) восстанавливаются сами. Активные металлы до Al включительно не восстанавливаются — восстанавливается вода, выделяется H₂. Металлы от Mn до Pb — одновременно металл и водород.</p>
          <p className="mt-2 text-muted"><b className="text-fg">Анод (инертный).</b> Бескислородные анионы Cl⁻, Br⁻, I⁻, S²⁻ окисляются сами. Кислородсодержащие (SO₄²⁻, NO₃⁻, PO₄³⁻) и F⁻ не окисляются — окисляется вода, выделяется O₂.</p>
        </details>
      </div>
    </div>
  )
}
