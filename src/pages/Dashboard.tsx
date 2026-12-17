import { Link } from 'react-router-dom'
import { useState } from 'react'
import { actions, levelFromXp, liveStreak, mastery, masteryLabel, useProgress, type Mastery } from '../lib/progress'
import { LESSONS } from '../content/lessons'
import { SUBJECTS } from '../content/subjects'

const RECORDS: Record<string, { name: string; unit: string; lower: boolean; fmt?: (v: number) => string }> = {
  'projectile:shots': { name: 'Попади в цель', unit: 'выстр.', lower: true },
  'ptable:find10': { name: 'Найди 10 элементов', unit: 'с', lower: true },
  'molecule:build': { name: 'Молекула на скорость', unit: 'с', lower: true },
}

const M_ORDER: Mastery[] = ['new', 'learning', 'practiced', 'mastered']

export default function Dashboard() {
  const s = useProgress()
  const [confirm, setConfirm] = useState(false)
  const { level, progress, toNext } = levelFromXp(s.xp)
  const cards = Object.values(s.cards)
  const right = cards.reduce((a, c) => a + c.right, 0)
  const wrong = cards.reduce((a, c) => a + c.wrong, 0)
  const acc = right + wrong ? right / (right + wrong) : null
  const completed = LESSONS.filter((l) => s.lessons[l.id]?.completed).length

  // last 10 weeks activity
  const days: { d: string; on: boolean }[] = []
  const today = new Date()
  const start = new Date(today)
  start.setDate(start.getDate() - (69 + ((today.getDay() + 6) % 7) - 6))
  for (let i = 0; i < 70; i++) {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    days.push({ d: key, on: s.days.includes(key) })
  }

  const perLesson = LESSONS.map((l) => {
    const cs = cards.filter((c) => c.lesson === l.id)
    const r = cs.reduce((a, c) => a + c.right, 0), w = cs.reduce((a, c) => a + c.wrong, 0)
    return { l, m: mastery(s, l.id), acc: r + w ? r / (r + w) : null, n: r + w }
  })
  const weak = perLesson.filter((x) => x.acc !== null && x.n >= 2).sort((a, b) => (a.acc ?? 1) - (b.acc ?? 1)).slice(0, 3)

  return (
    <div className="mx-auto max-w-[1240px] px-[max(4vw,16px)] py-10">
      <h1 className="text-[clamp(34px,4.6vw,52px)]">Прогресс</h1>

      <div className="ui mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line bg-line md:grid-cols-5">
        <Tile label="Уровень" value={String(level)} sub={`${toNext} XP до следующего`} bar={progress} />
        <Tile label="Опыт" value={s.xp.toLocaleString('ru-RU')} sub="XP всего" />
        <Tile label="Дней подряд" value={String(liveStreak(s))} sub={`активных дней: ${s.days.length}`} />
        <Tile label="Уроков пройдено" value={`${completed} из ${LESSONS.length}`} />
        <Tile label="Точность ответов" value={acc === null ? '—' : `${Math.round(acc * 100)}%`} sub={`${right + wrong} ответов`} />
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section>
          <h2 className="text-[26px]">Освоение тем</h2>
          <div className="ui mt-2 flex flex-wrap gap-4 text-xs text-muted">
            {M_ORDER.map((m, i) => (
              <span key={m} className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-6 rounded-r-[3px]" style={{ background: 'var(--c-fg)', opacity: 0.15 + i * 0.28 }} />
                {masteryLabel[m]}
              </span>
            ))}
          </div>
          <div className="mt-4 grid gap-6">
            {SUBJECTS.map((sub) => (
              <div key={sub.id}>
                <div className="font-serif text-lg font-semibold" style={{ color: sub.color }}>{sub.name}</div>
                <div className="mt-2 grid gap-2">
                  {perLesson.filter((x) => x.l.subject === sub.id).map(({ l, m, acc }) => {
                    const lvl = M_ORDER.indexOf(m)
                    return (
                      <Link key={l.id} to={`/l/${l.id}`} className="ui group grid grid-cols-[minmax(0,1fr)_minmax(80px,180px)_70px] items-center gap-3 text-sm">
                        <span className="truncate group-hover:underline">{l.grade} кл. · {l.title}</span>
                        <span className="h-3 overflow-hidden bg-panel-2">
                          <span className="block h-full rounded-r-[4px] transition-all" style={{ width: `${(lvl / 3) * 100}%`, background: sub.color }} />
                        </span>
                        <span className="text-right text-muted">{acc === null ? masteryLabel[m] : `${Math.round(acc * 100)}%`}</span>
                      </Link>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        <aside className="grid content-start gap-10">
          <section>
            <h2 className="text-[26px]">Активность</h2>
            <p className="ui mt-1 text-sm text-muted">Последние 10 недель. Закрашен день, когда вы занимались.</p>
            <div className="mt-3 grid w-fit grid-flow-col grid-rows-7 gap-[3px]">
              {days.map((d) => (
                <span key={d.d} title={d.d} className="h-3.5 w-3.5 rounded-[2px]" style={{ background: d.on ? 'var(--c-fg)' : 'var(--c-panel-2)', outline: '1px solid var(--c-border)', outlineOffset: -1 }} />
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-[26px]">Слабые места</h2>
            {weak.length ? (
              <ul className="mt-3 grid gap-2">
                {weak.map(({ l, acc }) => (
                  <li key={l.id} className="ui flex items-center justify-between gap-3 border-b border-line pb-2 text-sm">
                    <Link to={`/l/${l.id}`} className="underline-offset-4 hover:underline">{l.title}</Link>
                    <span className="font-semibold">{Math.round((acc ?? 0) * 100)}%</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ui mt-2 text-sm text-muted">Появятся, когда вы ответите хотя бы на пару вопросов в теме.</p>
            )}
          </section>

          <section>
            <h2 className="text-[26px]">Рекорды</h2>
            <ul className="ui mt-3 grid gap-2 text-sm">
              {Object.entries(RECORDS).map(([k, r]) => (
                <li key={k} className="flex justify-between border-b border-line pb-2">
                  <span>{r.name}</span>
                  <span className="font-semibold">{s.scores[k] !== undefined ? `${s.scores[k]} ${r.unit}` : '—'}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            {!confirm ? (
              <button className="btn btn-sm" onClick={() => setConfirm(true)}>Сбросить прогресс</button>
            ) : (
              <div className="ui rounded border border-bad p-3 text-sm">
                Удалить весь опыт, серию дней и историю ответов? Это нельзя отменить.
                <div className="mt-2 flex gap-2">
                  <button className="btn btn-sm !border-bad text-bad" onClick={() => { actions.reset(); setConfirm(false) }}>Удалить</button>
                  <button className="btn btn-sm" onClick={() => setConfirm(false)}>Отмена</button>
                </div>
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  )
}

function Tile({ label, value, sub, bar }: { label: string; value: string; sub?: string; bar?: number }) {
  return (
    <div className="bg-bg p-4">
      <div className="text-sm text-muted">{label}</div>
      <div className="mt-1 font-serif text-[34px] font-semibold leading-none">{value}</div>
      {bar !== undefined && <div className="mt-3 h-1.5 bg-panel-2"><div className="h-full bg-[var(--c-fg)]" style={{ width: `${bar * 100}%` }} /></div>}
      {sub && <div className="mt-2 text-xs text-muted">{sub}</div>}
    </div>
  )
}
