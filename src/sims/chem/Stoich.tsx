import { useEffect, useMemo, useState } from 'react'
import { Segmented, Slider } from '../../components/Controls'
import { Tex } from '../../components/Tex'
import { actions } from '../../lib/progress'
import { atomColor, ftex, molarMass, parseFormula, ru, VM } from './chem'

/* Equations and calculations:
   1) balance an equation by hand while atom tallies and a particle picture update live;
   2) mass → moles → moles → mass chain on the balanced equation, with excess/limiting reagent;
   3) molar mass and mass fractions of any formula. */

interface Rxn { name: string; left: string[]; right: string[]; k: number[]; gas?: string[] }

export const REACTIONS: Rxn[] = [
  { name: 'Синтез воды', left: ['H2', 'O2'], right: ['H2O'], k: [2, 1, 2], gas: ['H2', 'O2'] },
  { name: 'Синтез аммиака', left: ['N2', 'H2'], right: ['NH3'], k: [1, 3, 2], gas: ['N2', 'H2', 'NH3'] },
  { name: 'Горение метана', left: ['CH4', 'O2'], right: ['CO2', 'H2O'], k: [1, 2, 1, 2], gas: ['CH4', 'O2', 'CO2'] },
  { name: 'Горение алюминия', left: ['Al', 'O2'], right: ['Al2O3'], k: [4, 3, 2], gas: ['O2'] },
  { name: 'Железо и хлор', left: ['Fe', 'Cl2'], right: ['FeCl3'], k: [2, 3, 2], gas: ['Cl2'] },
  { name: 'Алюминий и соляная кислота', left: ['Al', 'HCl'], right: ['AlCl3', 'H2'], k: [2, 6, 2, 3], gas: ['H2'] },
  { name: 'Горение пропана', left: ['C3H8', 'O2'], right: ['CO2', 'H2O'], k: [1, 5, 3, 4], gas: ['C3H8', 'O2', 'CO2'] },
  { name: 'Восстановление железа', left: ['Fe2O3', 'CO'], right: ['Fe', 'CO2'], k: [1, 3, 2, 3], gas: ['CO', 'CO2'] },
  { name: 'Разложение бертолетовой соли', left: ['KClO3'], right: ['KCl', 'O2'], k: [2, 2, 3], gas: ['O2'] },
  { name: 'Нейтрализация', left: ['NaOH', 'H2SO4'], right: ['Na2SO4', 'H2O'], k: [2, 1, 1, 2] },
  { name: 'Горение этана', left: ['C2H6', 'O2'], right: ['CO2', 'H2O'], k: [2, 7, 4, 6], gas: ['C2H6', 'O2', 'CO2'] },
  { name: 'Фосфорная кислота и известь', left: ['Ca(OH)2', 'H3PO4'], right: ['Ca3(PO4)2', 'H2O'], k: [3, 2, 1, 6] },
]

export default function Stoich() {
  const [mode, setMode] = useState<'balance' | 'calc' | 'mass'>('balance')
  return (
    <div className="grid gap-4" style={{ ['--accent' as string]: 'var(--ink-chem)' }}>
      <Segmented
        size="md"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'balance', label: 'Расставь коэффициенты' },
          { value: 'calc', label: 'Расчёт по уравнению' },
          { value: 'mass', label: 'Молярная масса' },
        ]}
      />
      {mode === 'balance' && <Balancer />}
      {mode === 'calc' && <Calc />}
      {mode === 'mass' && <MassCalc />}
    </div>
  )
}

/* ---------------- balancing ---------------- */

function Balancer() {
  const [ri, setRi] = useState(0)
  const rx = REACTIONS[ri]
  const species = [...rx.left, ...rx.right]
  const [k, setK] = useState<number[]>(() => species.map(() => 1))
  const [won, setWon] = useState<Set<number>>(new Set())
  const [hint, setHint] = useState(0)

  useEffect(() => { setK([...rx.left, ...rx.right].map(() => 1)); setHint(0) }, [ri, rx])

  const parsed = useMemo(() => species.map((s) => parseFormula(s)), [ri]) // eslint-disable-line react-hooks/exhaustive-deps
  const elements = [...new Set(parsed.flatMap((p) => Object.keys(p)))]
  const tally = (side: 'L' | 'R', el: string) =>
    species.reduce((a, _s, i) => ((side === 'L') === i < rx.left.length ? a + (parsed[i][el] ?? 0) * (k[i] ?? 1) : a), 0)
  const balanced = elements.every((el) => tally('L', el) === tally('R', el))
  const g = k.reduce((a, b) => gcd(a, b))
  const minimal = balanced && g === 1

  useEffect(() => {
    if (minimal && !won.has(ri)) {
      setWon(new Set(won).add(ri))
      actions.addXp(10)
    }
  }, [minimal, ri, won])

  const set = (i: number, v: number) => setK(k.map((x, j) => (j === i ? Math.max(1, Math.min(12, v)) : x)))

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <select className="ui" value={ri} onChange={(e) => setRi(+e.target.value)} aria-label="Реакция">
          {REACTIONS.map((r, i) => <option key={i} value={i}>{won.has(i) ? '✓ ' : ''}{r.name}</option>)}
        </select>
        <button className="btn btn-sm" onClick={() => setRi((ri + 1) % REACTIONS.length)}>Следующая</button>
        <span className="ui ml-auto text-sm text-muted">Решено: {won.size} из {REACTIONS.length}</span>
      </div>

      <div className={`rounded-md border p-4 transition-colors ${minimal ? 'border-good' : 'border-line'} bg-panel`}>
        <div className="flex flex-wrap items-end justify-center gap-x-2 gap-y-4 text-[22px]">
          {species.map((s, i) => (
            <div key={s + i} className="flex items-end gap-2">
              {i === rx.left.length && <span className="mx-2 pb-3 text-muted">→</span>}
              {i > 0 && i !== rx.left.length && <span className="pb-3 text-muted">+</span>}
              <div className="flex flex-col items-center gap-1">
                <div className="ui flex items-center rounded border border-line">
                  <button className="h-8 w-7 text-muted hover:text-fg" onClick={() => set(i, k[i] - 1)} aria-label={`Уменьшить коэффициент у ${s}`}>−</button>
                  <span className="w-6 text-center font-mono text-base font-semibold" style={{ color: k[i] > 1 ? 'var(--ink-chem)' : undefined }}>{k[i]}</span>
                  <button className="h-8 w-7 text-muted hover:text-fg" onClick={() => set(i, k[i] + 1)} aria-label={`Увеличить коэффициент у ${s}`}>+</button>
                </div>
                <Tex tex={(k[i] > 1 ? k[i] : '') + ftex(s)} />
              </div>
            </div>
          ))}
        </div>

        {/* particle picture */}
        <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <Particles species={rx.left} k={k.slice(0, rx.left.length)} />
          <span className="text-2xl text-muted">→</span>
          <Particles species={rx.right} k={k.slice(rx.left.length)} />
        </div>
      </div>

      <div className="rounded-md border border-line bg-panel p-4">
        <div className="ui mb-3 text-sm font-semibold">Подсчёт атомов</div>
        <div className="grid gap-2">
          {elements.map((el) => {
            const L = tally('L', el), R = tally('R', el)
            const max = Math.max(L, R, 1)
            return (
              <div key={el} className="ui grid grid-cols-[34px_1fr_44px_1fr] items-center gap-2 text-sm">
                <span className="flex items-center gap-1.5 font-semibold"><span className="h-3 w-3 rounded-full border border-line" style={{ background: atomColor(el) }} />{el}</span>
                <div className="flex h-4 justify-end bg-panel-2"><div className="h-full rounded-l-[4px] transition-all duration-300" style={{ width: `${(L / max) * 100}%`, background: L === R ? 'var(--good)' : 'var(--ink-chem)' }} /></div>
                <span className={`text-center font-mono ${L === R ? 'text-good' : 'text-bad'}`}>{L} {L === R ? '=' : '≠'} {R}</span>
                <div className="h-4 bg-panel-2"><div className="h-full rounded-r-[4px] transition-all duration-300" style={{ width: `${(R / max) * 100}%`, background: L === R ? 'var(--good)' : 'var(--ink-chem)' }} /></div>
              </div>
            )
          })}
        </div>
        <div className="ui mt-4 flex flex-wrap items-center gap-2 text-sm">
          {minimal ? (
            <span className="pop font-semibold text-good">Уравнение уравнено, коэффициенты наименьшие. +10 XP</span>
          ) : balanced ? (
            <span className="text-muted">Атомов поровну, но коэффициенты можно сократить на {g}.</span>
          ) : (
            <span className="text-muted">Совет: начните с элемента, который встречается реже всего; кислород и водород — в конце.</span>
          )}
          {!minimal && (
            <button
              className="btn btn-sm ml-auto"
              onClick={() => {
                const n = Math.min(species.length, hint + 1)
                setHint(n)
                setK(k.map((x, i) => (i < n ? rx.k[i] : x)))
              }}
            >
              Подсказка: верный коэффициент
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function Particles({ species, k }: { species: string[]; k: number[] }) {
  return (
    <div className="flex min-h-[86px] flex-wrap content-center items-center justify-center gap-x-4 gap-y-2">
      {species.map((s, i) => (
        <div key={s} className="flex flex-wrap items-center justify-center gap-1.5">
          {Array.from({ length: k[i] ?? 1 }, (_, j) => <Molecule key={j} f={s} />)}
        </div>
      ))}
    </div>
  )
}

/** A tiny picture of one formula unit: atoms as overlapping circles. */
function Molecule({ f }: { f: string }) {
  const atoms = Object.entries(parseFormula(f)).flatMap(([s, n]) => Array.from({ length: Math.min(n, 8) }, () => s))
  const r = 6.5
  const W = Math.min(atoms.length, 4) * r * 1.6 + r
  const H = Math.ceil(atoms.length / 4) * r * 1.6 + r
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="pop" aria-label={f}>
      {atoms.map((s, i) => (
        <circle key={i} cx={r + (i % 4) * r * 1.6} cy={r + Math.floor(i / 4) * r * 1.6} r={r} fill={atomColor(s)} stroke="var(--c-fg)" strokeOpacity=".35" strokeWidth="1" />
      ))}
    </svg>
  )
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)

/* ---------------- calculation by equation ---------------- */

function Calc() {
  const [ri, setRi] = useState(2)
  const rx = REACTIONS[ri]
  const species = [...rx.left, ...rx.right]
  const [given, setGiven] = useState(0)
  const [find, setFind] = useState(species.length - 1)
  const [m, setM] = useState(16)
  const [excess, setExcess] = useState(false)
  const [m2, setM2] = useState(80)
  useEffect(() => { setGiven(0); setFind([...rx.left, ...rx.right].length - 1) }, [ri, rx])

  const M = species.map(molarMass)
  const isGas = (s: string) => rx.gas?.includes(s)

  // limiting reagent mode works with the two reactants
  const two = rx.left.length >= 2
  let nGiven = m / M[given]
  let limitIdx = given
  let note = ''
  if (excess && two) {
    const n0 = m / M[0], n1 = m2 / M[1]
    const r0 = n0 / rx.k[0], r1 = n1 / rx.k[1]
    limitIdx = r0 <= r1 ? 0 : 1
    nGiven = limitIdx === 0 ? n0 : n1
    note = `${rx.left[limitIdx]} в недостатке: ${ru(r0, 3)} ${r0 <= r1 ? '<' : '>'} ${ru(r1, 3)} (моль, делённое на коэффициент). Расчёт ведём по нему.`
  }
  const src = excess && two ? limitIdx : given
  const fi = find === src ? (src === species.length - 1 ? 0 : species.length - 1) : find
  const nFind = (nGiven * rx.k[fi]) / rx.k[src]
  const mFind = nFind * M[fi]

  const steps = [
    { tex: `n(${ftex(species[src])}) = \\dfrac{m}{M} = \\dfrac{${ru(excess && two ? (src === 0 ? m : m2) : m, 1)}}{${ru(M[src], 1)}} = ${ru(nGiven, 3)}\\ \\text{моль}` },
    { tex: `n(${ftex(species[fi])}) = n(${ftex(species[src])})\\cdot\\dfrac{${rx.k[fi]}}{${rx.k[src]}} = ${ru(nFind, 3)}\\ \\text{моль}` },
    { tex: `m(${ftex(species[fi])}) = n\\cdot M = ${ru(nFind, 3)}\\cdot ${ru(M[fi], 1)} = ${ru(mFind, 2)}\\ \\text{г}` },
    ...(isGas(species[fi]) ? [{ tex: `V(${ftex(species[fi])}) = n\\cdot V_m = ${ru(nFind, 3)}\\cdot 22{,}4 = ${ru(nFind * VM, 2)}\\ \\text{л (н. у.)}` }] : []),
  ]

  const eq = rx.left.map((s, i) => (rx.k[i] > 1 ? rx.k[i] : '') + ftex(s)).join(' + ') + ' \\rightarrow ' + rx.right.map((s, i) => (rx.k[i + rx.left.length] > 1 ? rx.k[i + rx.left.length] : '') + ftex(s)).join(' + ')

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className="grid content-start gap-4 rounded-md border border-line bg-panel p-4">
        <select className="ui" value={ri} onChange={(e) => setRi(+e.target.value)} aria-label="Реакция">
          {REACTIONS.map((r, i) => <option key={i} value={i}>{r.name}</option>)}
        </select>
        <div className="overflow-x-auto py-1 text-center text-lg"><Tex tex={eq} /></div>
        {two && (
          <label className="ui flex items-center gap-2 text-sm">
            <input type="checkbox" checked={excess} onChange={(e) => setExcess(e.target.checked)} className="accent-[var(--ink-chem)]" />
            Даны массы обоих реагентов (задача на избыток и недостаток)
          </label>
        )}
        {!excess || !two ? (
          <>
            <div className="ui grid gap-1 text-sm">
              <span className="text-muted">Дано вещество</span>
              <div className="flex flex-wrap gap-1">
                {species.map((s, i) => <button key={i} className={`btn btn-sm ${given === i ? 'btn-on' : ''}`} onClick={() => setGiven(i)} disabled={i === find}><Tex tex={ftex(s)} /></button>)}
              </div>
            </div>
            <Slider label={<>Масса <Tex tex={ftex(species[given])} /></>} value={m} min={1} max={200} step={1} unit=" г" onChange={setM} />
          </>
        ) : (
          <>
            <Slider label={<>Масса <Tex tex={ftex(rx.left[0])} /></>} value={m} min={1} max={200} step={1} unit=" г" onChange={setM} />
            <Slider label={<>Масса <Tex tex={ftex(rx.left[1])} /></>} value={m2} min={1} max={200} step={1} unit=" г" onChange={setM2} />
          </>
        )}
        <div className="ui grid gap-1 text-sm">
          <span className="text-muted">Найти</span>
          <div className="flex flex-wrap gap-1">
            {species.map((s, i) => <button key={i} className={`btn btn-sm ${find === i ? 'btn-on' : ''}`} onClick={() => setFind(i)} disabled={i === src}><Tex tex={ftex(s)} /></button>)}
          </div>
        </div>
      </div>

      <div className="grid content-start gap-3">
        {excess && two && (
          <div className="rounded-md border border-line bg-panel p-4">
            <div className="ui mb-2 text-sm font-semibold">Кто в недостатке</div>
            {[0, 1].map((i) => {
              const n = (i === 0 ? m : m2) / M[i] / rx.k[i]
              const mx = Math.max(m / M[0] / rx.k[0], m2 / M[1] / rx.k[1])
              return (
                <div key={i} className="ui mb-1.5 grid grid-cols-[70px_1fr_70px] items-center gap-2 text-sm">
                  <Tex tex={ftex(rx.left[i])} />
                  <div className="h-4 bg-panel-2"><div className="h-full rounded-r-[4px] transition-all" style={{ width: `${(n / mx) * 100}%`, background: i === limitIdx ? 'var(--ink-math)' : 'var(--ink-chem)' }} /></div>
                  <span className="font-mono text-right">{ru(n, 3)}</span>
                </div>
              )
            })}
            <p className="ui mt-2 text-sm text-muted">{note}</p>
          </div>
        )}
        {steps.map((st, i) => (
          <div key={i + st.tex} className="pop flex items-center gap-3 rounded-md border border-line bg-panel px-4 py-3" style={{ animationDelay: `${i * 80}ms` }}>
            <span className="ui flex h-7 w-7 flex-none items-center justify-center rounded-full border border-[var(--ink-chem)] text-sm font-semibold">{i + 1}</span>
            <div className="min-w-0 overflow-x-auto text-[17px]"><Tex tex={st.tex} /></div>
          </div>
        ))}
        <p className="ui text-sm text-muted">Главное правило: по уравнению сравнивают <b>количества вещества</b> (моли), а не массы. Коэффициенты показывают отношение молей.</p>
      </div>
    </div>
  )
}

/* ---------------- molar mass ---------------- */

const SAMPLES = ['H2SO4', 'Ca(OH)2', 'CuSO4·5H2O', 'C6H12O6', 'Al2(SO4)3', 'NH4NO3', 'KMnO4', 'C2H5OH']

function MassCalc() {
  const [f, setF] = useState('H2SO4')
  let parsed: Record<string, number> = {}
  let err = ''
  try { parsed = parseFormula(f); if (!Object.keys(parsed).length) err = 'Введите формулу' } catch (e) { err = (e as Error).message }
  const M = err ? 0 : molarMass(f)
  const parts = Object.entries(parsed).map(([s, n]) => ({ s, n, m: (n * molarMassOf(s)) }))
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className="grid content-start gap-3 rounded-md border border-line bg-panel p-4">
        <label className="ui grid gap-1 text-sm">
          <span className="text-muted">Формула (с учётом регистра: Co — кобальт, CO — угарный газ)</span>
          <input value={f} onChange={(e) => setF(e.target.value)} className="font-mono text-lg" spellCheck={false} />
        </label>
        <div className="flex flex-wrap gap-1">
          {SAMPLES.map((s) => <button key={s} className="btn btn-sm" onClick={() => setF(s)}><Tex tex={ftex(s)} /></button>)}
        </div>
        {err ? <p className="ui text-sm text-bad">{err}</p> : (
          <div className="text-center text-[22px]"><Tex tex={`M(${ftex(f)}) = ${ru(M, 1)}\\ \\text{г/моль}`} /></div>
        )}
      </div>
      {!err && (
        <div className="rounded-md border border-line bg-panel p-4">
          <div className="ui mb-3 text-sm font-semibold">Массовые доли элементов</div>
          <div className="flex h-7 overflow-hidden rounded-[4px]">
            {parts.map((p) => <div key={p.s} className="h-full border-r-2 border-[var(--c-panel)] transition-all" style={{ width: `${(p.m / M) * 100}%`, background: atomColor(p.s) }} title={p.s} />)}
          </div>
          <table className="ui mt-4 w-full text-sm">
            <thead><tr className="text-left text-muted"><th className="pb-1 font-normal">Элемент</th><th className="font-normal">Атомов</th><th className="font-normal">Ar</th><th className="font-normal">Масса</th><th className="text-right font-normal">ω</th></tr></thead>
            <tbody>
              {parts.map((p) => (
                <tr key={p.s} className="border-t border-line">
                  <td className="py-1.5"><span className="mr-2 inline-block h-2.5 w-2.5 rounded-full border border-line" style={{ background: atomColor(p.s) }} />{p.s}</td>
                  <td className="font-mono">{p.n}</td>
                  <td className="font-mono">{ru(molarMassOf(p.s), 1)}</td>
                  <td className="font-mono">{ru(p.m, 1)}</td>
                  <td className="text-right font-mono font-semibold">{ru((p.m / M) * 100, 1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="ui mt-3 text-sm text-muted"><Tex tex={String.raw`\omega(\text{Э}) = \dfrac{n\cdot A_r(\text{Э})}{M_r}\cdot 100\%`} /></p>
        </div>
      )}
    </div>
  )
}

const molarMassOf = (s: string) => molarMass(s)
