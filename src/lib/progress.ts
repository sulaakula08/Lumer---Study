import { useSyncExternalStore } from 'react'

/* ------------------------------------------------------------------
   Progress store: XP, streak, lessons, spaced-repetition cards.
   Persisted in localStorage, read through useSyncExternalStore.
------------------------------------------------------------------- */

export interface Card {
  ease: number
  interval: number // days
  reps: number
  due: number // epoch ms
  right: number
  wrong: number
  lesson: string
}

export interface LessonState {
  visited: boolean
  completed: boolean
  best: number // 0..1 best quiz score
  explored: number[] // explore task indices ticked
}

export interface State {
  xp: number
  streak: number
  lastDay: string | null
  days: string[] // active days (yyyy-mm-dd), last 60
  lessons: Record<string, LessonState>
  cards: Record<string, Card>
  last: string | null
  scores: Record<string, number>
  theme: 'auto' | 'dark' | 'light'
}

const KEY = 'lumen.progress.v1'

const blank = (): State => ({
  xp: 0,
  streak: 0,
  lastDay: null,
  days: [],
  lessons: {},
  cards: {},
  last: null,
  scores: {},
  theme: 'auto',
})

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return blank()
    return { ...blank(), ...JSON.parse(raw) }
  } catch {
    return blank()
  }
}

let state: State = load()
const listeners = new Set<() => void>()

function commit(next: State) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* storage full or blocked: keep in memory */
  }
  listeners.forEach((l) => l())
}

export function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useProgress(): State {
  return useSyncExternalStore(subscribe, () => state, () => state)
}

export const getState = () => state

const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function touchDay(s: State): State {
  const t = today()
  if (s.lastDay === t) return s
  const y = new Date()
  y.setDate(y.getDate() - 1)
  const yd = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`
  const streak = s.lastDay === yd ? s.streak + 1 : 1
  return { ...s, lastDay: t, streak, days: [...s.days.filter((d) => d !== t), t].slice(-60) }
}

/** Streak that is shown: it is broken if the last active day is older than yesterday. */
export function liveStreak(s: State) {
  if (!s.lastDay) return 0
  const last = new Date(s.lastDay + 'T00:00:00')
  const diff = Math.round((new Date(today() + 'T00:00:00').getTime() - last.getTime()) / 86400000)
  return diff <= 1 ? s.streak : 0
}

const ls = (s: State, id: string): LessonState =>
  s.lessons[id] ?? { visited: false, completed: false, best: 0, explored: [] }

export const actions = {
  addXp(n: number) {
    commit(touchDay({ ...state, xp: state.xp + n }))
  },
  visit(lesson: string) {
    const cur = ls(state, lesson)
    commit({ ...state, last: lesson, lessons: { ...state.lessons, [lesson]: { ...cur, visited: true } } })
  },
  toggleExplore(lesson: string, i: number) {
    const cur = ls(state, lesson)
    const has = cur.explored.includes(i)
    const explored = has ? cur.explored.filter((x) => x !== i) : [...cur.explored, i]
    commit(touchDay({ ...state, xp: state.xp + (has ? 0 : 5), lessons: { ...state.lessons, [lesson]: { ...cur, explored } } }))
  },
  complete(lesson: string, score: number) {
    const cur = ls(state, lesson)
    const first = !cur.completed
    commit(
      touchDay({
        ...state,
        xp: state.xp + (first ? 50 : 10),
        lessons: { ...state.lessons, [lesson]: { ...cur, visited: true, completed: true, best: Math.max(cur.best, score) } },
      }),
    )
  },
  /** SM-2 style scheduling. right → grow the interval; wrong → due again now. */
  answer(qid: string, lesson: string, right: boolean) {
    const c: Card = state.cards[qid] ?? { ease: 2.5, interval: 0, reps: 0, due: 0, right: 0, wrong: 0, lesson }
    let { ease, interval, reps } = c
    if (right) {
      reps += 1
      interval = reps === 1 ? 1 : reps === 2 ? 3 : Math.round(interval * ease)
      ease = Math.min(3, ease + 0.1)
    } else {
      reps = 0
      interval = 0
      ease = Math.max(1.3, ease - 0.2)
    }
    const due = right ? Date.now() + interval * 86400000 : Date.now()
    const next: Card = { ...c, ease, interval, reps, due, lesson, right: c.right + (right ? 1 : 0), wrong: c.wrong + (right ? 0 : 1) }
    commit(touchDay({ ...state, xp: state.xp + (right ? 10 : 1), cards: { ...state.cards, [qid]: next } }))
  },
  setScore(key: string, value: number, lowerIsBetter = false) {
    const cur = state.scores[key]
    const better = cur === undefined || (lowerIsBetter ? value < cur : value > cur)
    if (better) commit({ ...state, scores: { ...state.scores, [key]: value } })
    return better
  },
  setTheme(theme: 'auto' | 'dark' | 'light') {
    commit({ ...state, theme })
  },
  reset() {
    commit({ ...blank(), theme: state.theme })
  },
}

export const dueCards = (s: State) => Object.entries(s.cards).filter(([, c]) => c.due <= Date.now())

export type Mastery = 'new' | 'learning' | 'practiced' | 'mastered'

export function mastery(s: State, lesson: string): Mastery {
  const l = s.lessons[lesson]
  if (!l || !l.visited) return 'new'
  if (!l.completed) return 'learning'
  const cards = Object.values(s.cards).filter((c) => c.lesson === lesson)
  const strong = cards.filter((c) => c.reps >= 2).length
  if (l.best >= 0.8 && strong >= 2) return 'mastered'
  return 'practiced'
}

export const masteryLabel: Record<Mastery, string> = {
  new: 'Новое',
  learning: 'Изучаю',
  practiced: 'Отработано',
  mastered: 'Освоено',
}

export const levelFromXp = (xp: number) => {
  const level = Math.floor(Math.sqrt(xp / 60)) + 1
  const base = (level - 1) ** 2 * 60
  const next = level ** 2 * 60
  return { level, progress: (xp - base) / (next - base), toNext: next - xp }
}
