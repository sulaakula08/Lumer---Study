import { useMemo, useState } from 'react'
import { Segmented } from '../../components/Controls'
import { Tex } from '../../components/Tex'
import { actions } from '../../lib/progress'
import { balance, eqTex, ftex } from './chem'

/* Virtual test tubes.
   1) Activity series: drop a metal into water, acid or a salt solution.
   2) Qualitative analysis: identify four unknown solutions with reagents. */

export const SERIES = ['K', 'Ca', 'Na', 'Mg', 'Al', 'Zn', 'Fe', 'Pb', 'H', 'Cu', 'Hg', 'Ag', 'Au']
const METALS: { s: string; name: string; v: number; color: string }[] = [
  { s: 'Na', name: 'натрий', v: 1, color: '#c9c9d2' }, { s: 'Ca', name: 'кальций', v: 2, color: '#d8d8cf' }, { s: 'Mg', name: 'магний', v: 2, color: '#d0d4da' },
  { s: 'Al', name: 'алюминий', v: 3, color: '#c4c8ce' }, { s: 'Zn', name: 'цинк', v: 2, color: '#a8aebb' }, { s: 'Fe', name: 'железо', v: 2, color: '#7d8290' },
  { s: 'Cu', name: 'медь', v: 2, color: '#d9824a' }, { s: 'Ag', name: 'серебро', v: 1, color: '#e2e5ea' },
]
const SOLS: { id: string; name: string; f: string; color: string; metal?: string; an?: string }[] = [
  { id: 'water', name: 'вода', f: 'H2O', color: 'rgba(140,190,240,.25)' },
  { id: 'hcl', name: 'соляная кислота', f: 'HCl', color: 'rgba(140,190,240,.25)', metal: 'H', an: 'Cl' },
  { id: 'cuso4', name: 'сульфат меди', f: 'CuSO4', color: 'rgba(40,120,240,.55)', metal: 'Cu', an: 'SO4' },
  { id: 'agno3', name: 'нитрат серебра', f: 'AgNO3', color: 'rgba(200,210,225,.3)', metal: 'Ag', an: 'NO3' },
  { id: 'feso4', name: 'сульфат железа(II)', f: 'FeSO4', color: 'rgba(150,200,140,.45)', metal: 'Fe', an: 'SO4' },
  { id: 'znso4', name: 'сульфат цинка', f: 'ZnSO4', color: 'rgba(140,190,240,.25)', metal: 'Zn', an: 'SO4' },
]
const ANQ: Record<string, number> = { Cl: 1, SO4: 2, NO3: 1, OH: 1 }
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
function saltOf(m: string, v: number, an: string) {
  const q = ANQ[an], g = gcd(v, q)
  const nm = q / g, na = v / g
  const poly = an.length > 2
  return m + (nm > 1 ? nm : '') + (na > 1 ? (poly ? `(${an})${na}` : an + na) : an)
}
const rank = (s: string) => SERIES.indexOf(s)

type Result = { react: boolean; strength: number; text: string; left?: string[]; right?: string[]; coat?: string; fade?: boolean; gas?: boolean }

export function metalIn(m: typeof METALS[number], sol: typeof SOLS[number]): Result {
  const active = rank(m.s) <= rank('Na')
  if (sol.id === 'water') {
    if (active) {
      const hyd = m.v === 1 ? `${m.s}OH` : `${m.s}(OH)${m.v}`
      return { react: true, strength: 1, gas: true, text: `${m.name} бурно реагирует с водой: выделяется водород, образуется щёлочь.`, left: [m.s, 'H2O'], right: [hyd, 'H2'] }
    }
    if (m.s === 'Mg') return { react: false, strength: 0.15, gas: true, text: 'Магний с холодной водой почти не реагирует (с горячей — медленно).' }
    return { react: false, strength: 0, text: `${m.name[0].toUpperCase() + m.name.slice(1)} с водой при обычных условиях не реагирует.` }
  }
  const target = sol.metal!
  if (target === m.s) return { react: false, strength: 0, text: 'Металл и катион соли одинаковые — вытеснять нечего.' }
  if (rank(m.s) < rank(target)) {
    if (active && sol.id !== 'hcl') return { react: true, strength: 1, gas: true, text: `${m.name[0].toUpperCase() + m.name.slice(1)} слишком активен: он реагирует с водой раствора, а не вытесняет металл. Выделяется водород.`, left: [m.s, 'H2O'], right: [m.v === 1 ? `${m.s}OH` : `${m.s}(OH)${m.v}`, 'H2'] }
    const product = saltOf(m.s, m.v, sol.an!)
    const strength = Math.max(0.25, 1 - rank(m.s) / 8)
    if (target === 'H') return { react: true, strength, gas: true, text: `${m.name[0].toUpperCase() + m.name.slice(1)} стоит до водорода — вытесняет водород из кислоты. Чем левее металл в ряду, тем бурнее.`, left: [m.s, 'HCl'], right: [product, 'H2'] }
    const metalColor = METALS.find((x) => x.s === target)?.color ?? '#999'
    return { react: true, strength, coat: metalColor, fade: sol.id === 'cuso4', text: `${m.name[0].toUpperCase() + m.name.slice(1)} левее ${target} в ряду активности — вытесняет его из раствора соли. На пластинке оседает ${target === 'Cu' ? 'красная медь' : target === 'Ag' ? 'серебро' : 'металл'}.`, left: [m.s, sol.f], right: [product, target] }
  }
  return { react: false, strength: 0, text: target === 'H' ? `${m.name[0].toUpperCase() + m.name.slice(1)} стоит после водорода — из соляной кислоты водород не вытесняет.` : `${m.name[0].toUpperCase() + m.name.slice(1)} правее ${target} в ряду — менее активный металл не вытесняет более активный.` }
}

export default function TestTubes() {
  const [mode, setMode] = useState<'series' | 'qual'>('series')
  return (
    <div className="grid gap-4" style={{ ['--accent' as string]: 'var(--ink-chem)' }}>
      <style>{CSS}</style>
      <Segmented size="md" value={mode} onChange={setMode} options={[{ value: 'series', label: 'Ряд активности металлов' }, { value: 'qual', label: 'Определи вещество' }]} />
      {mode === 'series' ? <Series /> : <Qual />}
    </div>
  )
}

const CSS = `
@keyframes tt-rise { from { transform: translateY(0); opacity: .9 } to { transform: translateY(-150px); opacity: 0 } }
@keyframes tt-coat { from { opacity: 0 } to { opacity: 1 } }
@keyframes tt-sink { from { transform: translateY(-120px); opacity: 0 } 30% { opacity: 1 } to { transform: translateY(0); opacity: 1 } }
@keyframes tt-dip { from { transform: translateY(-110px) } to { transform: translateY(0) } }
@keyframes tt-drop { 0% { transform: translateY(-40px); opacity: 0 } 20% { opacity: 1 } 100% { transform: translateY(70px); opacity: 0 } }
.tt-bubble { animation: tt-rise linear infinite }
@media (prefers-reduced-motion: reduce) { .tt-bubble, .tt-anim { animation: none !important } }
`

function Tube({ liquid, children, label, onClick, active, finalLiquid, fadeDelay = 1.2, height = 230 }: { liquid: string; finalLiquid?: string; fadeDelay?: number; children?: React.ReactNode; label?: React.ReactNode; onClick?: () => void; active?: boolean; height?: number }) {
  return (
    <button type="button" onClick={onClick} className={`group flex flex-col items-center gap-2 ${onClick ? 'cursor-pointer' : 'cursor-default'}`} aria-label={typeof label === 'string' ? label : 'пробирка'}>
      <svg viewBox="0 0 80 240" width="80" height={height} className="overflow-visible">
        <defs><clipPath id="tube-in"><path d="M18 20 V200 a22 22 0 0 0 44 0 V20 z" /></clipPath></defs>
        <g clipPath="url(#tube-in)">
          <rect x="0" y="70" width="80" height="170" fill={liquid}>
            {finalLiquid && <animate attributeName="fill" from={liquid} to={finalLiquid} begin={`${fadeDelay}s`} dur="3s" fill="freeze" />}
          </rect>
          {children}
        </g>
        <path d="M14 14 H66 M18 14 V200 a22 22 0 0 0 44 0 V14" fill="none" stroke={active ? 'var(--ink-chem)' : 'var(--c-fg)'} strokeWidth={active ? 2.5 : 1.6} />
        <path d="M24 30 V190" stroke="white" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" />
      </svg>
      {label && <span className="ui text-sm">{label}</span>}
    </button>
  )
}

function Bubbles({ rate, x0 = 30, x1 = 50, color = 'rgba(255,255,255,.85)' }: { rate: number; x0?: number; x1?: number; color?: string }) {
  const n = Math.round(rate * 16)
  const bs = useMemo(() => Array.from({ length: n }, (_, i) => ({ x: x0 + Math.random() * (x1 - x0), r: 1.5 + Math.random() * 2.5, d: 0.8 + Math.random() * 1.2, delay: (i / Math.max(1, n)) * 1.6 })), [n, x0, x1])
  return <>{bs.map((b, i) => <circle key={i} className="tt-bubble" cx={b.x} cy={215} r={b.r} fill="none" stroke={color} strokeWidth="1" style={{ animationDuration: `${b.d}s`, animationDelay: `${b.delay}s` }} />)}</>
}

function Series() {
  const [mi, setMi] = useState(4)
  const [si, setSi] = useState(2)
  const [run, setRun] = useState(0)
  const [done, setDone] = useState<Set<string>>(new Set())
  const m = METALS[mi], sol = SOLS[si]
  const res = metalIn(m, sol)
  const k = res.left && res.right ? balance(res.left, res.right) : null

  const go = () => {
    setRun((r) => r + 1)
    const key = `${m.s}-${sol.id}`
    if (!done.has(key)) { setDone(new Set(done).add(key)); actions.addXp(2) }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
      <div className="grid content-start gap-3">
        <div className="ui text-sm text-muted">Металл</div>
        <div className="flex flex-wrap gap-1">{METALS.map((x, i) => <button key={x.s} className={`btn btn-sm ${mi === i ? 'btn-on' : ''}`} onClick={() => { setMi(i); setRun(0) }}>{x.s} · {x.name}</button>)}</div>
        <div className="ui text-sm text-muted">Куда опускаем</div>
        <div className="flex flex-wrap gap-1">{SOLS.map((x, i) => <button key={x.id} className={`btn btn-sm ${si === i ? 'btn-on' : ''}`} onClick={() => { setSi(i); setRun(0) }}>{x.id === 'water' ? 'вода' : <Tex tex={ftex(x.f)} />}</button>)}</div>
        <div className="ui flex items-center gap-2 text-sm">
          <span className="text-muted">Прогноз, затем опыт:</span>
          <button className="btn btn-primary btn-sm" onClick={go}>Опустить пластинку</button>
        </div>
        <ActivitySeries hi={[m.s, sol.metal ?? '']} />
        <p className="ui text-xs text-muted">Открыто опытов: {done.size} из {METALS.length * SOLS.length}</p>
      </div>
      <div className="grid content-start gap-3 rounded-md border border-line bg-panel p-4">
        <div className="flex items-end justify-center gap-6">
          <div key={run} className="relative">
            <Tube liquid={sol.color} finalLiquid={run && res.fade ? 'rgba(140,190,240,.25)' : undefined}>
              {run > 0 && (
                <g className="tt-anim" style={{ animation: 'tt-dip .7s ease-out both' }}>
                  <rect x="33" y="40" width="14" height="170" rx="2" fill={m.s === 'Na' || m.s === 'Ca' ? 'transparent' : m.color} stroke="rgba(0,0,0,.35)" />
                  {res.coat && <rect x="32" y="72" width="16" height="138" rx="2" fill={res.coat} className="tt-anim" style={{ animation: 'tt-coat 3s 1s both', opacity: 0 }} />}
                  {(m.s === 'Na' || m.s === 'Ca') && <circle cx="40" cy={sol.id === 'water' ? 74 : 74} r="9" fill={m.color} stroke="rgba(0,0,0,.35)" />}
                </g>
              )}
              {run > 0 && res.gas && <Bubbles rate={res.strength} />}
            </Tube>
          </div>
        </div>
        {run > 0 ? (
          <div className="pop grid gap-2">
            <div className={`ui text-sm font-semibold ${res.react ? 'text-good' : 'text-muted'}`}>{res.react ? 'Реакция идёт' : res.strength > 0 ? 'Почти не идёт' : 'Реакции нет'}</div>
            <p className="ui text-sm">{res.text}</p>
            {res.left && res.right && k && <div className="overflow-x-auto text-[18px]"><Tex tex={eqTex(res.left, res.right, k, { H2: '\\uparrow' })} /></div>}
          </div>
        ) : (
          <p className="ui text-sm text-muted">Как вы думаете, что произойдёт? Посмотрите на положение металлов в ряду ниже.</p>
        )}
      </div>
    </div>
  )
}

function ActivitySeries({ hi }: { hi: string[] }) {
  return (
    <div className="rounded-md border border-line bg-panel p-3">
      <div className="ui mb-2 flex justify-between text-xs text-muted"><span>← активность растёт</span><span>ряд напряжений металлов</span></div>
      <div className="flex flex-wrap gap-0.5">
        {SERIES.map((s) => (
          <span key={s} className={`ui flex h-9 min-w-[34px] items-center justify-center rounded-[3px] border px-1 font-mono text-sm transition ${hi.includes(s) ? 'border-[var(--ink-chem)] bg-[color-mix(in_oklab,var(--ink-chem)_22%,transparent)] font-semibold' : s === 'H' ? 'border-dashed border-line' : 'border-line'}`}>{s === 'H' ? '(H₂)' : s}</span>
        ))}
      </div>
    </div>
  )
}

/* ---------------- qualitative analysis ---------------- */

const UNKNOWN: { id: string; f: string; name: string; color: string }[] = [
  { id: 'NaCl', f: 'NaCl', name: 'хлорид натрия', color: 'rgba(140,190,240,.22)' },
  { id: 'Na2SO4', f: 'Na2SO4', name: 'сульфат натрия', color: 'rgba(140,190,240,.22)' },
  { id: 'Na2CO3', f: 'Na2CO3', name: 'карбонат натрия', color: 'rgba(140,190,240,.22)' },
  { id: 'NH4Cl', f: 'NH4Cl', name: 'хлорид аммония', color: 'rgba(140,190,240,.22)' },
  { id: 'FeCl3', f: 'FeCl3', name: 'хлорид железа(III)', color: 'rgba(220,160,60,.5)' },
  { id: 'NaOH', f: 'NaOH', name: 'гидроксид натрия', color: 'rgba(140,190,240,.22)' },
]
const REAGENTS = [
  { id: 'AgNO3', name: 'AgNO₃', tex: ftex('AgNO3') },
  { id: 'BaCl2', name: 'BaCl₂', tex: ftex('BaCl2') },
  { id: 'HCl', name: 'HCl', tex: ftex('HCl') },
  { id: 'NaOH', name: 'NaOH', tex: ftex('NaOH') },
  { id: 'phenol', name: 'фенолфталеин', tex: '\\text{ф-ф}' },
]
type Obs = { kind: 'ppt' | 'gas' | 'color' | 'none'; color?: string; text: string; tex?: string }
export function observe(u: string, r: string): Obs {
  const none: Obs = { kind: 'none', text: 'видимых изменений нет' }
  const T: Record<string, Record<string, Obs>> = {
    AgNO3: {
      NaCl: { kind: 'ppt', color: '#f6f6f6', text: 'белый творожистый осадок', tex: 'Ag^+ + Cl^- \\rightarrow AgCl\\downarrow' },
      NH4Cl: { kind: 'ppt', color: '#f6f6f6', text: 'белый творожистый осадок', tex: 'Ag^+ + Cl^- \\rightarrow AgCl\\downarrow' },
      FeCl3: { kind: 'ppt', color: '#f6f6f6', text: 'белый творожистый осадок (в жёлтом растворе)', tex: 'Ag^+ + Cl^- \\rightarrow AgCl\\downarrow' },
      Na2CO3: { kind: 'ppt', color: '#efe3b0', text: 'светло-жёлтый осадок, растворяется в кислоте', tex: '2Ag^+ + CO_3^{2-} \\rightarrow Ag_2CO_3\\downarrow' },
      NaOH: { kind: 'ppt', color: '#5a3b22', text: 'бурый осадок', tex: '2Ag^+ + 2OH^- \\rightarrow Ag_2O\\downarrow + H_2O' },
    },
    BaCl2: {
      Na2SO4: { kind: 'ppt', color: '#ffffff', text: 'белый осадок, не растворяется в кислотах', tex: 'Ba^{2+} + SO_4^{2-} \\rightarrow BaSO_4\\downarrow' },
      Na2CO3: { kind: 'ppt', color: '#f4f4f4', text: 'белый осадок, растворяется в кислоте с газом', tex: 'Ba^{2+} + CO_3^{2-} \\rightarrow BaCO_3\\downarrow' },
    },
    HCl: {
      Na2CO3: { kind: 'gas', text: 'вскипание: выделяется углекислый газ', tex: '2H^+ + CO_3^{2-} \\rightarrow CO_2\\uparrow + H_2O' },
    },
    NaOH: {
      FeCl3: { kind: 'ppt', color: '#8b4513', text: 'бурый осадок', tex: 'Fe^{3+} + 3OH^- \\rightarrow Fe(OH)_3\\downarrow' },
      NH4Cl: { kind: 'gas', text: 'при нагревании — запах аммиака, влажная лакмусовая бумажка синеет', tex: 'NH_4^+ + OH^- \\xrightarrow{t} NH_3\\uparrow + H_2O' },
    },
    phenol: {
      NaOH: { kind: 'color', color: 'rgba(220,30,130,.7)', text: 'малиновая окраска: щелочная среда' },
      Na2CO3: { kind: 'color', color: 'rgba(230,90,160,.45)', text: 'розовая окраска: соль гидролизуется, среда щелочная' },
    },
  }
  return T[r]?.[u] ?? none
}

function Qual() {
  const deal = () => [...UNKNOWN].sort(() => Math.random() - 0.5).slice(0, 4)
  const [tubes, setTubes] = useState(deal)
  const [reagent, setReagent] = useState('BaCl2')
  const [added, setAdded] = useState<Record<number, string[]>>({})
  const [guess, setGuess] = useState<Record<number, string>>({})
  const [checked, setChecked] = useState(false)
  const [log, setLog] = useState<{ tube: number; r: string; o: Obs }[]>([])

  const add = (ti: number) => {
    if ((added[ti] ?? []).includes(reagent)) return
    const o = observe(tubes[ti].id, reagent)
    setAdded({ ...added, [ti]: [...(added[ti] ?? []), reagent] })
    setLog([{ tube: ti, r: reagent, o }, ...log])
  }
  const allRight = tubes.every((t, i) => guess[i] === t.id)
  const check = () => { setChecked(true); if (allRight) actions.addXp(20) }
  const restart = () => { setTubes(deal()); setAdded({}); setGuess({}); setChecked(false); setLog([]) }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div className="grid content-start gap-3 rounded-md border border-line bg-panel p-4">
        <div className="ui flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">Реактив:</span>
          {REAGENTS.map((r) => <button key={r.id} className={`btn btn-sm ${reagent === r.id ? 'btn-on' : ''}`} onClick={() => setReagent(r.id)}><Tex tex={r.tex} /></button>)}
        </div>
        <p className="ui text-sm text-muted">Нажмите на пробирку, чтобы добавить в неё выбранный реактив. В каждой пробирке — новая порция раствора.</p>
        <div className="flex flex-wrap justify-around gap-2">
          {tubes.map((t, i) => {
            const rs = added[i] ?? []
            const last = rs.length ? observe(t.id, rs[rs.length - 1]) : null
            const lastR = rs[rs.length - 1]
            return (
              <div key={i} className="flex flex-col items-center gap-2">
                <Tube liquid={last?.kind === 'color' ? last.color! : t.color} onClick={() => add(i)} label={`№ ${i + 1}`} height={200}>
                  {lastR && <circle key={lastR} cx="40" cy="20" r="3" fill="rgba(140,190,240,.9)" className="tt-anim" style={{ animation: 'tt-drop .6s ease-in both' }} />}
                  {last?.kind === 'ppt' && <g key={'p' + lastR}>{Array.from({ length: 26 }, (_, k) => <circle key={k} cx={22 + (k * 37) % 36} cy={196 + ((k * 13) % 18)} r={2.6} fill={last.color} className="tt-anim" style={{ animation: `tt-sink 1.6s ${(k % 7) * 0.08}s ease-in both` }} />)}</g>}
                  {last?.kind === 'gas' && <Bubbles key={'g' + lastR} rate={0.9} x0={24} x1={56} />}
                </Tube>
                <select className="ui !min-h-0 !py-1 text-xs" value={guess[i] ?? ''} onChange={(e) => { setGuess({ ...guess, [i]: e.target.value }); setChecked(false) }} aria-label={`Что в пробирке ${i + 1}`}>
                  <option value="">что здесь?</option>
                  {UNKNOWN.map((u) => <option key={u.id} value={u.id}>{u.f}</option>)}
                </select>
                {checked && <span className={`ui text-xs font-semibold ${guess[i] === t.id ? 'text-good' : 'text-bad'}`}>{guess[i] === t.id ? 'верно' : `это ${t.f}`}</span>}
              </div>
            )
          })}
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-primary btn-sm" onClick={check} disabled={Object.keys(guess).length < 4}>Проверить ответы</button>
          <button className="btn btn-sm" onClick={restart}>Новые пробирки</button>
          {checked && allRight && <span className="pop ui self-center text-sm font-semibold text-good">Все четыре определены верно, +20 XP</span>}
        </div>
      </div>
      <div className="grid content-start gap-3">
        <div className="rounded-md border border-line bg-panel p-4">
          <div className="ui mb-2 text-sm font-semibold">Журнал наблюдений</div>
          {log.length === 0 ? <p className="ui text-sm text-muted">Пока пусто. Начните с BaCl₂ — он отличает сульфаты и карбонаты.</p> : (
            <ul className="grid gap-2">
              {log.map((l, i) => (
                <li key={i} className="ui border-b border-line pb-2 text-sm last:border-0">
                  <b>№ {l.tube + 1}</b> + {REAGENTS.find((r) => r.id === l.r)!.name}: <span className={l.o.kind === 'none' ? 'text-muted' : ''}>{l.o.text}</span>
                  {l.o.tex && <div className="mt-1 text-[15px]"><Tex tex={`\\mathrm{${l.o.tex}}`} /></div>}
                </li>
              ))}
            </ul>
          )}
        </div>
        <details className="ui rounded-md border border-line bg-panel px-4 py-3 text-sm">
          <summary className="cursor-pointer font-semibold">Шпаргалка: качественные реакции</summary>
          <ul className="mt-2 grid gap-1 text-muted">
            <li><b className="text-fg">Cl⁻</b> — AgNO₃: белый творожистый осадок</li>
            <li><b className="text-fg">SO₄²⁻</b> — BaCl₂: белый осадок, не растворяется в кислоте</li>
            <li><b className="text-fg">CO₃²⁻</b> — кислота: «вскипание», CO₂</li>
            <li><b className="text-fg">NH₄⁺</b> — щёлочь при нагревании: запах аммиака</li>
            <li><b className="text-fg">Fe³⁺</b> — щёлочь: бурый осадок Fe(OH)₃</li>
            <li><b className="text-fg">OH⁻</b> — фенолфталеин: малиновая окраска</li>
          </ul>
        </details>
      </div>
    </div>
  )
}
