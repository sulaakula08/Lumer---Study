import { useMemo, useState } from 'react'
import type { Question } from '../content/types'
import { actions } from '../lib/progress'
import { Rich } from './Tex'

/* One interactive question: multiple choice, numeric or ordering.
   Up to 3 hints, then the full solution. Reports to the SRS store. */

export function parseNum(s: string) {
  const v = parseFloat(s.replace(',', '.').replace(/\s/g, ''))
  return isFinite(v) ? v : NaN
}

export const numOk = (v: number, ans: number, tol = 0.03) =>
  isFinite(v) && (ans === 0 ? Math.abs(v) < 1e-6 + tol : Math.abs(v - ans) / Math.abs(ans) <= tol)

function shuffle<T>(a: T[]) {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}

export function QuestionView({
  q,
  lesson,
  onDone,
  index,
}: {
  q: Question
  lesson: string
  onDone?: (right: boolean) => void
  index?: number
}) {
  const [choice, setChoice] = useState<number | null>(null)
  const [text, setText] = useState('')
  const [order, setOrder] = useState<string[]>(() => (q.kind === 'order' ? shuffle(q.items) : []))
  const [hints, setHints] = useState(0)
  const [result, setResult] = useState<null | boolean>(null)
  const [shake, setShake] = useState(false)
  const [showSol, setShowSol] = useState(false)
  const [tries, setTries] = useState(0)

  const canCheck = q.kind === 'mc' ? choice !== null : q.kind === 'numeric' ? text.trim() !== '' : true

  const check = () => {
    let right = false
    if (q.kind === 'mc') right = choice === q.correct
    else if (q.kind === 'numeric') right = numOk(parseNum(text), q.answer, q.tol ?? 0.03)
    else right = order.every((x, i) => x === q.items[i])

    // first attempt counts for spaced repetition
    if (tries === 0) actions.answer(q.id, lesson, right && hints === 0)
    setTries((t) => t + 1)
    if (right) {
      setResult(true)
      onDone?.(tries === 0 && hints === 0)
    } else {
      setResult(false)
      setShake(true)
      setTimeout(() => setShake(false), 450)
    }
  }

  const giveUp = () => {
    if (tries === 0) actions.answer(q.id, lesson, false)
    setShowSol(true)
    setResult(true)
    onDone?.(false)
  }

  const move = (i: number, d: -1 | 1) => {
    if (result) return
    const j = i + d
    if (j < 0 || j >= order.length) return
    const n = [...order]
    ;[n[i], n[j]] = [n[j], n[i]]
    setOrder(n)
  }

  const done = result === true

  const optLetters = useMemo(() => ['А', 'Б', 'В', 'Г', 'Д', 'Е'], [])

  return (
    <div className={`rounded-md border bg-panel p-4 transition ${shake ? 'shake border-bad' : done && !showSol ? 'border-good' : 'border-line'}`}>
      <div className="mb-3 flex gap-2">
        {index !== undefined && <span className="chip h-fit">{index + 1}</span>}
        <Rich text={q.prompt} className="text-[15px] leading-relaxed" />
      </div>

      {q.kind === 'mc' && (
        <div className="grid gap-2">
          {q.options.map((o, i) => {
            const isRight = done && i === q.correct
            const isWrongPick = result === false && choice === i
            return (
              <button
                key={i}
                disabled={done}
                onClick={() => { setChoice(i); setResult(null) }}
                className={`flex items-start gap-3 rounded border px-3 py-2.5 text-left text-sm transition ${
                  isRight ? 'border-good bg-[color-mix(in_oklab,var(--good)_14%,transparent)]'
                  : isWrongPick ? 'border-bad bg-[color-mix(in_oklab,var(--bad)_12%,transparent)]'
                  : choice === i ? 'border-[var(--accent)] bg-[color-mix(in_oklab,var(--accent)_12%,transparent)]'
                  : 'border-line bg-panel-2 hover:border-[color-mix(in_oklab,var(--accent)_60%,var(--c-border))]'
                }`}
              >
                <span className="mt-0.5 font-mono text-xs text-muted">{optLetters[i]}</span>
                <Rich text={o} />
              </button>
            )
          })}
        </div>
      )}

      {q.kind === 'numeric' && (
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            inputMode="decimal"
            value={text}
            disabled={done}
            onChange={(e) => { setText(e.target.value); setResult(null) }}
            onKeyDown={(e) => e.key === 'Enter' && canCheck && !done && check()}
            placeholder="Ответ"
            className="w-40 font-mono"
            aria-label="Числовой ответ"
          />
          {q.unit && <span className="text-sm text-muted">{q.unit}</span>}
          {done && !showSol && <span className="text-sm text-muted">Точный ответ: <b className="font-mono text-fg">{+q.answer.toPrecision(4)}</b></span>}
        </div>
      )}

      {q.kind === 'order' && (
        <ol className="grid gap-1.5">
          {order.map((it, i) => (
            <li key={it} className={`flex items-center gap-2 rounded border px-3 py-2 text-sm ${done ? 'border-good' : 'border-line bg-panel-2'}`}>
              <span className="w-5 font-mono text-xs text-muted">{i + 1}.</span>
              <span className="flex-1"><Rich text={it} /></span>
              {!done && (
                <span className="flex gap-1">
                  <button className="btn btn-sm px-2" onClick={() => move(i, -1)} aria-label="Выше" disabled={i === 0}>↑</button>
                  <button className="btn btn-sm px-2" onClick={() => move(i, 1)} aria-label="Ниже" disabled={i === order.length - 1}>↓</button>
                </span>
              )}
            </li>
          ))}
        </ol>
      )}

      {hints > 0 && !showSol && (
        <div className="mt-3 grid gap-1.5">
          {q.hints.slice(0, hints).map((h, i) => (
            <div key={i} className="pop rounded border border-dashed border-line bg-panel-2 px-3 py-2 text-sm">
              <span className="mr-1 text-xs font-semibold text-muted">Подсказка {i + 1}:</span>
              <Rich text={h} className="inline" />
            </div>
          ))}
        </div>
      )}

      {(showSol || (done && tries > 0)) && (
        <div className="pop mt-3 rounded border border-line bg-panel-2 px-3 py-2.5 text-sm">
          <div className="mb-1 text-xs font-semibold text-muted">{done && !showSol ? '✓ Верно! Разбор:' : 'Решение:'}</div>
          <Rich text={q.solution} className="leading-relaxed" />
        </div>
      )}

      {!done && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button className="btn btn-primary btn-sm" disabled={!canCheck} onClick={check}>Проверить</button>
          {hints < q.hints.length ? (
            <button className="btn btn-sm" onClick={() => setHints((h) => h + 1)}>Подсказка ({hints}/{q.hints.length})</button>
          ) : (
            <button className="btn btn-sm" onClick={giveUp}>Показать решение</button>
          )}
          {result === false && <span className="text-sm text-bad">Пока неверно — попробуйте ещё раз</span>}
        </div>
      )}
    </div>
  )
}
