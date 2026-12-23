import type { Course, Lesson } from '../content/types'
import { coveragePercent } from './coverage'
import type { DayKey } from './dates'
import { EMPTY_DAY, type BossResult, type DayStats, type Item, type SceneResult, type Sentence } from './items'
import { cardStage, isDue, isLearned, type SrsCard } from './srs'
import type { ProgressStats } from './stats'
import { computeStreak, type StreakState } from './streak'
import { levelForXp, type LevelInfo } from './xp'

export interface Derived {
  cards: Record<string, SrsCard>
  days: Record<DayKey, DayStats>
  sentences: Sentence[]
  scenes: Record<string, SceneResult>
  bosses: Record<string, BossResult>
  lessonsDone: Set<number>
  flags: Record<string, unknown>
  learnedWordIds: string[]
  dueWordCount: number
  stats: ProgressStats
  streak: StreakState
  level: LevelInfo
  coverage: number
  today: DayStats
  todayKey: DayKey
}

export function lessonComplete(lesson: Lesson, cards: Record<string, SrsCard>, explicit: Set<number>): boolean {
  if (explicit.has(lesson.n)) return true
  return lesson.wordIds.every((id) => cards[`w:${id}`]) && !!cards[`p:${lesson.patternId}`]
}

export function derive(items: Record<string, Item>, course: Course, today: DayKey, now: number): Derived {
  const cards: Record<string, SrsCard> = {}
  const days: Record<DayKey, DayStats> = {}
  const sentences: Sentence[] = []
  const scenes: Record<string, SceneResult> = {}
  const bosses: Record<string, BossResult> = {}
  const explicitLessons = new Set<number>()
  const flags: Record<string, unknown> = {}

  for (const it of Object.values(items)) {
    if (it.deleted) continue
    const colon = it.key.indexOf(':')
    const id = it.key.slice(colon + 1)
    switch (it.kind) {
      case 'card':
        cards[it.key] = it.data as SrsCard
        break
      case 'day':
        days[id] = { ...EMPTY_DAY, ...(it.data as DayStats) }
        break
      case 'sentence':
        sentences.push(it.data as Sentence)
        break
      case 'scene':
        scenes[id] = it.data as SceneResult
        break
      case 'boss':
        bosses[id] = it.data as BossResult
        break
      case 'lesson':
        explicitLessons.add(Number(id))
        break
      case 'flag':
        flags[id] = it.data
        break
    }
  }
  sentences.sort((a, b) => b.createdAt - a.createdAt)

  const learnedWordIds: string[] = []
  let mastered = 0
  let due = 0
  let patterns = 0
  for (const [k, c] of Object.entries(cards)) {
    if (k.startsWith('w:')) {
      if (isLearned(c)) learnedWordIds.push(k.slice(2))
      if (cardStage(c) === 'mastered') mastered++
      if (c.last > 0 && isDue(c, now)) due++
    } else if (k.startsWith('p:')) patterns++
  }

  const lessonsDone = new Set<number>()
  for (const l of course.lessons) if (lessonComplete(l, cards, explicitLessons)) lessonsDone.add(l.n)

  const activeDays = Object.entries(days).filter(([, d]) => d.xp > 0).map(([k]) => k)
  const streak = computeStreak(activeDays, today)
  const totalXp = Object.values(days).reduce((s, d) => s + d.xp, 0)
  const sum = (f: keyof DayStats) => Object.values(days).reduce((s, d) => s + (d[f] ?? 0), 0)

  const stats: ProgressStats = {
    learnedWords: learnedWordIds.length,
    masteredWords: mastered,
    patternsPracticed: patterns,
    sentences: sentences.length,
    scenesDone: Object.keys(scenes).length,
    bossesPassed: Object.values(bosses).filter((b) => b.passed).length,
    spoken: sum('spoken'),
    sessions: sum('sessions'),
    streakBest: streak.best,
    totalDays: streak.totalDays,
    lessonsDone: lessonsDone.size,
    challengesDone: Object.keys(flags).filter((f) => f.startsWith('challenge-')).length,
    totalXp,
  }

  const ranks = learnedWordIds.map((id) => course.wordRank[id]).filter((r): r is number => typeof r === 'number')

  return {
    cards,
    days,
    sentences,
    scenes,
    bosses,
    lessonsDone,
    flags,
    learnedWordIds,
    dueWordCount: due,
    stats,
    streak,
    level: levelForXp(totalXp),
    coverage: coveragePercent(ranks, course.totalWords),
    today: days[today] ?? EMPTY_DAY,
    todayKey: today,
  }
}
