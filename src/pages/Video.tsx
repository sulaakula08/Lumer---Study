import { Link, useParams } from 'react-router-dom'
import { Suspense, lazy } from 'react'
import { videoById, videosFor, videoSeconds, VIDEOS } from '../video'
import { cueCap } from '../video/types'
import { subjectById } from '../content/subjects'
import { lessonById } from '../content/lessons'
import { actions } from '../lib/progress'
import { Loading } from '../App'

const Player = lazy(() => import('../video/Player'))

export const mins = (s: number) => `${Math.max(1, Math.round(s / 60))} мин`

export default function VideoPage() {
  const { id = '' } = useParams()
  const v = videoById(id)
  if (!v) return <div className="mx-auto max-w-xl px-4 py-24 text-center"><h1 className="text-3xl">Видео не найдено</h1><Link to="/" className="btn mt-6">На главную</Link></div>
  const sub = subjectById(v.subject)!
  const L = v.lesson ? lessonById(v.lesson) : undefined
  const more = videosFor(v.subject).filter((x) => x.id !== v.id)

  return (
    <div style={{ ['--accent' as string]: sub.color }}>
      <div className="mx-auto grid max-w-[1320px] gap-8 px-[max(3vw,16px)] py-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <div className="ui mb-2 flex flex-wrap items-center gap-2 text-sm text-muted">
            <Link to={`/s/${sub.id}`} style={{ color: sub.color }} className="hover:underline">{sub.name}</Link>
            <span>/</span><span>Видеоурок</span><span>·</span><span>{v.grade} класс</span><span>·</span><span>{mins(videoSeconds(v))}</span>
          </div>
          <h1 className="mb-4 text-[clamp(26px,3.2vw,40px)]">{v.title}</h1>
          <Suspense fallback={<div className="aspect-video rounded-lg border border-line"><Loading /></div>}>
            <Player key={v.id} video={v} color={sub.color} onDone={() => actions.addXp(10)} />
          </Suspense>
          <p className="mt-4 max-w-[70ch] text-[16px] text-muted">{v.summary}</p>
          {L && (
            <Link to={`/l/${L.id}`} className="group mt-5 flex items-center gap-4 rounded-md border border-line p-4 transition hover:border-[var(--c-fg)]">
              <div className="min-w-0 flex-1">
                <div className="ui text-xs text-muted">Закрепите на практике</div>
                <div className="mt-1 font-serif text-xl font-semibold group-hover:underline">{L.title}</div>
                <div className="ui mt-1 text-sm text-muted">модель, пример, задачи · {L.minutes} мин</div>
              </div>
              <span className="ui font-semibold">Урок →</span>
            </Link>
          )}
          <details className="mt-6 rounded-md border border-line">
            <summary className="ui cursor-pointer px-4 py-3 text-sm font-semibold">Текст видеоурока</summary>
            <div className="grid gap-4 border-t border-line px-4 py-4">
              {v.scenes.map((s, i) => (
                <div key={i}>
                  <div className="ui text-sm font-semibold">{i + 1}. {s.title}</div>
                  <p className="mt-1 text-[15px] leading-relaxed text-muted">{s.cues.map(cueCap).join(' ')}</p>
                </div>
              ))}
            </div>
          </details>
        </div>

        <aside className="min-w-0">
          <div className="ui mb-2 text-sm font-semibold">Главы</div>
          <ol className="divide-y divide-line rounded-md border border-line">
            {v.scenes.map((s, i) => (
              <li key={i} className="ui flex gap-3 px-3 py-2.5 text-sm"><span className="w-5 text-muted">{i + 1}</span><span>{s.title}</span></li>
            ))}
          </ol>
          {more.length > 0 && (
            <>
              <div className="ui mb-2 mt-6 text-sm font-semibold">Ещё видео: {sub.name.toLowerCase()}</div>
              <div className="grid gap-2">{more.map((x) => <VideoCard key={x.id} id={x.id} compact />)}</div>
            </>
          )}
        </aside>
      </div>
    </div>
  )
}

export function VideoCard({ id, compact = false }: { id: string; compact?: boolean }) {
  const v = VIDEOS.find((x) => x.id === id)!
  const sub = subjectById(v.subject)!
  return (
    <Link to={`/v/${v.id}`} className={`group flex gap-3 rounded-md border border-line transition hover:border-[var(--c-fg)] ${compact ? 'p-2.5' : 'flex-col p-3'}`}>
      <div className={`relative grid flex-none place-items-center overflow-hidden rounded bg-panel-2 ${compact ? 'h-16 w-28' : 'aspect-video w-full'}`} style={{ backgroundImage: `radial-gradient(circle at 50% 40%, color-mix(in oklab, ${sub.color} 22%, transparent), transparent 70%)` }}>
        <span className={`grid place-items-center rounded-full text-[var(--c-bg)] transition group-hover:scale-110 ${compact ? 'h-8 w-8' : 'h-12 w-12'}`} style={{ background: sub.color }}>
          <svg width={compact ? 12 : 18} height={compact ? 12 : 18} viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z" /></svg>
        </span>
        <span className="ui absolute bottom-1 right-1.5 rounded bg-black/60 px-1.5 text-[11px] text-white">{mins(videoSeconds(v))}</span>
      </div>
      <div className="min-w-0">
        <div className={`font-serif font-semibold leading-snug group-hover:underline ${compact ? 'text-[15px]' : 'text-lg'}`}>{v.title}</div>
        {!compact && <p className="mt-1 text-sm text-muted">{v.summary}</p>}
        <div className="ui mt-1 text-xs text-muted">{v.grade} класс · {v.scenes.length} {v.scenes.length < 5 ? "главы" : "глав"}</div>
      </div>
    </Link>
  )
}
