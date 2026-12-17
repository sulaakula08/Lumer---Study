import { Link, useParams } from 'react-router-dom'
import { useState } from 'react'
import { GRADES, SUBJECTS, SYLLABUS, subjectById } from '../content/subjects'
import { lessonById } from '../content/lessons'
import { simById } from '../sims'
import { mastery, masteryLabel, useProgress } from '../lib/progress'
import type { Grade } from '../content/types'
import { MasteryDot } from './Home'
import { videosFor } from '../video'
import { VideoCard } from './Video'

export default function SubjectPage() {
  const { subject = 'physics' } = useParams()
  const sub = subjectById(subject) ?? SUBJECTS[0]
  const s = useProgress()
  const [grade, setGrade] = useState<Grade | 'all'>('all')
  const grades = grade === 'all' ? GRADES : [grade]

  return (
    <div style={{ ['--accent' as string]: sub.color }}>
      <section className="border-b border-line">
        <div className="mx-auto max-w-[1240px] px-[max(4vw,16px)] py-10">
          <h1 className="text-[clamp(36px,5vw,52px)]" style={{ color: sub.color }}>{sub.name}</h1>
          <p className="mt-3 max-w-[56ch] text-[17px] text-muted">{sub.tagline}</p>
          <div className="ui mt-6 flex flex-wrap gap-1.5" role="tablist">
            {(['all', ...GRADES] as const).map((g) => (
              <button key={g} role="tab" aria-selected={grade === g} className={`btn btn-sm ${grade === g ? 'btn-on' : ''}`} onClick={() => setGrade(g)}>
                {g === 'all' ? 'Все классы' : `${g} класс`}
              </button>
            ))}
          </div>
        </div>
      </section>

      {videosFor(sub.id).length > 0 && (
        <section className="border-b border-line">
          <div className="mx-auto max-w-[1240px] px-[max(4vw,16px)] py-8">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-[28px]">Видеоуроки</h2>
              <span className="ui text-sm text-muted">анимация · озвучка · субтитры</span>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {videosFor(sub.id).filter((v) => grade === 'all' || v.grade === grade).map((v) => <VideoCard key={v.id} id={v.id} />)}
            </div>
          </div>
        </section>
      )}

      <div className="mx-auto grid max-w-[1240px] gap-12 px-[max(4vw,16px)] py-10">
        {grades.map((g) => {
          const topics = SYLLABUS[sub.id][g]
          const main = topics.find((t) => t.lesson)
          const L = main?.lesson ? lessonById(main.lesson) : undefined
          return (
            <section key={g} className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
              <div>
                <h2 className="text-[32px]">{g} класс</h2>
                {L && (
                  <Link to={`/l/${L.id}`} className="group mt-4 block rounded-md border border-line p-5 transition hover:border-[var(--c-fg)]">
                    <div className="ui flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span className="chip">Интерактивный урок</span>
                      {L.is3D && <span className="chip">3D</span>}
                      <span>{L.minutes} мин</span>
                      <span>Сложность {'●'.repeat(L.difficulty)}{'○'.repeat(3 - L.difficulty)}</span>
                    </div>
                    <div className="mt-3 font-serif text-2xl font-semibold leading-tight group-hover:underline">{L.title}</div>
                    <p className="mt-2 text-[15px] text-muted">{L.summary}</p>
                    <div className="ui mt-4 flex items-center gap-2 text-sm">
                      <MasteryDot m={mastery(s, L.id)} />
                      <span className="text-muted">{masteryLabel[mastery(s, L.id)]}</span>
                      {s.lessons[L.id]?.best ? <span className="text-muted">· лучший результат {Math.round(s.lessons[L.id].best * 100)}%</span> : null}
                      <span className="ml-auto font-semibold">Открыть →</span>
                    </div>
                  </Link>
                )}
              </div>
              <div>
                <div className="ui mb-2 text-sm text-muted">Темы программы</div>
                <ol className="divide-y divide-line border-y border-line">
                  {topics.map((t, i) => {
                    const lab = t.lab ? simById(t.lab) : undefined
                    return (
                      <li key={t.title} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-3">
                        <span className="ui w-5 text-sm text-muted">{i + 1}.</span>
                        <span className={`flex-1 text-[16px] ${t.lesson ? 'font-semibold' : ''}`}>{t.title}</span>
                        {t.lesson ? (
                          <Link to={`/l/${t.lesson}`} className="ui text-sm underline underline-offset-4">урок</Link>
                        ) : lab ? (
                          <Link to={`/lab/${lab.id}`} className="ui text-sm text-muted underline underline-offset-4 hover:text-fg">модель «{lab.title}»</Link>
                        ) : (
                          <span className="ui text-sm text-muted">теория скоро</span>
                        )}
                      </li>
                    )
                  })}
                </ol>
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
