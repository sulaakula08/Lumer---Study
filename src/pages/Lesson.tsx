import { Suspense, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { lessonById, LESSONS } from '../content/lessons'
import { subjectById } from '../content/subjects'
import { simById } from '../sims'
import { actions, useProgress } from '../lib/progress'
import { Rich } from '../components/Tex'
import { QuestionView, numOk, parseNum } from '../components/QuestionView'
import type { WorkedStep } from '../content/types'
import { Loading } from '../App'
import { videoForLesson, videoSeconds } from '../video'

const STEPS = ['Вопрос', 'Исследование', 'Теория', 'Пример', 'Сам', 'Проверка'] as const

export default function LessonPage() {
  const { id = '' } = useParams()
  const lesson = lessonById(id)
  const s = useProgress()
  const [step, setStep] = useState(0)
  const [expanded, setExpanded] = useState(false)

  useEffect(() => {
    if (lesson) actions.visit(lesson.id)
    setStep(0)
  }, [lesson])

  if (!lesson) return <div className="mx-auto max-w-xl px-4 py-24 text-center"><h1 className="text-3xl">Урок не найден</h1><Link to="/" className="btn mt-6">На главную</Link></div>

  const sub = subjectById(lesson.subject)!
  const sim = simById(lesson.sim)!
  const Sim = sim.C
  const ls = s.lessons[lesson.id]
  const video = videoForLesson(lesson.id)
  const sameSubject = LESSONS.filter((l) => l.subject === lesson.subject && l.id !== lesson.id)

  return (
    <div style={{ ['--accent' as string]: sub.color }}>
      <div className="border-b border-line">
        <div className="mx-auto max-w-[1440px] px-[max(3vw,16px)] py-5">
          <div className="ui flex flex-wrap items-center gap-2 text-sm text-muted">
            <Link to={`/s/${sub.id}`} className="hover:text-fg" style={{ color: sub.color }}>{sub.name}</Link>
            <span>/</span>
            <span>{lesson.grade} класс</span>
            {ls?.completed && <span className="chip">пройден · {Math.round(ls.best * 100)}%</span>}
          </div>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
            <h1 className="text-[clamp(28px,3.6vw,44px)]">{lesson.title}</h1>
            {video && (
              <Link to={`/v/${video.id}`} className="ui group flex items-center gap-3 rounded-full border border-line py-1.5 pl-1.5 pr-4 text-sm transition hover:border-[var(--accent)]">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-[var(--accent)] text-[var(--c-bg)] transition group-hover:scale-110">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z" /></svg>
                </span>
                <span><b>Видеоурок</b> <span className="text-muted">· {Math.max(1, Math.round(videoSeconds(video) / 60))} мин</span></span>
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1440px] gap-6 px-[max(3vw,16px)] py-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        {/* simulation */}
        <div className={expanded ? 'fixed inset-0 z-50 overflow-auto bg-bg p-4' : 'lg:sticky lg:top-20 lg:self-start'}>
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="ui text-sm text-muted">{sim.is3D ? '3D-модель' : 'Интерактивная модель'}: {sim.title}</div>
            <button className="btn btn-sm" onClick={() => setExpanded(!expanded)}>{expanded ? 'Свернуть' : 'Развернуть'}</button>
          </div>
          <Suspense fallback={<Loading />}>
            <Sim />
          </Suspense>
        </div>

        {/* guided steps */}
        <div className="min-w-0">
          <div className="ui sticky top-12 z-10 -mx-1 mb-4 flex gap-1 overflow-x-auto bg-bg px-1 py-2" role="tablist">
            {STEPS.map((t, i) => (
              <button
                key={t}
                role="tab"
                aria-selected={step === i}
                onClick={() => setStep(i)}
                className={`flex-none rounded px-3 py-2 text-sm transition ${step === i ? 'bg-[var(--accent)] text-[var(--c-bg)]' : 'text-muted hover:text-fg'}`}
              >
                {t}
              </button>
            ))}
          </div>

          {step === 0 && <Intro lesson={lesson} onNext={() => setStep(1)} />}
          {step === 1 && (
            <section>
              <h2 className="text-2xl">Исследуйте модель</h2>
              <p className="mt-2 text-muted">Отмечайте задания, которые выполнили. За каждое — 5 XP.</p>
              <ul className="mt-4 grid gap-2">
                {lesson.explore.map((e, i) => {
                  const done = ls?.explored.includes(i)
                  return (
                    <li key={i}>
                      <label className={`flex cursor-pointer gap-3 rounded border px-4 py-3 transition ${done ? 'border-[var(--accent)]' : 'border-line hover:border-[var(--c-fg)]'}`}>
                        <input type="checkbox" checked={!!done} onChange={() => actions.toggleExplore(lesson.id, i)} className="mt-1 h-4 w-4 accent-[var(--accent)]" />
                        <span className={done ? 'text-muted line-through decoration-1' : ''}>{e}</span>
                      </label>
                    </li>
                  )
                })}
              </ul>
              <Next onClick={() => setStep(2)} label="К теории" />
            </section>
          )}
          {step === 2 && (
            <section>
              <h2 className="text-2xl">Теория</h2>
              <div className="mt-4 grid gap-4 text-[16.5px] leading-relaxed">
                {lesson.theory.map((t, i) => <Rich key={i} text={t} />)}
              </div>
              <Next onClick={() => setStep(3)} label="К примеру" />
            </section>
          )}
          {step === 3 && (
            <section>
              <h2 className="text-2xl">{lesson.worked.title}</h2>
              <div className="mt-3 rounded border border-line bg-panel-2 px-4 py-3"><Rich text={lesson.worked.problem} /></div>
              <WorkedSteps steps={lesson.worked.steps} />
              <Next onClick={() => setStep(4)} label="Теперь сами" />
            </section>
          )}
          {step === 4 && (
            <section>
              <h2 className="text-2xl">{lesson.faded.title}</h2>
              <p className="mt-1 text-muted">Та же логика, но часть шагов — ваша.</p>
              <div className="mt-3 rounded border border-line bg-panel-2 px-4 py-3"><Rich text={lesson.faded.problem} /></div>
              <FadedSteps key={lesson.id} steps={lesson.faded.steps} />
              <Next onClick={() => setStep(5)} label="К проверке" />
            </section>
          )}
          {step === 5 && <Quiz key={lesson.id} lessonId={lesson.id} />}

          <div className="mt-12 border-t border-line pt-6">
            <div className="ui mb-2 text-sm text-muted">Другие уроки: {sub.name.toLowerCase()}</div>
            <div className="flex flex-wrap gap-2">
              {sameSubject.map((l) => <Link key={l.id} to={`/l/${l.id}`} className="btn btn-sm">{l.grade} кл. · {l.title}</Link>)}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function Next({ onClick, label }: { onClick: () => void; label: string }) {
  return <button className="btn btn-primary mt-6" onClick={onClick}>{label} →</button>
}

function Intro({ lesson, onNext }: { lesson: NonNullable<ReturnType<typeof lessonById>>; onNext: () => void }) {
  const [pick, setPick] = useState<number | null>(null)
  const [shown, setShown] = useState(false)
  return (
    <section>
      <Rich text={lesson.guiding} className="font-serif text-[26px] font-semibold leading-snug" />
      <p className="mt-3 text-muted">{lesson.summary}</p>
      <div className="mt-6 rounded-md border border-line p-4">
        <div className="ui mb-1 text-sm font-semibold">Сначала прогноз — до экспериментов</div>
        <Rich text={lesson.predict.prompt} className="mb-3" />
        <div className="grid gap-2 sm:grid-cols-2">
          {lesson.predict.options.map((o, i) => (
            <button
              key={i}
              disabled={shown}
              onClick={() => setPick(i)}
              className={`rounded border px-3 py-2.5 text-left text-[15px] transition ${
                shown && i === lesson.predict.correct ? 'border-good' : shown && pick === i ? 'border-bad' : pick === i ? 'border-[var(--accent)] bg-[color-mix(in_oklab,var(--accent)_10%,transparent)]' : 'border-line hover:border-[var(--c-fg)]'
              }`}
            >
              <Rich text={o} />
            </button>
          ))}
        </div>
        {!shown ? (
          <button className="btn btn-primary btn-sm mt-3" disabled={pick === null} onClick={() => { setShown(true); if (pick === lesson.predict.correct) actions.addXp(5) }}>Зафиксировать прогноз</button>
        ) : (
          <div className="pop mt-3 rounded border border-line bg-panel-2 px-3 py-2.5 text-[15px]">
            <div className="ui mb-1 text-sm font-semibold">{pick === lesson.predict.correct ? 'Прогноз верный.' : 'Интересная гипотеза — проверьте её на модели.'}</div>
            <Rich text={lesson.predict.reveal} />
          </div>
        )}
      </div>
      <Next onClick={onNext} label="Исследовать" />
    </section>
  )
}

function WorkedSteps({ steps }: { steps: WorkedStep[] }) {
  const [n, setN] = useState(1)
  return (
    <div className="mt-4">
      <ol className="grid gap-2">
        {steps.slice(0, n).map((st, i) => (
          <li key={i} className="pop flex gap-3">
            <span className="ui mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-full border border-line text-xs">{i + 1}</span>
            <Rich text={st.text} className="leading-relaxed" />
          </li>
        ))}
      </ol>
      {n < steps.length && <button className="btn btn-sm mt-3" onClick={() => setN(n + 1)}>Следующий шаг</button>}
    </div>
  )
}

function FadedSteps({ steps }: { steps: WorkedStep[] }) {
  const [vals, setVals] = useState<Record<number, string>>({})
  const [checked, setChecked] = useState<Record<number, boolean | undefined>>({})
  const [awarded, setAwarded] = useState(false)
  const blanks = steps.map((s, i) => (s.blank ? i : -1)).filter((i) => i >= 0)
  const allOk = blanks.every((i) => checked[i])
  useEffect(() => {
    if (allOk && !awarded && blanks.length) { actions.addXp(15); setAwarded(true) }
  }, [allOk, awarded, blanks.length])
  return (
    <ol className="mt-4 grid gap-3">
      {steps.map((st, i) => (
        <li key={i} className="flex gap-3">
          <span className="ui mt-1 flex h-6 w-6 flex-none items-center justify-center rounded-full border border-line text-xs">{i + 1}</span>
          <div className="min-w-0 flex-1">
            <Rich text={st.text} className="leading-relaxed" />
            {st.blank && (
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  inputMode="decimal"
                  value={vals[i] ?? ''}
                  onChange={(e) => { setVals({ ...vals, [i]: e.target.value }); setChecked({ ...checked, [i]: undefined }) }}
                  onKeyDown={(e) => { if (e.key === 'Enter') setChecked({ ...checked, [i]: numOk(parseNum(vals[i] ?? ''), st.blank!.answer, st.blank!.tol ?? 0.02) }) }}
                  className={`w-32 font-mono ${checked[i] === true ? '!border-good' : checked[i] === false ? '!border-bad' : ''}`}
                  aria-label={`Ответ к шагу ${i + 1}`}
                />
                {st.blank.unit && <span className="ui text-sm text-muted">{st.blank.unit}</span>}
                <button className="btn btn-sm" onClick={() => setChecked({ ...checked, [i]: numOk(parseNum(vals[i] ?? ''), st.blank!.answer, st.blank!.tol ?? 0.02) })}>Проверить</button>
                {checked[i] === true && <span className="ui text-sm text-good">Верно</span>}
                {checked[i] === false && (
                  <button className="ui text-sm text-bad underline underline-offset-2" onClick={() => setVals({ ...vals, [i]: String(+st.blank!.answer.toPrecision(4)).replace('.', ',') })}>
                    Неверно — показать ответ
                  </button>
                )}
              </div>
            )}
          </div>
        </li>
      ))}
      {allOk && blanks.length > 0 && <li className="pop ui rounded border border-good px-3 py-2 text-sm">Все пропуски заполнены верно, +15 XP.</li>}
    </ol>
  )
}

function Quiz({ lessonId }: { lessonId: string }) {
  const lesson = lessonById(lessonId)!
  const [results, setResults] = useState<Record<number, boolean>>({})
  const [round, setRound] = useState(0)
  const qs = useMemo(() => lesson.quiz, [lesson, round])
  const answered = Object.keys(results).length
  const right = Object.values(results).filter(Boolean).length
  const done = answered === qs.length

  useEffect(() => {
    if (done) actions.complete(lesson.id, right / qs.length)
  }, [done, right, qs.length, lesson.id])

  return (
    <section>
      <h2 className="text-2xl">Проверка</h2>
      <p className="mt-1 text-muted">Засчитывается первый ответ без подсказок. Ошибки попадут в раздел «Повторение».</p>
      <div className="mt-4 grid gap-3" key={round}>
        {qs.map((q, i) => (
          <QuestionView key={q.id} q={q} lesson={lesson.id} index={i} onDone={(ok) => setResults((r) => (i in r ? r : { ...r, [i]: ok }))} />
        ))}
      </div>
      {done && (
        <div className="pop mt-6 rounded-md border border-[var(--accent)] p-5">
          <div className="font-serif text-3xl font-semibold">{right} из {qs.length}</div>
          <p className="mt-1 text-muted">
            {right === qs.length ? 'Отлично — тема освоена. Закрепите её через пару дней в повторении.' : right >= qs.length * 0.6 ? 'Хорошо. Вопросы с ошибками вернутся в повторении.' : 'Вернитесь к модели и теории, затем попробуйте ещё раз.'}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="btn btn-sm" onClick={() => { setResults({}); setRound((r) => r + 1) }}>Пройти заново</button>
            <Link to="/practice" className="btn btn-sm">Ещё задачи</Link>
            <Link to="/review" className="btn btn-sm">Повторение</Link>
          </div>
        </div>
      )}
    </section>
  )
}
