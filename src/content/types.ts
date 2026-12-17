export type SubjectId = 'physics' | 'math' | 'chemistry' | 'biology'
export type Grade = 9 | 10 | 11

export interface Subject {
  id: SubjectId
  name: string
  short: string
  tagline: string
  color: string
  emoji: string
}

export type Question =
  | {
      id: string
      kind: 'mc'
      prompt: string
      options: string[]
      correct: number
      hints: string[]
      solution: string
    }
  | {
      id: string
      kind: 'numeric'
      prompt: string
      answer: number
      /** relative tolerance, default 0.03 */
      tol?: number
      unit?: string
      hints: string[]
      solution: string
    }
  | {
      id: string
      kind: 'order'
      prompt: string
      /** items in the correct order; shown shuffled */
      items: string[]
      hints: string[]
      solution: string
    }

/** A generator makes a fresh numeric question each time (randomised numbers). */
export interface QuestionGen {
  id: string
  make: () => Extract<Question, { kind: 'numeric' } | { kind: 'mc' }>
}

export interface WorkedStep {
  text: string
  /** if set, this step is a blank in the faded example: the student must type this value */
  blank?: { answer: number; tol?: number; unit?: string }
}

export interface Lesson {
  id: string
  subject: SubjectId
  title: string
  summary: string
  difficulty: 1 | 2 | 3
  minutes: number
  sim: string
  is3D: boolean
  grade: Grade
  guiding: string
  predict: { prompt: string; options: string[]; correct: number; reveal: string }
  explore: string[]
  theory: string[]
  worked: { title: string; problem: string; steps: WorkedStep[] }
  faded: { title: string; problem: string; steps: WorkedStep[] }
  quiz: Question[]
  gens: QuestionGen[]
}

export interface Formula {
  tex: string
  name: string
  lesson: string
  note?: string
}
