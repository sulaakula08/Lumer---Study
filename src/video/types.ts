import type { ReactNode } from 'react'
import type { SubjectId } from '../content/types'

/** One narrated line. `say` is spoken; `cap` (optional) is shown as the caption instead. */
export type Cue = string | { say: string; cap?: string }

export interface SceneProps {
  /** index of the current cue inside this scene */
  cue: number
  /** 0..1 progress through the current cue (estimated from speech length) */
  t: number
}

export interface Scene {
  title: string
  cues: Cue[]
  Visual: (p: SceneProps) => ReactNode
}

export interface VideoLesson {
  id: string
  subject: SubjectId
  grade: 9 | 10 | 11
  title: string
  summary: string
  /** linked interactive lesson */
  lesson?: string
  scenes: Scene[]
}

export const cueSay = (c: Cue) => (typeof c === 'string' ? c : c.say)
export const cueCap = (c: Cue) => (typeof c === 'string' ? c : c.cap ?? c.say)
