import { useMemo, useState } from 'react'
import { Segmented } from '../../components/Controls'
import { actions } from '../../lib/progress'

/* Punnett square: mono- and dihybrid crosses, complete or incomplete
   dominance. Predict the ratio, reveal the grid, then simulate offspring. */

type Mode = 'mono' | 'di' | 'incomplete'
const GENO = ['AA', 'Aa', 'aa'] as const
const GENO_B = ['BB', 'Bb', 'bb'] as const

function gametes(g: string): string[] {
  if (g.length === 2) return [g[0], g[1]]
  // dihybrid: AaBb → AB, Ab, aB, ab
  const a = [g[0], g[1]], b = [g[2], g[3]]
  return a.flatMap((x) => b.map((y) => x + y))
}

const norm = (pair: string) => pair.split('').sort((x, y) => (x === x.toUpperCase() ? -1 : 1) - (y === y.toUpperCase() ? -1 : 1)).join('')

function child(g1: string, g2: string) {
  if (g1.length === 1) return norm(g1 + g2)
  return norm(g1[0] + g2[0]) + norm(g1[1] + g2[1])
}

function phenotype(geno: string, mode: Mode) {
  if (mode === 'incomplete') return geno === 'AA' ? 'красные' : geno === 'Aa' ? 'розовые' : 'белые'
  const color = geno.includes('A') ? 'жёлтые' : 'зелёные'
  if (mode === 'mono') return color
  const shape = geno.includes('B') ? 'гладкие' : 'морщинистые'
  return `${color}, ${shape}`
}

const PHENO_COLOR: Record<string, string> = {
  'жёлтые': '#f2c230', 'зелёные': '#6bb04a', 'красные': '#d6455b', 'розовые': '#f2a0b3', 'белые': '#f4f1ea',
}

function Seed({ pheno, size = 30 }: { pheno: string; size?: number }) {
  const [color, shape] = pheno.split(', ')
  const fill = PHENO_COLOR[color] ?? '#ccc'
  const wrinkled = shape === 'морщинистые'
  const flower = ['красные', 'розовые', 'белые'].includes(color)
  return (
    <svg width={size} height={size} viewBox="-16 -16 32 32" aria-hidden>
      {flower ? (
        <g>
          {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-7" rx="5.5" ry="8" fill={fill} stroke="#00000033" transform={`rotate(${a})`} />)}
          <circle r="3.5" fill="#e9b949" />
        </g>
      ) : wrinkled ? (
        <path d="M-12 -2 Q-13 -11 -4 -12 Q2 -15 7 -10 Q14 -8 12 0 Q15 8 7 11 Q1 15 -5 12 Q-13 10 -11 3 Q-15 1 -12 -2 Z" fill={fill} stroke="#00000040" strokeWidth="1" />
      ) : (
        <circle r="12" fill={fill} stroke="#00000040" strokeWidth="1" />
      )}
      {!flower && <ellipse cx="-4" cy="-5" rx="3" ry="2" fill="#ffffff70" />}
    </svg>
  )
}

const RATIO_OPTIONS: Record<Mode, string[]> = {
  mono: ['все одинаковые', '3 : 1', '1 : 1', '1 : 2 : 1'],
  incomplete: ['все одинаковые', '3 : 1', '1 : 1', '1 : 2 : 1'],
  di: ['все одинаковые', '9 : 3 : 3 : 1', '1 : 1 : 1 : 1', '3 : 1', '3 : 3 : 1 : 1', '1 : 1'],
}

function ratioString(counts: number[]) {
  const c = counts.filter((x) => x > 0).sort((a, b) => b - a)
  if (c.length === 1) return 'все одинаковые'
  const g = c.reduce((a, b) => { while (b) [a, b] = [b, a % b]; return a })
  return c.map((x) => x / g).join(' : ')
}

export default function Punnett() {
  const [mode, setMode] = useState<Mode>('mono')
  const [p1, setP1] = useState('Aa')
  const [p2, setP2] = useState('Aa')
  const [p1b, setP1b] = useState('Bb')
  const [p2b, setP2b] = useState('Bb')
  const [guess, setGuess] = useState<string | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [sim, setSim] = useState<Record<string, number> | null>(null)
  const [selCell, setSelCell] = useState<[number, number] | null>(null)

  const G1 = mode === 'di' ? p1 + p1b : p1
  const G2 = mode === 'di' ? p2 + p2b : p2
  const g1 = gametes(G1)
  const g2 = gametes(G2)
  const grid = g1.map((a) => g2.map((b) => child(a, b)))
  const phenoCounts = useMemo(() => {
    const m: Record<string, number> = {}
    grid.flat().forEach((g) => { const p = phenotype(g, mode); m[p] = (m[p] ?? 0) + 1 })
    return m
  }, [grid, mode])
  const total = g1.length * g2.length
  const answer = ratioString(Object.values(phenoCounts))

  const reset = () => { setGuess(null); setRevealed(false); setSim(null); setSelCell(null) }

  const reveal = () => {
    setRevealed(true)
    if (guess === answer) actions.addXp(15)
  }

  const simulate = (n: number) => {
    const out: Record<string, number> = {}
    for (let i = 0; i < n; i++) {
      const a = g1[(Math.random() * g1.length) | 0]
      const b = g2[(Math.random() * g2.length) | 0]
      const p = phenotype(child(a, b), mode)
      out[p] = (out[p] ?? 0) + 1
    }
    setSim(out)
  }

  const genoSelect = (v: string, set: (s: string) => void, opts: readonly string[]) => (
    <Segmented value={v} onChange={(x) => { set(x); reset() }} options={opts.map((o) => ({ value: o, label: <span className="font-mono">{o}</span> }))} />
  )

  const phenos = Object.keys(phenoCounts)
  const simTotal = sim ? Object.values(sim).reduce((a, b) => a + b, 0) : 0

  return (
    <div className="grid gap-3" style={{ ['--accent' as string]: 'var(--ink-bio)' }}>
      <Segmented value={mode} onChange={(m) => { setMode(m); reset() }} options={[{ value: 'mono', label: 'Моногибридное' }, { value: 'di', label: 'Дигибридное' }, { value: 'incomplete', label: 'Неполное доминирование' }]} />

      <div className="grid gap-3 rounded-md border border-line bg-panel p-4 md:grid-cols-2">
        <div className="grid gap-2">
          <div className="ui text-sm font-semibold">Мать ♀</div>
          {genoSelect(p1, setP1, GENO)}
          {mode === 'di' && genoSelect(p1b, setP1b, GENO_B)}
        </div>
        <div className="grid gap-2">
          <div className="ui text-sm font-semibold">Отец ♂</div>
          {genoSelect(p2, setP2, GENO)}
          {mode === 'di' && genoSelect(p2b, setP2b, GENO_B)}
        </div>
        <div className="ui text-sm text-muted md:col-span-2">
          {mode === 'incomplete'
            ? 'Ночная красавица: A — красная окраска, a — белая. Гетерозигота Aa — розовая: ни один аллель не подавляет другой.'
            : mode === 'mono'
              ? 'Горох: A — жёлтые семена (доминантный), a — зелёные (рецессивный).'
              : 'Горох: A — жёлтые, a — зелёные; B — гладкие, b — морщинистые. Гены в разных хромосомах.'}
        </div>
      </div>

      <div className="rounded-md border border-line bg-panel p-4">
        <div className="ui mb-2 text-sm">Сначала спрогнозируйте: каким будет расщепление по фенотипу?</div>
        <div className="flex flex-wrap gap-1.5">
          {RATIO_OPTIONS[mode].map((r) => (
            <button key={r} disabled={revealed} className={`btn btn-sm font-mono ${guess === r ? 'btn-on' : ''}`} onClick={() => setGuess(r)}>{r}</button>
          ))}
          <button className="btn btn-primary btn-sm" disabled={!guess || revealed} onClick={reveal}>Показать решётку</button>
        </div>
        {revealed && (
          <div className={`ui pop mt-3 rounded border px-3 py-2 text-sm ${guess === answer ? 'border-good' : 'border-bad'}`}>
            {guess === answer ? 'Прогноз верный!' : `Ваш прогноз: ${guess}. На самом деле:`} расщепление <b className="font-mono">{answer}</b>.
          </div>
        )}
      </div>

      {revealed && (
        <div className="grid gap-3 md:grid-cols-[auto_1fr]">
          <div className="overflow-x-auto rounded-md border border-line bg-panel p-3">
            <table className="ui border-collapse text-sm">
              <thead>
                <tr>
                  <th className="p-1 text-xs text-muted">♀ \ ♂</th>
                  {g2.map((g, j) => <th key={j} className="p-2 font-mono">{g}</th>)}
                </tr>
              </thead>
              <tbody>
                {g1.map((ga, i) => (
                  <tr key={i}>
                    <th className="p-2 font-mono">{ga}</th>
                    {g2.map((_, j) => {
                      const c = grid[i][j]
                      const on = selCell?.[0] === i && selCell?.[1] === j
                      return (
                        <td key={j} className="p-0.5">
                          <button
                            onClick={() => setSelCell([i, j])}
                            className={`pop flex h-[68px] w-[68px] flex-col items-center justify-center gap-0.5 border ${on ? 'border-[var(--accent)]' : 'border-line'} bg-panel-2`}
                            style={{ animationDelay: `${(i * g2.length + j) * 40}ms` }}
                          >
                            <Seed pheno={phenotype(c, mode)} size={30} />
                            <span className="font-mono text-xs">{c}</span>
                          </button>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            {selCell && (
              <div className="ui mt-2 max-w-[340px] text-xs text-muted">
                Гамета ♀ <b className="font-mono text-fg">{g1[selCell[0]]}</b> + гамета ♂ <b className="font-mono text-fg">{g2[selCell[1]]}</b> → генотип <b className="font-mono text-fg">{grid[selCell[0]][selCell[1]]}</b>, фенотип: {phenotype(grid[selCell[0]][selCell[1]], mode)}.
              </div>
            )}
          </div>
          <div className="grid content-start gap-3 rounded-md border border-line bg-panel p-4">
            <div className="ui text-sm font-semibold">Фенотипы в решётке</div>
            {phenos.map((p) => (
              <div key={p} className="ui grid grid-cols-[30px_1fr_auto] items-center gap-2 text-sm">
                <Seed pheno={p} size={24} />
                <span>{p}</span>
                <span className="font-mono">{phenoCounts[p]}/{total}</span>
              </div>
            ))}
            <div className="mt-1 flex flex-wrap gap-2">
              <button className="btn btn-sm" onClick={() => simulate(100)}>Вырастить 100 потомков</button>
              <button className="btn btn-sm" onClick={() => simulate(1000)}>Вырастить 1000</button>
            </div>
            {sim && (
              <div className="grid gap-2">
                <div className="ui text-xs text-muted">Случайное скрещивание: {simTotal} потомков. Штрих — ожидаемое по решётке.</div>
                {phenos.map((p) => {
                  const got = sim[p] ?? 0
                  const exp = (phenoCounts[p] / total) * simTotal
                  const max = Math.max(...phenos.map((q) => Math.max(sim[q] ?? 0, (phenoCounts[q] / total) * simTotal)))
                  return (
                    <div key={p} className="ui grid grid-cols-[110px_1fr_48px] items-center gap-2 text-xs">
                      <span className="truncate">{p}</span>
                      <div className="relative h-5">
                        <div className="absolute left-0 top-0.5 h-4 rounded-r-[4px]" style={{ width: `${(got / max) * 100}%`, background: 'var(--accent)' }} />
                        <div className="absolute top-0 h-5 border-l-[1.5px] border-dashed border-[var(--c-muted)]" style={{ left: `${(exp / max) * 100}%` }} title={`ожидалось ${exp.toFixed(0)}`} />
                      </div>
                      <span className="text-right font-mono">{got}</span>
                    </div>
                  )
                })}
                <div className="ui text-xs text-muted">Чем больше потомков, тем ближе результат к теоретическому — это закон больших чисел, а не случайность.</div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
