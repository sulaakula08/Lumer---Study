import { useEffect, useState } from 'react'
import { Readout, Segmented, Slider } from '../../components/Controls'
import { LineChart } from '../../components/LineChart'
import { Tex } from '../../components/Tex'
import { actions } from '../../lib/progress'
import { fmtN } from './Quadratic'

/* Arithmetic and geometric progressions:
   Gauss's staircase trick, a geometric series filling a square,
   and a "continue the sequence" game. */

type Mode = 'arith' | 'geom' | 'game'

export default function Progressions() {
  const [mode, setMode] = useState<Mode>('arith')
  return (
    <div className="grid gap-3" style={{ ['--accent' as string]: 'var(--ink-math)' }}>
      <Segmented value={mode} onChange={setMode} options={[
        { value: 'arith', label: 'Арифметическая' },
        { value: 'geom', label: 'Геометрическая' },
        { value: 'game', label: 'Продолжи ряд' },
      ]} />
      {mode === 'arith' && <Arith />}
      {mode === 'geom' && <Geom />}
      {mode === 'game' && <Game />}
    </div>
  )
}

function Arith() {
  const [a1, setA1] = useState(2)
  const [d, setD] = useState(3)
  const [n, setN] = useState(8)
  const [gauss, setGauss] = useState(false)
  const terms = Array.from({ length: n }, (_, i) => a1 + i * d)
  const an = terms[n - 1]
  const S = ((a1 + an) * n) / 2
  const pos = d >= 0 && a1 > 0
  const max = Math.max(...terms.map(Math.abs), Math.abs(a1 + an)) || 1
  const W = 640, H = 300, bw = (W - 40) / n, sc = (H - 50) / (pos ? a1 + an : max * 2)

  return (
    <div className="grid gap-3 lg:grid-cols-[1.3fr_1fr]">
      <div className="rounded-md border border-line bg-panel p-3">
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full">
          {pos ? (
            <>
              {terms.map((t, i) => (
                <g key={'a' + i}>
                  <rect x={20 + i * bw + 2} width={bw - 4} y={H - 20 - t * sc} height={t * sc} fill="var(--s1)" rx="2"
                    style={{ transition: 'all .5s', animation: `grow .5s ${i * 0.05}s both`, transformOrigin: `0 ${H - 20}px` }} />
                  <text x={20 + i * bw + bw / 2} y={H - 26 - t * sc} textAnchor="middle" fontSize="12" fill="var(--c-fg)" fontFamily="IBM Plex Mono">{t}</text>
                </g>
              ))}
              {/* reversed copy, flipped, stacked on top */}
              {terms.map((_, i) => {
                const t2 = terms[n - 1 - i]
                const base = H - 20 - terms[i] * sc
                return (
                  <g key={'b' + i} style={{ transition: 'transform 1s cubic-bezier(.6,.05,.3,1), opacity .4s', transform: gauss ? 'translateY(0)' : `translateY(-${H}px)`, opacity: gauss ? 1 : 0 }}>
                    <rect x={20 + i * bw + 2} width={bw - 4} y={base - t2 * sc - 2} height={t2 * sc} fill="var(--s2)" rx="2" />
                    <text x={20 + i * bw + bw / 2} y={base - (t2 * sc) / 2 + 2} textAnchor="middle" fontSize="12" fill="var(--c-bg)" fontFamily="IBM Plex Mono">{t2}</text>
                  </g>
                )
              })}
              {gauss && (
                <g style={{ animation: 'fadein .5s 1s both' }}>
                  <rect x={20} y={H - 22 - (a1 + an) * sc - 2} width={n * bw} height={(a1 + an) * sc + 4} fill="none" stroke="var(--accent)" strokeWidth="2" strokeDasharray="6 4" />
                  <text x={W - 16} y={H - 26 - (a1 + an) * sc} textAnchor="end" fontSize="13" fill="var(--accent)" fontFamily="IBM Plex Mono">высота a₁ + aₙ = {a1 + an}</text>
                </g>
              )}
            </>
          ) : (
            <>
              <line x1={10} x2={W - 10} y1={H / 2} y2={H / 2} stroke="var(--c-muted)" />
              {terms.map((t, i) => (
                <g key={i}>
                  <rect x={20 + i * bw + 2} width={bw - 4} y={t >= 0 ? H / 2 - t * sc : H / 2} height={Math.abs(t) * sc} fill={t >= 0 ? 'var(--s1)' : 'var(--s4)'} rx="2" style={{ transition: 'all .5s' }} />
                  <text x={20 + i * bw + bw / 2} y={t >= 0 ? H / 2 - t * sc - 6 : H / 2 - t * sc + 14} textAnchor="middle" fontSize="12" fill="var(--c-fg)" fontFamily="IBM Plex Mono">{t}</text>
                </g>
              ))}
            </>
          )}
          <style>{'@keyframes grow{from{transform:scaleY(0)}to{transform:scaleY(1)}} @keyframes fadein{from{opacity:0}to{opacity:1}}'}</style>
        </svg>
        <div className="flex flex-wrap items-center gap-2 px-1 pt-2">
          <button className="btn btn-sm btn-primary" disabled={!pos} onClick={() => setGauss((g) => !g)}>{gauss ? 'Убрать копию' : 'Трюк Гаусса: приложить копию наоборот'}</button>
          {!pos && <span className="text-sm text-muted">Трюк нагляден для положительных членов: возьмите a₁ &gt; 0 и d ≥ 0.</span>}
        </div>
      </div>
      <div className="grid content-start gap-3">
        <div className="grid gap-4 rounded-md border border-line bg-panel p-4">
          <Slider label="a₁ — первый член" value={a1} min={-10} max={10} onChange={setA1} />
          <Slider label="d — разность" value={d} min={-4} max={5} onChange={setD} />
          <Slider label="n — число членов" value={n} min={2} max={14} onChange={setN} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Readout label="aₙ" value={an} />
          <Readout label="Sₙ" value={S} />
        </div>
        <div className="grid gap-2 rounded-md border border-line bg-panel p-4 text-[16px]">
          <Tex block tex={`a_n = a_1 + (n-1)d = ${a1} + ${n - 1}\\cdot ${d < 0 ? `(${d})` : d} = ${an}`} />
          <Tex block tex={`S_n = \\frac{a_1 + a_n}{2}\\cdot n = \\frac{${a1} + ${an < 0 ? `(${an})` : an}}{2}\\cdot ${n} = ${fmtN(S)}`} />
          <div className="text-sm text-muted">Две одинаковые «лесенки», сложенные наоборот, дают прямоугольник {n} × {a1 + an}. Сумма — его половина. Так, по легенде, маленький Гаусс сложил числа от 1 до 100 за минуту: 101 · 50 = 5050.</div>
        </div>
      </div>
    </div>
  )
}

function Geom() {
  const [b1, setB1] = useState(1)
  const [q, setQ] = useState(0.5)
  const [n, setN] = useState(6)
  const terms = Array.from({ length: n }, (_, i) => b1 * q ** i)
  const Sn = q === 1 ? b1 * n : (b1 * (1 - q ** n)) / (1 - q)
  const conv = Math.abs(q) < 1
  const Sinf = conv ? b1 / (1 - q) : NaN
  const partial = Array.from({ length: Math.max(n, 12) }, (_, i) => [i + 1, q === 1 ? b1 * (i + 1) : (b1 * (1 - q ** (i + 1))) / (1 - q)] as [number, number])

  // square filling picture for q = 1/2: halves alternately split
  const rects: { x: number; y: number; w: number; h: number }[] = []
  {
    let x = 0, y = 0, w = 1, h = 1
    for (let i = 0; i < n; i++) {
      if (i % 2 === 0) { rects.push({ x, y, w: w / 2, h }); x += w / 2; w /= 2 } else { rects.push({ x, y, w, h: h / 2 }); y += h / 2; h /= 2 }
    }
  }

  return (
    <div className="grid gap-3 lg:grid-cols-[1fr_1.2fr]">
      <div className="grid content-start gap-3">
        <div className="rounded-md border border-line bg-panel p-3">
          {Math.abs(q - 0.5) < 1e-9 && b1 > 0 ? (
            <>
              <svg viewBox="0 0 300 300" className="mx-auto block w-full max-w-[340px]">
                <rect x={0} y={0} width={300} height={300} fill="none" stroke="var(--c-fg)" strokeWidth="1.5" />
                {rects.map((r, i) => (
                  <g key={i} style={{ animation: `fadein .4s ${i * 0.18}s both` }}>
                    <rect x={r.x * 300 + 1.5} y={r.y * 300 + 1.5} width={r.w * 300 - 3} height={r.h * 300 - 3} fill={`var(--s${(i % 6) + 1})`} opacity=".85" />
                    {r.w * 300 > 34 && r.h * 300 > 22 && <text x={(r.x + r.w / 2) * 300} y={(r.y + r.h / 2) * 300 + 5} textAnchor="middle" fontSize="14" fill="var(--c-bg)" fontFamily="IBM Plex Mono">1/{2 ** (i + 1)}</text>}
                  </g>
                ))}
                <style>{'@keyframes fadein{from{opacity:0}to{opacity:1}}'}</style>
              </svg>
              <div className="pt-2 text-center text-sm text-muted">Квадрат площади 1 = ½ + ¼ + ⅛ + … — каждая следующая часть вдвое меньше. Свободного места становится всё меньше, но квадрат никогда не переполняется.</div>
            </>
          ) : (
            <div className="grid gap-1">
              {terms.map((t, i) => (
                <div key={i} className="ui flex items-center gap-2 text-sm">
                  <span className="w-8 text-right font-mono text-muted">b{i + 1}</span>
                  <div className="h-5 rounded-sm" style={{ width: `${Math.min(100, (Math.abs(t) / Math.max(...terms.map(Math.abs))) * 100)}%`, background: t >= 0 ? 'var(--s1)' : 'var(--s4)', transition: 'width .5s' }} />
                  <span className="font-mono">{fmtN(t, 3).replace('{,}', ',')}</span>
                </div>
              ))}
              <div className="pt-1 text-xs text-muted">Нажмите «q = ½», чтобы увидеть, как ряд заполняет квадрат.</div>
            </div>
          )}
        </div>
        <div className="grid gap-4 rounded-md border border-line bg-panel p-4">
          <Slider label="b₁ — первый член" value={b1} min={-4} max={8} step={1} onChange={(v) => setB1(v || 1)} />
          <Slider label="q — знаменатель" value={q} min={-2} max={2} step={0.1} onChange={(v) => setQ(Math.abs(v) < 0.05 ? 0.1 : +v.toFixed(1))} />
          <Slider label="n" value={n} min={1} max={12} onChange={setN} />
          <div className="flex flex-wrap gap-1">
            {[0.5, -0.5, 0.3, 1.5, 2].map((v) => <button key={v} className="btn btn-sm" onClick={() => { setQ(v); setB1(1) }}>q = {String(v).replace('.', ',').replace('-', '−')}</button>)}
          </div>
        </div>
      </div>
      <div className="grid content-start gap-3">
        <div className="rounded-md border border-line bg-panel p-3">
          <LineChart
            title="Частичные суммы Sₙ"
            series={[{ name: 'Sₙ', color: 'var(--accent)', points: partial }]}
            xLabel="n" yLabel="Sₙ" height={240}
            refY={conv ? [{ y: Sinf, label: `S = ${Sinf.toFixed(3).replace('.', ',')}` }] : []}
            cursorX={n}
          />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Readout label="bₙ" value={fmtN(terms[n - 1], 4).replace('{,}', ',')} />
          <Readout label="Sₙ" value={fmtN(Sn, 4).replace('{,}', ',')} />
          <Readout label="S∞" value={conv ? fmtN(Sinf, 4).replace('{,}', ',') : 'нет'} hint="сумма бесконечно убывающей прогрессии" />
        </div>
        <div className="grid gap-2 rounded-md border border-line bg-panel p-4 text-[16px]">
          <Tex block tex={`b_n = b_1 q^{n-1},\\qquad S_n = \\frac{b_1(1 - q^n)}{1 - q}`} />
          {conv ? <Tex block tex={`|q| < 1:\\quad S = \\frac{b_1}{1 - q} = \\frac{${b1}}{1 ${q < 0 ? '+' : '-'} ${fmtN(Math.abs(q))}} = ${fmtN(Sinf, 3)}`} />
            : <div className="text-sm text-muted">При |q| ≥ 1 члены не убывают, и сумма растёт без предела (или колеблется) — бесконечной суммы нет.</div>}
        </div>
      </div>
    </div>
  )
}

function mkSeq() {
  const r = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1))
  const kind = r(0, 3)
  if (kind === 0) { const a = r(-10, 15), d = [r(-6, -1), r(1, 9)][r(0, 1)]; return { s: [0, 1, 2, 3].map((i) => a + i * d), next: a + 4 * d, why: `арифметическая, d = ${d}` } }
  if (kind === 1) { const b = r(1, 5) * (r(0, 3) ? 1 : -1), q = [2, 3, -2, 4][r(0, 3)]; return { s: [0, 1, 2, 3].map((i) => b * q ** i), next: b * q ** 4, why: `геометрическая, q = ${q}` } }
  if (kind === 2) { const b = [16, 32, 48, 64, 81, 243][r(0, 5)], q = b % 3 === 0 && b % 2 !== 0 ? 1 / 3 : 0.5; return { s: [0, 1, 2, 3].map((i) => b * q ** i), next: b * q ** 4, why: `геометрическая, q = ${q === 0.5 ? '1/2' : '1/3'}` } }
  const a = r(1, 5); return { s: [0, 1, 2, 3].map((i) => (a + i) ** 2), next: (a + 4) ** 2, why: 'квадраты подряд идущих чисел (не прогрессия!)' }
}

function Game() {
  const [t, setT] = useState(mkSeq)
  const [v, setV] = useState('')
  const [res, setRes] = useState<null | boolean>(null)
  const [streak, setStreak] = useState(0)
  useEffect(() => { setV(''); setRes(null) }, [t])
  const check = () => {
    const ok = Math.abs(parseFloat(v.replace(',', '.')) - t.next) < 1e-6
    setRes(ok)
    if (ok) { setStreak((s) => s + 1); actions.addXp(5) } else setStreak(0)
  }
  return (
    <div className={`grid gap-4 rounded-md border bg-panel p-6 ${res === true ? 'border-good' : res === false ? 'border-bad' : 'border-line'}`}>
      <div className="flex items-center justify-between"><span className="text-muted">Какое число следующее?</span><span className="chip">Серия: {streak}</span></div>
      <div className="flex flex-wrap items-center gap-3 font-mono text-3xl">
        {t.s.map((x, i) => <span key={i} className="rounded border border-line bg-panel-2 px-3 py-2" style={{ animation: `fadein .3s ${i * 0.12}s both` }}>{fmtN(x, 3).replace('{,}', ',')}</span>)}
        <input autoFocus className="w-28 rounded border-2 border-[var(--accent)] bg-panel-2 px-3 py-2 text-fg" value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (res === null ? check() : setT(mkSeq()))} placeholder="?" />
      </div>
      <style>{'@keyframes fadein{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}'}</style>
      <div className="flex gap-2">
        <button className="btn btn-primary" onClick={check}>Проверить</button>
        <button className="btn" onClick={() => setT(mkSeq())}>Следующий ряд</button>
      </div>
      {res !== null && <div className={res ? 'text-good' : 'text-bad'}>{res ? 'Верно! +5 XP. ' : `Следующее: ${fmtN(t.next, 3).replace('{,}', ',')}. `}Это {t.why}.</div>}
    </div>
  )
}
