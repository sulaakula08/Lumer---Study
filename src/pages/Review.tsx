import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { dueCards, getState, useProgress } from '../lib/progress'
import { questionById } from '../lib/questions'
import { QuestionView } from '../components/QuestionView'
import { LESSONS } from '../content/lessons'
import { SUBJECTS } from '../content/subjects'
import { plural } from './Home'

export default function Review() {
  const s = useProgress()
  const [session, setSession] = useState(0)
  // snapshot the due list when a session starts, so answering doesn't reshuffle the page
  const items = useMemo(() => {
    void session
    return dueCards(getState())
      .sort((a, b) => b[1].wrong - a[1].wrong)
      .slice(0, 15)
      .map(([id]) => questionById(id))
      .filter((x): x is NonNullable<typeof x> => !!x)
  }, [session])
  const [done, setDone] = useState(0)
  const dueNow = dueCards(s).length
  const total = Object.keys(s.cards).length
  const nextDue = Object.values(s.cards).filter((c) => c.due > Date.now()).sort((a, b) => a.due - b.due)[0]

  return (
    <div className="mx-auto max-w-[900px] px-[max(4vw,16px)] py-10">
      <h1 className="text-[clamp(34px,4.6vw,52px)]">Повторение</h1>
      <p className="mt-3 max-w-[60ch] text-[17px] text-muted">
        Интервальное повторение: верно отвеченный вопрос вернётся через 1, 3, 7 дней и дальше; ошибка возвращает его сразу. Так знание переходит в долговременную память.
      </p>

      {items.length === 0 ? (
        <div className="mt-10 rounded-md border border-line p-8 text-center">
          <div className="font-serif text-2xl font-semibold">{total === 0 ? 'Пока нечего повторять' : 'На сегодня всё повторено'}</div>
          <p className="mt-2 text-muted">
            {total === 0
              ? 'Пройдите проверку в любом уроке — вопросы появятся здесь.'
              : nextDue
                ? `Следующий вопрос вернётся ${new Date(nextDue.due).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}.`
                : ''}
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <Link to="/practice" className="btn">Практика</Link>
            <Link to="/" className="btn">К урокам</Link>
          </div>
        </div>
      ) : (
        <>
          <div className="ui mt-6 text-sm text-muted">
            {items.length} {plural(items.length, 'вопрос', 'вопроса', 'вопросов')} в этой сессии · пройдено {done}
          </div>
          <div className="mt-3 grid gap-3" key={session}>
            {items.map((it, i) => {
              const L = LESSONS.find((l) => l.id === it.lesson)!
              const sub = SUBJECTS.find((x) => x.id === L.subject)!
              return (
                <div key={i} style={{ ['--accent' as string]: sub.color }}>
                  <div className="ui mb-1 text-xs text-muted"><span style={{ color: sub.color }}>{sub.name}</span> · {L.title}</div>
                  <QuestionView q={it.q} lesson={it.lesson} index={i} onDone={() => setDone((d) => d + 1)} />
                </div>
              )
            })}
          </div>
          {done >= items.length && (
            <div className="pop mt-6 rounded-md border border-[var(--c-fg)] p-5">
              <div className="font-serif text-2xl font-semibold">Сессия завершена</div>
              <p className="mt-1 text-muted">Сейчас к повторению: {dueNow}.</p>
              {dueNow > 0 && <button className="btn btn-primary mt-4" onClick={() => { setSession((x) => x + 1); setDone(0) }}>Следующая сессия</button>}
            </div>
          )}
        </>
      )}
    </div>
  )
}
