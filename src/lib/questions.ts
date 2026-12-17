import { LESSONS } from '../content/lessons'
import type { Question } from '../content/types'

/** Find a question by id: a fixed quiz question, or a fresh one from its generator. */
export function questionById(id: string): { q: Question; lesson: string } | null {
  for (const l of LESSONS) {
    const q = l.quiz.find((x) => x.id === id)
    if (q) return { q, lesson: l.id }
    const g = l.gens.find((x) => x.id === id)
    if (g) return { q: g.make(), lesson: l.id }
  }
  return null
}

/** Build a practice set: generated questions first (fresh numbers), then quiz items, shuffled. */
export function practiceSet(lessonIds: string[], n = 10): { q: Question; lesson: string }[] {
  const pool: { q: () => Question; lesson: string }[] = []
  for (const l of LESSONS.filter((x) => lessonIds.includes(x.id))) {
    l.gens.forEach((g) => { pool.push({ q: g.make, lesson: l.id }); pool.push({ q: g.make, lesson: l.id }) })
    l.quiz.forEach((q) => pool.push({ q: () => q, lesson: l.id }))
  }
  const out: { q: Question; lesson: string }[] = []
  const used = new Set<string>()
  const shuffled = [...pool].sort(() => Math.random() - 0.5)
  for (const p of shuffled) {
    if (out.length >= n) break
    const q = p.q()
    const key = q.id + ':' + q.prompt
    if (used.has(key)) continue
    used.add(key)
    out.push({ q: { ...q, id: q.id }, lesson: p.lesson })
  }
  return out
}
