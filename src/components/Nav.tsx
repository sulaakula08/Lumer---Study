import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring, useTransform } from 'framer-motion'
import { SUBJECTS } from '../content/subjects'
import { simById } from '../sims'
import { actions, dueCards, levelFromXp, liveStreak, useProgress } from '../lib/progress'
import type { SubjectId } from '../content/types'

export function Mark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <circle cx="32" cy="32" r="7" fill="currentColor" />
      <ellipse cx="32" cy="32" rx="27" ry="10" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <ellipse cx="32" cy="32" rx="27" ry="10" fill="none" stroke="currentColor" strokeWidth="2.5" transform="rotate(60 32 32)" />
      <ellipse cx="32" cy="32" rx="27" ry="10" fill="none" stroke="currentColor" strokeWidth="2.5" transform="rotate(120 32 32)" />
    </svg>
  )
}

const TOOLS = [
  { to: '/lab', label: 'Лаборатория', long: '3D-лаборатория', d: 'Все модели в свободном режиме' },
  { to: '/practice', label: 'Практика', long: 'Практика', d: 'Задачи с новыми числами' },
  { to: '/review', label: 'Повторение', long: 'Повторение', d: 'Вопросы, которые пора освежить' },
  { to: '/formulas', label: 'Формулы', long: 'Справочник формул', d: 'Поиск по всем формулам' },
] as const

const LESSON_PREFIX: Record<string, SubjectId> = { phys: 'physics', math: 'math', chem: 'chemistry', bio: 'biology' }

/** Which subject the current page belongs to: a subject page, one of its lessons or one of its models. */
function useCurrentSubject(): SubjectId | null {
  const { pathname } = useLocation()
  const [, kind, id] = pathname.split('/')
  if (kind === 's') return (SUBJECTS.find((s) => s.id === id)?.id ?? null) as SubjectId | null
  if (kind === 'l' && id) return LESSON_PREFIX[id.split('-')[0]] ?? null
  if (kind === 'lab' && id) return simById(id)?.subject ?? null
  return null
}

function useTheme() {
  const { theme } = useProgress()
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.classList.toggle('light', theme === 'light')
  }, [theme])
  return theme
}

function ThemeButton() {
  const theme = useTheme()
  const next = theme === 'auto' ? 'dark' : theme === 'dark' ? 'light' : 'auto'
  const label = theme === 'auto' ? 'Тема как в системе' : theme === 'dark' ? 'Ночная тема' : 'Дневная тема'
  return (
    <button
      className="ui flex h-9 w-9 items-center justify-center rounded text-muted transition hover:bg-panel-2 hover:text-fg"
      onClick={() => actions.setTheme(next)}
      title={`${label}. Нажмите, чтобы сменить`}
      aria-label={label}
    >
      {theme === 'dark' ? (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
      ) : theme === 'light' ? (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
      ) : (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" /></svg>
      )}
    </button>
  )
}

/** Level ring: the arc is progress to the next level. */
function LevelRing({ level, progress, size = 28 }: { level: number; progress: number; size?: number }) {
  const r = size / 2 - 2
  const c = 2 * Math.PI * r
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="flex-none">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--c-border)" strokeWidth="2" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--c-fg)" strokeWidth="2" strokeLinecap="round"
        strokeDasharray={`${Math.max(0.02, progress) * c} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className="font-mono" fontSize={size * 0.4} fontWeight="600" fill="var(--c-fg)">{level}</text>
    </svg>
  )
}

function Streak({ n }: { n: number }) {
  return (
    <span className="inline-flex items-center gap-1" title={`Дней подряд: ${n}`}>
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={n > 0 ? 'var(--ink-chem)' : 'currentColor'} strokeWidth="2" aria-hidden>
        <path d="M12 2s5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-4 1-6.5 1-8.5z" fill={n > 0 ? 'var(--ink-chem)' : 'none'} fillOpacity=".25" />
      </svg>
      <b className="font-mono font-semibold">{n}</b>
    </span>
  )
}

function DueBadge({ n }: { n: number }) {
  if (n <= 0) return null
  return <span className="ml-1.5 inline-flex min-w-[18px] items-center justify-center rounded-sm bg-[var(--ink-math)] px-1 font-mono text-[11px] leading-[18px] text-white">{n > 99 ? '99+' : n}</span>
}

/** The ink bar under the active item; it slides between items. */
function Ink({ color }: { color: string }) {
  return (
    <motion.span
      layoutId="nav-ink"
      className="absolute inset-x-2 -bottom-px h-[2px] rounded-full"
      style={{ background: color }}
      transition={{ type: 'spring', stiffness: 520, damping: 40 }}
    />
  )
}

export function Nav() {
  const s = useProgress()
  const loc = useLocation()
  const current = useCurrentSubject()
  const due = dueCards(s).length
  const { level, progress, toNext } = levelFromXp(s.xp)
  const streak = liveStreak(s)
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const lastY = useRef(0)
  const { scrollY, scrollYProgress } = useScroll()
  const progressX = useSpring(scrollYProgress, { stiffness: 260, damping: 40, restDelta: 0.001 })
  const markTurn = useTransform(scrollY, (y) => y * 0.25)

  // compact + glassy once the page moves; slide away on the way down, back on the way up
  useMotionValueEvent(scrollY, 'change', (y) => {
    const dy = y - lastY.current
    lastY.current = y
    setScrolled(y > 12)
    if (y < 120) setHidden(false)
    else if (dy > 6) setHidden(true)
    else if (dy < -6) setHidden(false)
  })

  useEffect(() => { setOpen(false); setHidden(false) }, [loc.pathname])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [open])

  const item = 'ui relative flex h-full flex-none items-center whitespace-nowrap px-2 text-[14px] xl:px-2.5 xl:text-[14.5px] transition-colors focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[var(--c-fg)]'
  const toolActive = TOOLS.find((t) => loc.pathname === t.to || loc.pathname.startsWith(t.to + '/'))?.to

  return (
    <>
    <div className="h-16" aria-hidden />
    <motion.header
      initial={false}
      animate={{ y: hidden && !open ? '-100%' : '0%' }}
      transition={{ type: 'spring', stiffness: 420, damping: 42 }}
      className={`fixed inset-x-0 top-0 z-40 border-b transition-[background-color,border-color,box-shadow,backdrop-filter] duration-300 ${
        scrolled || open
          ? 'border-line bg-[color-mix(in_oklab,var(--c-bg)_88%,transparent)] shadow-[0_10px_30px_-18px_rgba(0,0,0,.45)] backdrop-blur-xl backdrop-saturate-150'
          : 'border-transparent bg-[var(--c-bg)]'
      }`}
    >
      <div className={`mx-auto flex max-w-[1240px] items-center px-[max(3vw,16px)] transition-[height] duration-300 ease-out ${scrolled && !open ? 'h-12' : 'h-16'}`}>
        <Link to="/" className="group mr-3 flex flex-none items-center gap-2 text-fg xl:mr-5" aria-label="Lumen — на главную">
          <motion.span style={{ rotate: markTurn }} className={`flex transition-transform duration-300 ${scrolled ? 'scale-[.88]' : 'scale-100'} group-hover:scale-110`}>
            <Mark size={24} />
          </motion.span>
          <span className={`font-serif font-semibold tracking-tight transition-[font-size] duration-300 max-xl:lg:hidden ${scrolled ? 'text-[19px]' : 'text-[21px]'}`}>Lumen</span>
        </Link>

        {/* desktop */}
        <nav className="hidden h-full flex-1 items-stretch lg:flex" aria-label="Основная навигация">
          <div className="flex items-stretch">
            {SUBJECTS.map((sub) => {
              const on = current === sub.id
              return (
                <NavLink key={sub.id} to={`/s/${sub.id}`} className={`${item} gap-2 ${on ? 'text-fg' : 'text-muted hover:text-fg'}`} aria-current={on ? 'page' : undefined}>
                  <span className="h-[7px] w-[7px] rounded-[1.5px] max-xl:hidden" style={{ background: sub.color }} aria-hidden />
                  {sub.name}
                  {on && <Ink color={sub.color} />}
                </NavLink>
              )
            })}
          </div>
          <span className="mx-3 my-auto h-5 w-px bg-line" aria-hidden />
          <div className="flex items-stretch">
            {TOOLS.map((t) => {
              const on = toolActive === t.to
              return (
                <NavLink key={t.to} to={t.to} className={`${item} ${on ? 'text-fg' : 'text-muted hover:text-fg'}`} aria-current={on ? 'page' : undefined}>
                  {t.label}
                  {t.to === '/review' && <DueBadge n={due} />}
                  {on && <Ink color="var(--c-fg)" />}
                </NavLink>
              )
            })}
          </div>
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <Link
            to="/progress"
            className={`ui flex h-9 items-center gap-2.5 rounded px-2 text-[13.5px] transition hover:bg-panel-2 ${loc.pathname === '/progress' ? 'bg-panel-2' : ''}`}
            title={`Уровень ${level}: ещё ${toNext} XP до следующего`}
            aria-label={`Прогресс: уровень ${level}, ${s.xp} XP, ${streak} дней подряд`}
          >
            <LevelRing level={level} progress={progress} />
            <span className="hidden font-mono xl:inline"><b className="font-semibold">{s.xp}</b> <span className="text-muted">XP</span></span>
            <Streak n={streak} />
          </Link>
          <ThemeButton />
          <button
            className="ui relative flex h-9 w-9 items-center justify-center rounded transition hover:bg-panel-2 lg:hidden"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? 'Закрыть меню' : 'Открыть меню'}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 8h16M4 16h16" />}
            </svg>
            {due > 0 && !open && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[var(--ink-math)]" aria-hidden />}
          </button>
        </div>
      </div>

      {/* mobile drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-nav"
            key="drawer"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="absolute inset-x-0 top-full h-[calc(100dvh-64px)] overflow-y-auto border-t border-line bg-bg lg:hidden"
          >
            <nav className="mx-auto grid max-w-[720px] gap-8 px-[max(4vw,16px)] py-6" aria-label="Меню">
              <section>
                <div className="ui mb-2 text-xs font-semibold text-muted">Предметы</div>
                <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line bg-line">
                  {SUBJECTS.map((sub) => (
                    <Link key={sub.id} to={`/s/${sub.id}`} className={`relative bg-bg p-4 transition hover:bg-panel-2 ${current === sub.id ? 'bg-panel-2' : ''}`}>
                      <span className="absolute inset-y-0 left-0 w-[3px]" style={{ background: sub.color }} />
                      <div className="font-serif text-xl font-semibold" style={{ color: sub.color }}>{sub.name}</div>
                      <div className="ui mt-1 line-clamp-2 text-[13px] leading-snug text-muted">{sub.tagline}</div>
                    </Link>
                  ))}
                </div>
              </section>
              <section>
                <div className="ui mb-1 text-xs font-semibold text-muted">Инструменты</div>
                <ul className="divide-y divide-line border-y border-line">
                  {TOOLS.map((t) => (
                    <li key={t.to}>
                      <Link to={t.to} className="ui flex items-center gap-3 py-3.5">
                        <span className="flex-1">
                          <span className="flex items-center text-[16px] font-medium">{t.long}{t.to === '/review' && <DueBadge n={due} />}</span>
                          <span className="block text-[13px] text-muted">{t.d}</span>
                        </span>
                        <span className="text-muted" aria-hidden>→</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
              <Link to="/progress" className="ui flex items-center gap-4 rounded-md border border-line p-4">
                <LevelRing level={level} progress={progress} size={44} />
                <span className="flex-1">
                  <span className="block font-medium">Уровень {level}</span>
                  <span className="block text-[13px] text-muted">{s.xp} XP · ещё {toNext} до следующего</span>
                </span>
                <Streak n={streak} />
              </Link>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -bottom-px h-[2px] origin-left"
        style={{ scaleX: progressX, background: current ? SUBJECTS.find((x) => x.id === current)?.color : 'var(--c-fg)', opacity: scrolled ? 0.9 : 0 }}
      />
    </motion.header>
    </>
  )
}
