import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { FORMULAS } from '../content/formulas'
import { LESSONS } from '../content/lessons'
import { SUBJECTS } from '../content/subjects'
import { Tex } from '../components/Tex'

export default function Formulas() {
  const [q, setQ] = useState('')
  const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е')
  const list = useMemo(() => {
    const n = norm(q.trim())
    return FORMULAS.filter((f) => {
      if (!n) return true
      const L = LESSONS.find((l) => l.id === f.lesson)
      return norm(f.name + ' ' + (f.note ?? '') + ' ' + (L?.title ?? '') + ' ' + f.tex).includes(n)
    })
  }, [q])

  return (
    <div className="mx-auto max-w-[1240px] px-[max(4vw,16px)] py-10">
      <h1 className="text-[clamp(34px,4.6vw,52px)]">Справочник формул</h1>
      <p className="mt-3 max-w-[60ch] text-[17px] text-muted">Каждая формула ведёт к уроку, где её можно увидеть в действии.</p>
      <input
        id="formula-search"
        type="text"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Поиск: «Кулон», «производная», «объём»…"
        className="ui mt-6 w-full max-w-lg"
        aria-label="Поиск формулы"
      />
      <div className="mt-8 grid gap-10">
        {SUBJECTS.map((sub) => {
          const items = list.filter((f) => LESSONS.find((l) => l.id === f.lesson)?.subject === sub.id)
          if (!items.length) return null
          return (
            <section key={sub.id}>
              <h2 className="text-[28px]" style={{ color: sub.color }}>{sub.name}</h2>
              <div className="mt-3 grid gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
                {items.map((f) => {
                  const L = LESSONS.find((l) => l.id === f.lesson)!
                  return (
                    <Link key={f.name} to={`/l/${L.id}`} className="group grid content-between gap-3 bg-bg p-4 transition hover:bg-panel-2">
                      <div className="overflow-x-auto py-1 text-[19px]"><Tex tex={f.tex} /></div>
                      <div>
                        <div className="font-semibold">{f.name}</div>
                        <div className="ui text-sm text-muted">{f.note ? f.note + ' · ' : ''}{L.grade} кл., {L.title}</div>
                      </div>
                    </Link>
                  )
                })}
              </div>
            </section>
          )
        })}
        {list.length === 0 && <div className="text-muted">Ничего не найдено. Попробуйте другое слово.</div>}
      </div>
    </div>
  )
}
