import type { VideoLesson } from './types'
import { ALGEBRA_VIDEOS } from './algebra'
import { CHEM_VIDEOS } from './chemistry'

export const VIDEOS: VideoLesson[] = [...ALGEBRA_VIDEOS, ...CHEM_VIDEOS]
export const videoById = (id: string) => VIDEOS.find((v) => v.id === id)
export const videosFor = (subject: string) => VIDEOS.filter((v) => v.subject === subject)
export const videoForLesson = (lesson: string) => VIDEOS.find((v) => v.lesson === lesson)
/** approximate duration in seconds at 1× */
export const videoSeconds = (v: VideoLesson) =>
  Math.round(v.scenes.flatMap((s) => s.cues).reduce((a, c) => a + (typeof c === 'string' ? c : c.say).length / 13 + 0.45, 0))
