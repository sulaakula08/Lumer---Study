import { Link } from 'react-router-dom'
import { HeroFigure } from '../components/HeroFigure'
import { SUBJECTS, SYLLABUS, GRADES } from '../content/subjects'
import { LESSONS, lessonById } from '../content/lessons'
import { dueCards, mastery, masteryLabel, useProgress } from '../lib/progress'

const STEPS = [
  { t: 'Вопрос', d: 'Урок начинается с загадки и вашего прогноза — до всякой теории.' },
  { t: 'Исследование', d: 'Вы двигаете, вращаете и собираете модель, пока не увидите ответ сами.' },
  { t: 'Теория', d: 'Формулы приходят после опыта и объясняют то, что вы уже заметили.' },
  { t: 'Пример', d: 'Сначала полностью разобранная задача, затем такая же с пропусками.' },
  { t: 'Проверка', d: 'Пять вопросов с подсказками. Ошибки вернутся к вам в повторении.' },
]

export default function Home() {
  const s = useProgress()
  const last = s.last ? lessonById(s.last) : null
  const due = dueCards(s).length

  return (
    <>
      {/* first screen: the plate */}
      <section className="border-b border-line">
        <div className="mx-auto grid max-w-[1240px] gap-6 px-[max(4vw,16px)] pb-10 pt-6 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] md:items-center md:pb-14">
          <div className="order-2 h-[min(62vh,560px)] md:order-1">
            <HeroFigure />
          </div>
          <div className="order-1 md:order-2">
            <div className="ui text-sm text-muted">Физика · Математика · Химия · Биология — 9–11 класс</div>
            <h1 className="mt-3 text-[clamp(34px,4.6vw,52px)]">Наука, которую можно потрогать</h1>
            <p className="mt-4 max-w-[34ch] text-[17px] text-muted">
              Каждая тема — живая модель. Поверните молекулу воды курсором: подписи следуют за атомами. Так устроены все уроки Lumen.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {last ? (
                <Link to={`/l/${last.id}`} className="btn btn-primary">Продолжить: {last.title}</Link>
              ) : (
                <Link to="/s/physics" className="btn btn-primary">Начать с физики</Link>
              )}
              <Link to="/lab" className="btn">Открыть 3D-лабораторию</Link>
            </div>
            {due > 0 && (
              <Link to="/review" className="ui mt-4 inline-block text-sm underline underline-offset-4">
                {due} {plural(due, 'вопрос ждёт', 'вопроса ждут', 'вопросов ждут')} повторения
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* subjects by grade */}
      <section className="mx-auto max-w-[1240px] px-[max(4vw,16px)] py-14">
        <h2 className="text-[clamp(28px,3.2vw,40px)]">{LESSONS.length} интерактивных уроков по программе 9–11 классов</h2>
        <p className="mt-3 max-w-[62ch] text-muted">В каждом уроке — модель, теория, разобранный пример, задача с пропусками и проверка с генератором задач. Темы без урока связаны с моделями лаборатории.</p>
        <div className="mt-8 grid gap-px overflow-hidden rounded-md border border-line bg-line">
          {SUBJECTS.map((sub) => (
            <div key={sub.id} className="grid gap-4 bg-bg p-5 md:grid-cols-[220px_minmax(0,1fr)] md:p-6">
              <div>
                <Link to={`/s/${sub.id}`} className="font-serif text-[28px] font-semibold" style={{ color: sub.color }}>{sub.name}</Link>
                <p className="ui mt-1 text-sm text-muted">{SYLLABUS[sub.id][9].length + SYLLABUS[sub.id][10].length + SYLLABUS[sub.id][11].length} тем в программе</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {GRADES.map((g) => {
                  const l = LESSONS.find((x) => x.subject === sub.id && x.grade === g)
                  if (!l) return null
                  const m = mastery(s, l.id)
                  return (
                    <Link key={g} to={`/l/${l.id}`} className="group grid content-start gap-1 rounded border border-line p-3 transition hover:border-[var(--c-fg)]" style={{ ['--accent' as string]: sub.color }}>
                      <div className="ui flex items-center justify-between text-xs text-muted">
                        <span>{g} класс</span>
                        <span>{l.is3D ? '3D · ' : ''}{l.minutes} мин</span>
                      </div>
                      <div className="font-serif text-[17px] font-semibold leading-snug group-hover:underline">{l.title}</div>
                      <div className="ui mt-1 flex items-center gap-1.5 text-xs text-muted">
                        <MasteryDot m={m} />
                        {masteryLabel[m]}
                      </div>
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* how a lesson works */}
      <section className="border-y border-line bg-panel-2">
        <div className="mx-auto max-w-[1240px] px-[max(4vw,16px)] py-14">
          <h2 className="text-[clamp(28px,3.2vw,40px)]">Сначала опыт, потом формула</h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {STEPS.map((st, i) => (
              <li key={st.t} className="relative">
                <div className="flex items-center gap-3">
                  <span className="ui flex h-8 w-8 flex-none items-center justify-center rounded-full border border-[var(--c-fg)] text-sm font-semibold">{i + 1}</span>
                  {i < STEPS.length - 1 && <span className="hidden h-px flex-1 bg-[var(--c-fg)] opacity-30 lg:block" />}
                </div>
                <div className="mt-3 font-serif text-xl font-semibold">{st.t}</div>
                <p className="ui mt-1 text-[15px] text-muted">{st.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* the lab */}
      <section className="mx-auto max-w-[1240px] px-[max(4vw,16px)] py-14">
        <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:items-end">
          <div>
            <h2 className="text-[clamp(28px,3.2vw,40px)]">3D-лаборатория без урока</h2>
            <p className="mt-3 max-w-[48ch] text-muted">Все модели в свободном режиме: клетка в разрезе, атомные орбитали, поле зарядов, тела вращения. У каждой модели есть подписи, викторина и экскурсия с камерой.</p>
            <Link to="/lab" className="btn mt-6">Все модели</Link>
          </div>
          <div className="ui grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line bg-line text-sm sm:grid-cols-3">
            {[
              ['Клетка в разрезе', 'cell', 'var(--ink-bio)'], ['Орбитали s, p, d', 'orbitals', 'var(--ink-chem)'], ['Поле зарядов', 'fields', 'var(--ink-phys)'],
              ['Тела вращения', 'revolution', 'var(--ink-math)'], ['Конструктор молекул', 'molecule', 'var(--ink-chem)'], ['Двойная спираль', 'dna', 'var(--ink-bio)'],
            ].map(([t, id, c]) => (
              <Link key={id} to={`/lab/${id}`} className="flex items-center gap-2 bg-bg px-4 py-4 hover:bg-panel-2">
                <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: c }} />
                {t}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

export function MasteryDot({ m }: { m: string }) {
  const fill = m === 'mastered' ? 1 : m === 'practiced' ? 0.66 : m === 'learning' ? 0.33 : 0
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
      <circle cx="6" cy="6" r="5" fill="none" stroke="currentColor" strokeOpacity=".35" strokeWidth="1.5" />
      {fill > 0 && <circle cx="6" cy="6" r="5" fill="none" stroke="var(--accent, currentColor)" strokeWidth="1.5" strokeDasharray={`${fill * 31.4} 31.4`} transform="rotate(-90 6 6)" />}
    </svg>
  )
}

export function plural(n: number, one: string, few: string, many: string) {
  const m10 = n % 10, m100 = n % 100
  if (m10 === 1 && m100 !== 11) return one
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few
  return many
}
