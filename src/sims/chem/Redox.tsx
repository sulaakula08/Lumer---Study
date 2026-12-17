import { useEffect, useState } from 'react'
import { Tex } from '../../components/Tex'
import { actions } from '../../lib/progress'
import { ftex } from './chem'

/* Redox: assign oxidation states, find the oxidiser and the reducer,
   watch electrons move and build the electron balance. */

interface Sp { f: string; t: [string, number][] } // tokens: element and its oxidation state
interface Half { el: string; from: number; to: number; n: number; fromTex: string; toTex: string }
interface Rx { name: string; left: Sp[]; right: Sp[]; k: number[]; red: Half; ox: Half; reducer: number; oxidiser: number; level: 1 | 2 | 3 }

export const REDOX: Rx[] = [
  {
    name: 'Цинк и соляная кислота', level: 1,
    left: [{ f: 'Zn', t: [['Zn', 0]] }, { f: 'HCl', t: [['H', 1], ['Cl', -1]] }],
    right: [{ f: 'ZnCl2', t: [['Zn', 2], ['Cl', -1]] }, { f: 'H2', t: [['H', 0]] }],
    k: [1, 2, 1, 1], reducer: 0, oxidiser: 1,
    red: { el: 'Zn', from: 0, to: 2, n: 1, fromTex: 'Zn^0', toTex: 'Zn^{+2}' },
    ox: { el: 'H', from: 1, to: 0, n: 2, fromTex: '2H^{+1}', toTex: 'H_2^0' },
  },
  {
    name: 'Железо и сульфат меди', level: 1,
    left: [{ f: 'Fe', t: [['Fe', 0]] }, { f: 'CuSO4', t: [['Cu', 2], ['S', 6], ['O', -2]] }],
    right: [{ f: 'FeSO4', t: [['Fe', 2], ['S', 6], ['O', -2]] }, { f: 'Cu', t: [['Cu', 0]] }],
    k: [1, 1, 1, 1], reducer: 0, oxidiser: 1,
    red: { el: 'Fe', from: 0, to: 2, n: 1, fromTex: 'Fe^0', toTex: 'Fe^{+2}' },
    ox: { el: 'Cu', from: 2, to: 0, n: 1, fromTex: 'Cu^{+2}', toTex: 'Cu^0' },
  },
  {
    name: 'Горение алюминия', level: 2,
    left: [{ f: 'Al', t: [['Al', 0]] }, { f: 'O2', t: [['O', 0]] }],
    right: [{ f: 'Al2O3', t: [['Al', 3], ['O', -2]] }],
    k: [4, 3, 2], reducer: 0, oxidiser: 1,
    red: { el: 'Al', from: 0, to: 3, n: 1, fromTex: 'Al^0', toTex: 'Al^{+3}' },
    ox: { el: 'O', from: 0, to: -2, n: 2, fromTex: 'O_2^0', toTex: '2O^{-2}' },
  },
  {
    name: 'Окисление аммиака', level: 2,
    left: [{ f: 'NH3', t: [['N', -3], ['H', 1]] }, { f: 'O2', t: [['O', 0]] }],
    right: [{ f: 'NO', t: [['N', 2], ['O', -2]] }, { f: 'H2O', t: [['H', 1], ['O', -2]] }],
    k: [4, 5, 4, 6], reducer: 0, oxidiser: 1,
    red: { el: 'N', from: -3, to: 2, n: 1, fromTex: 'N^{-3}', toTex: 'N^{+2}' },
    ox: { el: 'O', from: 0, to: -2, n: 2, fromTex: 'O_2^0', toTex: '2O^{-2}' },
  },
  {
    name: 'Оксид марганца(IV) и соляная кислота', level: 2,
    left: [{ f: 'MnO2', t: [['Mn', 4], ['O', -2]] }, { f: 'HCl', t: [['H', 1], ['Cl', -1]] }],
    right: [{ f: 'MnCl2', t: [['Mn', 2], ['Cl', -1]] }, { f: 'Cl2', t: [['Cl', 0]] }, { f: 'H2O', t: [['H', 1], ['O', -2]] }],
    k: [1, 4, 1, 1, 2], reducer: 1, oxidiser: 0,
    red: { el: 'Cl', from: -1, to: 0, n: 2, fromTex: '2Cl^{-1}', toTex: 'Cl_2^0' },
    ox: { el: 'Mn', from: 4, to: 2, n: 1, fromTex: 'Mn^{+4}', toTex: 'Mn^{+2}' },
  },
  {
    name: 'Медь и разбавленная азотная кислота', level: 3,
    left: [{ f: 'Cu', t: [['Cu', 0]] }, { f: 'HNO3', t: [['H', 1], ['N', 5], ['O', -2]] }],
    right: [{ f: 'Cu(NO3)2', t: [['Cu', 2], ['N', 5], ['O', -2]] }, { f: 'NO', t: [['N', 2], ['O', -2]] }, { f: 'H2O', t: [['H', 1], ['O', -2]] }],
    k: [3, 8, 3, 2, 4], reducer: 0, oxidiser: 1,
    red: { el: 'Cu', from: 0, to: 2, n: 1, fromTex: 'Cu^0', toTex: 'Cu^{+2}' },
    ox: { el: 'N', from: 5, to: 2, n: 1, fromTex: 'N^{+5}', toTex: 'N^{+2}' },
  },
  {
    name: 'Перманганат калия и соляная кислота', level: 3,
    left: [{ f: 'KMnO4', t: [['K', 1], ['Mn', 7], ['O', -2]] }, { f: 'HCl', t: [['H', 1], ['Cl', -1]] }],
    right: [{ f: 'KCl', t: [['K', 1], ['Cl', -1]] }, { f: 'MnCl2', t: [['Mn', 2], ['Cl', -1]] }, { f: 'Cl2', t: [['Cl', 0]] }, { f: 'H2O', t: [['H', 1], ['O', -2]] }],
    k: [2, 16, 2, 2, 5, 8], reducer: 1, oxidiser: 0,
    red: { el: 'Cl', from: -1, to: 0, n: 2, fromTex: '2Cl^{-1}', toTex: 'Cl_2^0' },
    ox: { el: 'Mn', from: 7, to: 2, n: 1, fromTex: 'Mn^{+7}', toTex: 'Mn^{+2}' },
  },
  {
    name: 'Углерод и концентрированная азотная кислота', level: 3,
    left: [{ f: 'C', t: [['C', 0]] }, { f: 'HNO3', t: [['H', 1], ['N', 5], ['O', -2]] }],
    right: [{ f: 'CO2', t: [['C', 4], ['O', -2]] }, { f: 'NO2', t: [['N', 4], ['O', -2]] }, { f: 'H2O', t: [['H', 1], ['O', -2]] }],
    k: [1, 4, 1, 4, 2], reducer: 0, oxidiser: 1,
    red: { el: 'C', from: 0, to: 4, n: 1, fromTex: 'C^0', toTex: 'C^{+4}' },
    ox: { el: 'N', from: 5, to: 4, n: 1, fromTex: 'N^{+5}', toTex: 'N^{+4}' },
  },
]

const sgn = (v: number) => (v > 0 ? `+${v}` : `${v}`)
const lcm = (a: number, b: number) => { const g = (x: number, y: number): number => (y ? g(y, x % y) : x); return (a * b) / g(a, b) }

export default function Redox() {
  const [ri, setRi] = useState(0)
  const rx = REDOX[ri]
  const all = [...rx.left, ...rx.right]
  const [vals, setVals] = useState<Record<string, string>>({})
  const [checked, setChecked] = useState(false)
  const [step, setStep] = useState(0)
  const [pickRed, setPickRed] = useState<number | null>(null)
  const [pickOx, setPickOx] = useState<number | null>(null)
  const [won, setWon] = useState<Set<number>>(new Set())

  useEffect(() => { setVals({}); setChecked(false); setStep(0); setPickRed(null); setPickOx(null) }, [ri])

  const key = (si: number, ti: number) => `${si}:${ti}`
  const ok = (si: number, ti: number) => parseInt((vals[key(si, ti)] ?? '').replace('−', '-').replace('+', ''), 10) === all[si].t[ti][1] && (vals[key(si, ti)] ?? '').trim() !== ''
  const allOk = all.every((s, si) => s.t.every((_, ti) => ok(si, ti)))
  const fillAll = () => { const v: Record<string, string> = {}; all.forEach((s, si) => s.t.forEach((t, ti) => { v[key(si, ti)] = sgn(t[1]).replace('+0', '0') })); setVals(v); setChecked(true) }

  const eR = Math.abs(rx.red.to - rx.red.from) * rx.red.n
  const eO = Math.abs(rx.ox.to - rx.ox.from) * rx.ox.n
  const L = lcm(eR, eO)

  useEffect(() => {
    if (step === 3 && !won.has(ri)) { setWon(new Set(won).add(ri)); actions.addXp(15) }
  }, [step, ri, won])

  const changed = (el: string) => el === rx.red.el || el === rx.ox.el

  return (
    <div className="grid gap-4" style={{ ['--accent' as string]: 'var(--ink-chem)' }}>
      <div className="flex flex-wrap items-center gap-2">
        <select className="ui" value={ri} onChange={(e) => setRi(+e.target.value)} aria-label="Реакция">
          {REDOX.map((r, i) => <option key={i} value={i}>{won.has(i) ? '✓ ' : ''}{'●'.repeat(r.level)} {r.name}</option>)}
        </select>
        <div className="ui ml-auto flex gap-1 text-sm">
          {['Степени окисления', 'Кто отдаёт электроны', 'Электронный баланс'].map((t, i) => (
            <span key={t} className={`rounded px-2.5 py-1 ${step === i || (step === 3 && i === 2) ? 'bg-[var(--ink-chem)] text-[var(--c-bg)]' : step > i ? 'text-fg' : 'text-muted'}`}>{i + 1}. {t}</span>
          ))}
        </div>
      </div>

      {/* equation with oxidation-state inputs */}
      <div className="overflow-x-auto rounded-md border border-line bg-panel p-4">
        <div className="flex min-w-max items-end justify-center gap-3">
          {all.map((s, si) => (
            <div key={si} className="flex items-end gap-3">
              {si === rx.left.length && <span className="pb-2 text-2xl text-muted">→</span>}
              {si > 0 && si !== rx.left.length && <span className="pb-2 text-xl text-muted">+</span>}
              <div className="flex flex-col items-center gap-1.5">
                <div className="flex gap-1">
                  {s.t.map(([el, v], ti) => {
                    const on = step >= 1 && changed(el) && (el === rx.red.el ? (si === rx.reducer || (si >= rx.left.length && v === rx.red.to)) : (si === rx.oxidiser || (si >= rx.left.length && v === rx.ox.to)))
                    return (
                      <label key={ti} className="ui flex flex-col items-center text-[11px] text-muted">
                        <input
                          value={vals[key(si, ti)] ?? ''}
                          onChange={(e) => { setVals({ ...vals, [key(si, ti)]: e.target.value }); setChecked(false) }}
                          className={`!h-8 !w-11 !min-h-0 !px-1 text-center font-mono !text-sm ${checked ? (ok(si, ti) ? '!border-good' : '!border-bad') : ''} ${on ? '!bg-[color-mix(in_oklab,var(--ink-chem)_18%,transparent)]' : ''}`}
                          placeholder="?"
                          aria-label={`Степень окисления ${el} в ${s.f}`}
                          disabled={step > 0}
                        />
                        {el}
                      </label>
                    )
                  })}
                </div>
                <button
                  disabled={step !== 1}
                  onClick={() => (pickRed === null ? setPickRed(si) : setPickOx(si))}
                  className={`rounded px-1.5 text-[22px] transition ${step === 1 ? 'hover:bg-panel-2' : ''} ${pickRed === si ? 'outline outline-2 outline-[var(--ink-chem)]' : ''} ${pickOx === si ? 'outline outline-2 outline-[var(--ink-phys)]' : ''}`}
                >
                  <Tex tex={(rx.k[si] > 1 && step === 3 ? rx.k[si] : '') + ftex(s.f)} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {step === 0 && (
        <div className="ui grid gap-3 rounded-md border border-line bg-panel p-4 text-sm md:grid-cols-[1fr_auto]">
          <ul className="grid gap-1 text-muted">
            <li>• У простого вещества степень окисления 0.</li>
            <li>• Кислород почти всегда −2, водород +1, щелочные металлы +1.</li>
            <li>• Сумма степеней окисления в молекуле равна 0.</li>
          </ul>
          <div className="flex flex-wrap items-start gap-2">
            <button className="btn btn-primary btn-sm" onClick={() => setChecked(true)}>Проверить</button>
            <button className="btn btn-sm" onClick={fillAll}>Показать</button>
            {checked && allOk && <button className="btn btn-sm pop" onClick={() => setStep(1)}>Дальше →</button>}
          </div>
          {checked && !allOk && <p className="text-bad">Есть ошибки — красные поля. Проверьте сумму зарядов в каждой формуле.</p>}
        </div>
      )}

      {step >= 1 && (
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_220px]">
          <div className="grid content-start gap-3">
            {step === 1 && (
              <div className="ui rounded-md border border-line bg-panel p-4 text-sm">
                Степень окисления изменили <b>{rx.red.el}</b> и <b>{rx.ox.el}</b> (подсвечены). {pickRed === null ? <>Нажмите на формулу <b>восстановителя</b> — вещества, которое отдаёт электроны.</> : pickOx === null ? <>Теперь нажмите на формулу <b>окислителя</b> — оно принимает электроны.</> : null}
                {pickRed !== null && pickOx !== null && (
                  pickRed === rx.reducer && pickOx === rx.oxidiser ? (
                    <div className="pop mt-2 flex items-center gap-3"><span className="font-semibold text-good">Верно.</span><button className="btn btn-sm" onClick={() => setStep(2)}>Составить баланс →</button></div>
                  ) : (
                    <div className="mt-2 flex items-center gap-3"><span className="text-bad">Не совсем. Восстановитель повышает степень окисления, окислитель — понижает.</span><button className="btn btn-sm" onClick={() => { setPickRed(null); setPickOx(null) }}>Ещё раз</button></div>
                  )
                )}
              </div>
            )}
            {step >= 2 && (
              <div className="rounded-md border border-line bg-panel p-4">
                <ElectronFlow rx={rx} />
                <table className="mt-3 w-full text-[16px]">
                  <tbody>
                    <tr>
                      <td className="py-1"><Tex tex={`\\mathrm{${rx.red.fromTex} - ${eR}e^- \\rightarrow ${rx.red.toTex}}`} /></td>
                      <td className="px-3 text-center font-mono">{eR}</td>
                      <td rowSpan={2} className="border-l border-line px-3 text-center font-mono text-lg">{L}</td>
                      <td className="px-3 font-mono font-semibold text-[var(--ink-chem)]">×{L / eR}</td>
                      <td className="ui text-sm text-muted">окисление, {rx.left[rx.reducer].f} — восстановитель</td>
                    </tr>
                    <tr>
                      <td className="py-1"><Tex tex={`\\mathrm{${rx.ox.fromTex} + ${eO}e^- \\rightarrow ${rx.ox.toTex}}`} /></td>
                      <td className="px-3 text-center font-mono">{eO}</td>
                      <td className="px-3 font-mono font-semibold text-[var(--ink-phys)]">×{L / eO}</td>
                      <td className="ui text-sm text-muted">восстановление, {rx.left[rx.oxidiser].f} — окислитель</td>
                    </tr>
                  </tbody>
                </table>
                <p className="ui mt-3 text-sm text-muted">Число отданных электронов равно числу принятых: наименьшее общее кратное {eR} и {eO} — это {L}. Множители становятся коэффициентами перед восстановителем и окислителем, остальные подбирают по атомам.</p>
                {step === 2 && <button className="btn btn-primary btn-sm mt-3" onClick={() => setStep(3)}>Расставить коэффициенты</button>}
                {step === 3 && <div className="pop ui mt-3 text-sm font-semibold text-good">Готово: уравнение уравнено, +15 XP. Посмотрите на коэффициенты в уравнении выше.</div>}
              </div>
            )}
          </div>
          <OxScale rx={rx} />
        </div>
      )}
    </div>
  )
}

/** Electrons fly from the reducer to the oxidiser. */
function ElectronFlow({ rx }: { rx: Rx }) {
  const eR = Math.abs(rx.red.to - rx.red.from) * rx.red.n
  const n = Math.min(eR, 8)
  return (
    <svg viewBox="0 0 520 90" className="w-full" aria-label="Электроны переходят от восстановителя к окислителю">
      <circle cx="70" cy="45" r="30" fill="color-mix(in oklab, var(--ink-chem) 25%, transparent)" stroke="var(--ink-chem)" strokeWidth="1.5" />
      <text x="70" y="50" textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--c-fg)" fontFamily="IBM Plex Sans">{rx.red.el}</text>
      <circle cx="450" cy="45" r="30" fill="color-mix(in oklab, var(--ink-phys) 25%, transparent)" stroke="var(--ink-phys)" strokeWidth="1.5" />
      <text x="450" y="50" textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--c-fg)" fontFamily="IBM Plex Sans">{rx.ox.el}</text>
      <path d="M105 45 Q260 -10 415 45" fill="none" stroke="var(--c-muted)" strokeDasharray="4 4" />
      {Array.from({ length: n }, (_, i) => (
        <circle key={i} r="5" fill="#f2c94c" stroke="#7a5b00" strokeWidth="1">
          <animateMotion dur="2.2s" begin={`${i * 0.25}s`} repeatCount="indefinite" path="M105 45 Q260 -10 415 45" />
        </circle>
      ))}
      <text x="260" y="84" textAnchor="middle" fontSize="12" fill="var(--c-muted)" fontFamily="IBM Plex Sans">восстановитель отдаёт e⁻ → окислитель принимает</text>
    </svg>
  )
}

/** Oxidation-state number line: arrows show who goes up (oxidation) and who goes down (reduction). */
function OxScale({ rx }: { rx: Rx }) {
  const lo = -4, hi = 8
  const Y = (v: number) => 20 + ((hi - v) / (hi - lo)) * 260
  return (
    <svg viewBox="0 0 220 300" className="w-full rounded-md border border-line bg-panel" aria-label="Шкала степеней окисления">
      <line x1="40" x2="40" y1={Y(hi)} y2={Y(lo)} stroke="var(--c-muted)" />
      {Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map((v) => (
        <g key={v}>
          <line x1="36" x2="44" y1={Y(v)} y2={Y(v)} stroke="var(--c-muted)" />
          <text x="30" y={Y(v) + 4} textAnchor="end" fontSize="11" fill="var(--c-muted)" fontFamily="IBM Plex Mono">{v > 0 ? `+${v}` : v}</text>
        </g>
      ))}
      {[{ h: rx.red, x: 95, c: 'var(--ink-chem)', t: 'окисление' }, { h: rx.ox, x: 165, c: 'var(--ink-phys)', t: 'восстановление' }].map(({ h, x, c, t }) => (
        <g key={t}>
          <circle cx={x} cy={Y(h.from)} r="5" fill={c} />
          <line x1={x} x2={x} y1={Y(h.from)} y2={Y(h.to) + (h.to > h.from ? 8 : -8)} stroke={c} strokeWidth="2.5">
            <animate attributeName="y2" from={Y(h.from)} to={Y(h.to) + (h.to > h.from ? 8 : -8)} dur="0.9s" fill="freeze" />
          </line>
          <path d={h.to > h.from ? `M${x - 6} ${Y(h.to) + 10} L${x} ${Y(h.to)} L${x + 6} ${Y(h.to) + 10}z` : `M${x - 6} ${Y(h.to) - 10} L${x} ${Y(h.to)} L${x + 6} ${Y(h.to) - 10}z`} fill={c} />
          <text x={x} y={Y(Math.max(h.from, h.to)) - 12} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--c-fg)" fontFamily="IBM Plex Sans">{h.el}</text>
          <text x={x} y="296" textAnchor="middle" fontSize="10" fill="var(--c-muted)" fontFamily="IBM Plex Sans">{t}</text>
        </g>
      ))}
    </svg>
  )
}
