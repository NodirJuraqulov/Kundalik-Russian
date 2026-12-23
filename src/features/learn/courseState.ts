import type { Lesson, TopicId } from '../../content/types'
import type { Derived } from '../../core/derive'
import { isLearned, mastery } from '../../core/srs'
import { course } from '../../stores/content'

export type LessonStatus = 'done' | 'current' | 'started' | 'open'

export interface LessonState {
  lesson: Lesson
  status: LessonStatus
  /** Ko'rilgan so'zlar ulushi (0..1). */
  seen: number
}

/** Darslar holati. Hech bir dars qulflanmaydi — "joriy" faqat tavsiya. */
export function lessonStates(d: Derived): LessonState[] {
  let currentFound = false
  return course.lessons.map((lesson) => {
    const seenCount = lesson.wordIds.filter((id) => d.cards[`w:${id}`]).length
    const seen = lesson.wordIds.length ? seenCount / lesson.wordIds.length : 0
    let status: LessonStatus = 'open'
    if (d.lessonsDone.has(lesson.n)) status = 'done'
    else if (!currentFound) {
      status = 'current'
      currentFound = true
    } else if (seenCount > 0) status = 'started'
    return { lesson, status, seen }
  })
}

export function currentLessonState(d: Derived): LessonState {
  const all = lessonStates(d)
  return all.find((s) => s.status === 'current') ?? (all[all.length - 1] as LessonState)
}

/** Mavzu bo'yicha o'zlashtirish (0..1) — mastery halqalari uchun. */
export function topicMastery(d: Derived, topic: TopicId): { value: number; learned: number; total: number } {
  const ids = course.topicWords[topic] ?? []
  let sum = 0
  let learned = 0
  for (const id of ids) {
    const c = d.cards[`w:${id}`]
    sum += mastery(c)
    if (isLearned(c)) learned++
  }
  return { value: ids.length ? sum / ids.length : 0, learned, total: ids.length }
}

/** So'z bosqichi rangi (yangi → mustahkam). */
export const STAGE_DOT: Record<string, string> = {
  new: 'bg-surface-3',
  learning: 'bg-sun',
  familiar: 'bg-sky',
  mastered: 'bg-leaf',
}
