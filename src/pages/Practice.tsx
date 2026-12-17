import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LESSONS } from '../content/lessons'
import { GRADES, SUBJECTS } from '../content/subjects'
import { practiceSet } from '../lib/questions'
import { QuestionView } from '../components/QuestionView'
import type { Grade, Question, SubjectId } from '../content/types'

export default function Practice() {
  const [subs, setSubs] = useState<SubjectId[]>(['physics', 'math', 'chemistry', 'biology'])
  const [grades, setGrades] = useState<Grade[]>([9, 10, 11])
  const [size, setSize] = useState(10)
  const [set, setSet] = useState<{ q: Question; lesson: string }[] | null>(null)
  const [results, setResults] = useState<Record<number, boolean>>({})
  const [round, setRound] = useState(0)

  const chosen = LESSONS.filter((l) => subs.includes(l.subject) && grades.includes(l.grade))
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])

  const start = () => {
    setSet(practiceSet(chosen.map((l) => l.id), size))
    setResults({})
    setRound((r) => r + 1)
  }

  const answered = Object.keys(results).length
  const right = Object.values(results).filter(Boolean).length

  return (
    <div className="mx-auto max-w-[900px] px-[max(4vw,16px)] py-10">
      <h1 className="text-[clamp(34px,4.6vw,52px)]">Практика</h1>
      <p className="mt-3 max-w-[60ch] text-[17px] text-muted">Смешанный набор задач. Числа в расчётных задачах каждый раз новые, поэтому ответ не запомнить — только понять.</p>

      <div className="ui mt-6 grid gap-4 rounded-md border border-line p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 w-20 text-sm text-muted">Предметы</span>
          {SUBJECTS.map((s) => (
            <button key={s.id} className={`btn btn-sm ${subs.includes(s.id) ? 'btn-on' : ''}`} style={{ ['--accent' as string]: s.color }} onClick={() => setSubs(toggle(subs, s.id))}>{s.name}</button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 w-20 text-sm text-muted">Классы</span>
          {GRADES.map((g) => <button key={g} className={`btn btn-sm ${grades.includes(g) ? 'btn-on' : ''}`} onClick={() => setGrades(toggle(grades, g))}>{g}</button>)}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 w-20 text-sm text-muted">Задач</span>
          {[5, 10, 20].map((n) => <button key={n} className={`btn btn-sm ${size === n ? 'btn-on' : ''}`} onClick={() => setSize(n)}>{n}</button>)}
          <button className="btn btn-primary ml-auto" disabled={!chosen.length} onClick={start}>{set ? 'Новый набор' : 'Начать'}</button>
        </div>
        <div className="text-sm text-muted">Темы в наборе: {chosen.length ? chosen.map((l) => l.title).join(' · ') : 'выберите хотя бы один предмет и класс'}</div>
      </div>

      {set && (
        <>
          <div className="ui sticky top-12 z-10 mt-6 flex items-center gap-3 bg-bg py-2 text-sm">
            <span>Отвечено {answered} из {set.length}</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-panel-2">
              <div className="h-full bg-[var(--c-fg)] transition-all" style={{ width: `${(answered / set.length) * 100}%` }} />
            </div>
            <span>Верно {right}</span>
          </div>
          <div className="mt-3 grid gap-3" key={round}>
            {set.map((it, i) => {
              const L = LESSONS.find((l) => l.id === it.lesson)!
              const sub = SUBJECTS.find((s) => s.id === L.subject)!
              return (
                <div key={i} style={{ ['--accent' as string]: sub.color }}>
                  <div className="ui mb-1 text-xs text-muted"><span style={{ color: sub.color }}>{sub.name}</span> · {L.grade} класс · <Link to={`/l/${L.id}`} className="underline underline-offset-2">{L.title}</Link></div>
                  <QuestionView q={it.q} lesson={it.lesson} index={i} onDone={(ok) => setResults((r) => (i in r ? r : { ...r, [i]: ok }))} />
                </div>
              )
            })}
          </div>
          {answered === set.length && (
            <div className="pop mt-6 rounded-md border border-[var(--c-fg)] p-5">
              <div className="font-serif text-3xl font-semibold">{right} из {set.length}</div>
              <p className="mt-1 text-muted">{right === set.length ? 'Без ошибок.' : 'Вопросы с ошибками уже в разделе «Повторение».'}</p>
              <button className="btn btn-primary mt-4" onClick={start}>Ещё набор</button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
