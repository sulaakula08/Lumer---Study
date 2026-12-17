import { useEffect, useMemo, useRef, useState } from 'react'
import { Readout, Segmented, Slider } from '../../components/Controls'
import { LineChart } from '../../components/LineChart'
import { Tex } from '../../components/Tex'

/* Probability & statistics: Galton board (binomial distribution),
   law of large numbers, and combinatorics with explicit listings. */

type Mode = 'galton' | 'lln' | 'comb'

export default function Probability() {
  const [mode, setMode] = useState<Mode>('galton')
  return (
    <div className="grid gap-3" style={{ ['--accent' as string]: 'var(--ink-math)' }}>
      <Segmented value={mode} onChange={setMode} options={[
        { value: 'galton', label: 'Доска Гальтона' },
        { value: 'lln', label: 'Закон больших чисел' },
        { value: 'comb', label: 'Комбинаторика' },
      ]} />
      {mode === 'galton' && <Galton />}
      {mode === 'lln' && <LLN />}
      {mode === 'comb' && <Comb />}
    </div>
  )
}

export const C = (n: number, k: number) => {
  if (k < 0 || k > n) return 0
  let r = 1
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i
  return Math.round(r)
}
const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1))

interface Ball { row: number; k: number; t: number; x: number; y: number; dir: number }


function cssVar(name: string, el: HTMLElement) {
  return getComputedStyle(el).getPropertyValue(name).trim() || '#888'
}

function Galton() {
  const [rows, setRows] = useState(10)
  const [p, setP] = useState(0.5)
  const [rate, setRate] = useState(12)
  const [running, setRunning] = useState(true)
  const [bins, setBins] = useState<number[]>(() => Array(11).fill(0))
  const cv = useRef<HTMLCanvasElement>(null)
  const balls = useRef<Ball[]>([])
  const binsRef = useRef<number[]>(Array(11).fill(0))
  const params = useRef({ rows, p, rate, running })
  params.current = { rows, p, rate, running }

  useEffect(() => {
    binsRef.current = Array(rows + 1).fill(0)
    balls.current = []
    setBins([...binsRef.current])
  }, [rows, p])

  useEffect(() => {
    const c = cv.current!
    const ctx = c.getContext('2d')!
    let raf = 0, last = performance.now(), acc = 0, frame = 0
    const W = 640, H = 460
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    c.width = W * dpr; c.height = H * dpr
    ctx.scale(dpr, dpr)
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const { rows: R, p: P, rate: RT, running: run } = params.current
      const top = 30, pegH = 250 / R, gap = Math.min(40, (W - 60) / (R + 1))
      const cx = W / 2
      if (run) {
        acc += dt * RT
        while (acc >= 1) { acc -= 1; balls.current.push({ row: 0, k: 0, t: 0, x: cx, y: top - 14, dir: Math.random() < P ? 1 : 0 }) }
      }
      for (const b of balls.current) {
        b.t += dt * 7
        while (b.t >= 1 && b.row < R) {
          b.t -= 1
          b.k += b.dir
          b.row++
          b.dir = Math.random() < P ? 1 : 0
        }
        if (b.row < R) {
          const xa = cx + (b.k - b.row / 2) * gap
          const xb = cx + (b.k + b.dir - (b.row + 1) / 2) * gap
          const e = b.t * b.t * (3 - 2 * b.t)
          b.x = xa + (xb - xa) * e
          b.y = top + (b.row + b.t) * pegH + pegH * 0.5 - 7 - Math.sin(b.t * Math.PI) * 6
        }
      }
      const landed = balls.current.filter((b) => b.row >= R)
      if (landed.length) {
        for (const b of landed) binsRef.current[b.k] = (binsRef.current[b.k] || 0) + 1
        balls.current = balls.current.filter((b) => b.row < R)
        if (frame++ % 3 === 0) setBins([...binsRef.current])
      }

      // draw
      ctx.clearRect(0, 0, W, H)
      const fg = cssVar('--c-fg', c), muted = cssVar('--c-muted', c), acc1 = cssVar('--ink-math', c), s2 = cssVar('--s2', c)
      ctx.fillStyle = muted
      for (let r = 0; r < R; r++) for (let i = 0; i <= r; i++) {
        ctx.beginPath(); ctx.arc(cx + (i - r / 2) * gap, top + r * pegH + pegH * 0.5, 2.6, 0, Math.PI * 2); ctx.fill()
      }
      // bins
      const binTop = top + R * pegH + 14, binBottom = H - 10
      const tot = binsRef.current.reduce((a, b) => a + b, 0) || 1
      const maxPk = Math.max(...binsRef.current.map((_, k) => C(R, k) * P ** k * (1 - P) ** (R - k)))
      const maxCount = Math.max(1, ...binsRef.current)
      const scale = (binBottom - binTop) / Math.max(maxCount, maxPk * tot * 1.05)
      for (let k = 0; k <= R; k++) {
        const x = cx + (k - R / 2) * gap
        ctx.strokeStyle = muted; ctx.globalAlpha = 0.35
        ctx.beginPath(); ctx.moveTo(x - gap / 2, binTop); ctx.lineTo(x - gap / 2, binBottom); ctx.stroke()
        ctx.globalAlpha = 1
        const h = binsRef.current[k] * scale
        ctx.fillStyle = acc1
        ctx.fillRect(x - gap / 2 + 3, binBottom - h, gap - 6, h)
      }
      // theoretical curve
      ctx.strokeStyle = s2; ctx.lineWidth = 2; ctx.beginPath()
      for (let k = 0; k <= R; k++) {
        const x = cx + (k - R / 2) * gap
        const y = binBottom - C(R, k) * P ** k * (1 - P) ** (R - k) * tot * scale
        if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
      }
      ctx.stroke(); ctx.lineWidth = 1
      for (const b of balls.current) {
        ctx.fillStyle = fg
        ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill()
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])

  const tot = bins.reduce((a, b) => a + b, 0)
  const mean = tot ? bins.reduce((a, b, k) => a + b * k, 0) / tot : 0
  return (
    <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
      <div className="rounded-md border border-line bg-panel p-2">
        <canvas ref={cv} className="block w-full" style={{ aspectRatio: '640 / 460' }} />
      </div>
      <div className="grid content-start gap-3">
        <div className="grid gap-4 rounded-md border border-line bg-panel p-4">
          <Slider label="рядов гвоздиков n" value={rows} min={3} max={14} onChange={setRows} />
          <Slider label="вероятность отскока вправо p" value={p} min={0.1} max={0.9} step={0.05} onChange={setP} />
          <Slider label="шариков в секунду" value={rate} min={1} max={60} onChange={setRate} />
          <div className="flex gap-2">
            <button className="btn btn-sm btn-primary" onClick={() => setRunning((r) => !r)}>{running ? 'Пауза' : 'Сыпать шарики'}</button>
            <button className="btn btn-sm" onClick={() => { binsRef.current = Array(rows + 1).fill(0); setBins([...binsRef.current]) }}>Очистить</button>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Readout label="шариков" value={tot} />
          <Readout label="среднее" value={mean.toFixed(2).replace('.', ',')} />
          <Readout label="теория np" value={(rows * p).toFixed(2).replace('.', ',')} />
        </div>
        <div className="grid gap-2 rounded-md border border-line bg-panel p-4 text-[15px]">
          <div>На каждом гвоздике шарик отскакивает вправо с вероятностью p. Чтобы попасть в лунку k, нужно ровно k отскоков вправо из n — это <b>схема Бернулли</b>:</div>
          <Tex block tex={`P(k) = C_n^k\\, p^k (1-p)^{n-k}`} />
          <div className="text-sm text-muted">Линия — теоретическое распределение, столбики — опыт. Чем больше шариков, тем точнее совпадение.</div>
        </div>
      </div>
    </div>
  )
}

function LLN() {
  const [kind, setKind] = useState<'coin' | 'die'>('coin')
  const [data, setData] = useState<number[]>([])
  const [last, setLast] = useState<number[]>([])
  const p = kind === 'coin' ? 0.5 : 1 / 6
  const hit = (v: number) => (kind === 'coin' ? v === 1 : v === 6)
  const roll = (n: number) => {
    const add = Array.from({ length: n }, () => (kind === 'coin' ? (Math.random() < 0.5 ? 1 : 0) : 1 + Math.floor(Math.random() * 6)))
    setData((d) => [...d, ...add].slice(0, 20000))
    setLast(add.slice(-12))
  }
  useEffect(() => { setData([]); setLast([]) }, [kind])
  const series = useMemo(() => {
    const pts: [number, number][] = []
    let h = 0
    const step = Math.max(1, Math.floor(data.length / 400))
    data.forEach((v, i) => { if (hit(v)) h++; if (i % step === 0 || i === data.length - 1) pts.push([i + 1, h / (i + 1)]) })
    return pts
  }, [data]) // eslint-disable-line react-hooks/exhaustive-deps
  const hits = data.filter(hit).length
  return (
    <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
      <div className="rounded-md border border-line bg-panel p-3">
        <LineChart title={kind === 'coin' ? 'Частота выпадения орла' : 'Частота выпадения шестёрки'} series={[{ name: 'частота', color: 'var(--accent)', points: series.length ? series : [[0, 0]] }]}
          xLabel="число бросков" yLabel="частота" height={320} yDomain={[0, kind === 'coin' ? 1 : 0.5]} refY={[{ y: p, label: `p = ${kind === 'coin' ? '0,5' : '1/6'}` }]} />
      </div>
      <div className="grid content-start gap-3">
        <div className="grid gap-3 rounded-md border border-line bg-panel p-4">
          <Segmented value={kind} onChange={setKind} options={[{ value: 'coin', label: 'Монета' }, { value: 'die', label: 'Кубик' }]} />
          <div className="flex flex-wrap gap-2">
            {[1, 10, 100, 1000, 5000].map((n) => <button key={n} className="btn btn-sm" onClick={() => roll(n)}>+{n}</button>)}
            <button className="btn btn-sm" onClick={() => setData([])}>Сброс</button>
          </div>
          <div className="flex min-h-10 flex-wrap gap-1">
            {last.map((v, i) => (
              <span key={data.length + i} className={`grid h-9 w-9 place-items-center rounded border font-mono text-sm ${hit(v) ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-line text-muted'}`} style={{ animation: `pop .3s ${i * 0.03}s both` }}>
                {kind === 'coin' ? (v ? 'О' : 'Р') : v}
              </span>
            ))}
          </div>
          <style>{'@keyframes pop{from{transform:scale(.3) rotate(-90deg);opacity:0}to{transform:none;opacity:1}}'}</style>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Readout label="бросков" value={data.length} />
          <Readout label="успехов" value={hits} />
          <Readout label="частота" value={data.length ? (hits / data.length).toFixed(3).replace('.', ',') : '—'} />
        </div>
        <div className="rounded-md border border-line bg-panel p-4 text-[15px]">
          Классическая вероятность <Tex tex={`P = \\frac{m}{n} = ${kind === 'coin' ? '\\frac12' : '\\frac16'}`} />. Частота в коротких сериях скачет, но при росте числа испытаний приближается к вероятности — это <b>закон больших чисел</b>.
        </div>
      </div>
    </div>
  )
}

function Comb() {
  const [kind, setKind] = useState<'P' | 'A' | 'C'>('A')
  const [n, setN] = useState(5)
  const [k, setK] = useState(3)
  const letters = 'АБВГДЕЖЗ'.slice(0, n).split('')
  const kk = kind === 'P' ? n : Math.min(k, n)
  const list = useMemo(() => {
    const out: string[] = []
    const rec = (cur: string[], used: boolean[], start: number) => {
      if (out.length > 400) return
      if (cur.length === kk) { out.push(cur.join('')); return }
      for (let i = kind === 'C' ? start : 0; i < n; i++) if (!used[i]) { used[i] = true; cur.push(letters[i]); rec(cur, used, i + 1); cur.pop(); used[i] = false }
    }
    rec([], Array(n).fill(false), 0)
    return out
  }, [kind, n, kk]) // eslint-disable-line react-hooks/exhaustive-deps
  const total = kind === 'P' ? fact(n) : kind === 'A' ? fact(n) / fact(n - kk) : C(n, kk)
  const tex = kind === 'P' ? `P_{${n}} = ${n}! = ${total}` : kind === 'A' ? `A_{${n}}^{${kk}} = \\frac{${n}!}{(${n}-${kk})!} = ${total}` : `C_{${n}}^{${kk}} = \\frac{${n}!}{${kk}!\\,(${n}-${kk})!} = ${total}`
  return (
    <div className="grid gap-3 lg:grid-cols-[1fr_1.3fr]">
      <div className="grid content-start gap-3">
        <div className="grid gap-4 rounded-md border border-line bg-panel p-4">
          <Segmented value={kind} onChange={setKind} options={[{ value: 'P', label: 'Перестановки' }, { value: 'A', label: 'Размещения' }, { value: 'C', label: 'Сочетания' }]} />
          <Slider label="n — сколько всего элементов" value={n} min={2} max={8} onChange={(v) => { setN(v); if (k > v) setK(v) }} />
          {kind !== 'P' && <Slider label="k — сколько выбираем" value={k} min={1} max={n} onChange={setK} />}
        </div>
        <div className="rounded-md border border-line bg-panel p-4 text-xl"><Tex tex={tex} block /></div>
        <div className="rounded-md border border-line bg-panel p-4 text-[15px]">
          {kind === 'P' && 'Перестановки — сколькими способами можно расставить все n элементов по порядку.'}
          {kind === 'A' && 'Размещения — выбираем k элементов, и порядок важен (АБ и БА — разные). Пример: первое, второе и третье место в забеге.'}
          {kind === 'C' && 'Сочетания — выбираем k элементов, порядок не важен (АБ и БА — одно и то же). Пример: выбрать 3 дежурных из класса.'}
          {kind === 'C' && <div className="mt-2 text-sm text-muted">Каждое сочетание из {kk} элементов можно упорядочить {fact(kk)} способами — поэтому <Tex tex={`C_n^k = A_n^k / k!`} />.</div>}
        </div>
      </div>
      <div className="rounded-md border border-line bg-panel p-4">
        <div className="ui mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Все варианты {total > list.length ? `(показаны первые ${list.length} из ${total})` : `(${total})`}</div>
        <div className="flex max-h-[420px] flex-wrap gap-1 overflow-auto">
          {list.map((w, i) => (
            <span key={w} className="rounded border border-line bg-panel-2 px-1.5 py-0.5 font-mono text-sm" style={{ animation: `fadein .25s ${Math.min(i, 80) * 0.012}s both` }}>{w}</span>
          ))}
        </div>
        <style>{'@keyframes fadein{from{opacity:0}to{opacity:1}}'}</style>
      </div>
    </div>
  )
}
