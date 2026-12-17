import { Suspense, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { SIMS, simById } from '../sims'
import { SUBJECTS, subjectById } from '../content/subjects'
import { LESSONS } from '../content/lessons'
import { Loading } from '../App'
import type { SubjectId } from '../content/types'

export default function Lab() {
  const { id } = useParams()
  const sim = id ? simById(id) : undefined
  const [filter, setFilter] = useState<SubjectId | 'all' | '3d'>('all')

  if (sim) {
    const sub = subjectById(sim.subject)!
    const lesson = LESSONS.find((l) => l.sim === sim.id)
    const C = sim.C
    return (
      <div style={{ ['--accent' as string]: sub.color }}>
        <div className="mx-auto max-w-[1240px] px-[max(4vw,16px)] py-6">
          <div className="ui flex flex-wrap items-center gap-2 text-sm text-muted">
            <Link to="/lab" className="hover:text-fg">3D-лаборатория</Link>
            <span>/</span>
            <span style={{ color: sub.color }}>{sub.name}</span>
          </div>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-[clamp(28px,3.6vw,44px)]">{sim.title}</h1>
              <p className="mt-1 text-muted">{sim.blurb}</p>
            </div>
            {lesson && <Link to={`/l/${lesson.id}`} className="btn">Урок по теме: {lesson.title}</Link>}
          </div>
          <div className="mt-6">
            <Suspense fallback={<Loading />}>
              <C />
            </Suspense>
          </div>
        </div>
      </div>
    )
  }

  const list = SIMS.filter((s) => filter === 'all' || (filter === '3d' ? s.is3D : s.subject === filter))

  return (
    <div className="mx-auto max-w-[1240px] px-[max(4vw,16px)] py-10">
      <h1 className="text-[clamp(34px,4.6vw,52px)]">3D-лаборатория</h1>
      <p className="mt-3 max-w-[60ch] text-[17px] text-muted">Все модели в свободном режиме — без шагов урока. У 3D-моделей есть подписи, викторина «найди часть», экскурсия с камерой и полноэкранный режим.</p>
      <div className="ui mt-6 flex flex-wrap gap-1.5">
        <button className={`btn btn-sm ${filter === 'all' ? 'btn-on' : ''}`} onClick={() => setFilter('all')}>Все</button>
        <button className={`btn btn-sm ${filter === '3d' ? 'btn-on' : ''}`} onClick={() => setFilter('3d')}>Только 3D</button>
        {SUBJECTS.map((s) => <button key={s.id} className={`btn btn-sm ${filter === s.id ? 'btn-on' : ''}`} onClick={() => setFilter(s.id)}>{s.name}</button>)}
      </div>
      <div className="mt-8 grid gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
        {list.map((s) => {
          const sub = subjectById(s.subject)!
          return (
            <Link key={s.id} to={`/lab/${s.id}`} className="group flex min-h-[170px] flex-col bg-bg p-5 transition hover:bg-panel-2">
              <div className="ui flex items-center gap-2 text-xs text-muted">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: sub.color }} />
                {sub.name}
                {s.is3D && <span className="chip ml-auto">3D</span>}
              </div>
              <div className="mt-3 font-serif text-[22px] font-semibold leading-tight group-hover:underline">{s.title}</div>
              <p className="ui mt-2 text-[15px] text-muted">{s.blurb}</p>
              <span className="ui mt-auto pt-4 text-sm font-semibold">Открыть →</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
