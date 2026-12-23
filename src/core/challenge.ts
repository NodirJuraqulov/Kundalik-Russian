import { daySeed, weekDays, weekStart, type DayKey } from './dates'
import type { DayStats } from './items'

export type ChallengeMetric = 'reviews' | 'newWords' | 'sentences' | 'scenes' | 'spoken' | 'activeDays' | 'sessions' | 'xp'

export interface ChallengeDef {
  id: string
  emoji: string
  title: string
  metric: ChallengeMetric
  goal: number
}

export const CHALLENGES: ChallengeDef[] = [
  { id: 'review-60', emoji: '🔁', title: 'Bu hafta 60 ta so‘zni takrorlang', metric: 'reviews', goal: 60 },
  { id: 'new-30', emoji: '🆕', title: 'Bu hafta 30 ta yangi so‘z oching', metric: 'newWords', goal: 30 },
  { id: 'sentences-5', emoji: '✍️', title: '5 ta o‘z gapingizni yozing yoki ayting', metric: 'sentences', goal: 5 },
  { id: 'scenes-3', emoji: '🎬', title: '3 ta kino sahnasini tomosha qiling', metric: 'scenes', goal: 3 },
  { id: 'spoken-15', emoji: '🎙️', title: '15 ta gapni ovoz chiqarib ayting', metric: 'spoken', goal: 15 },
  { id: 'days-4', emoji: '📆', title: 'Haftada 4 kun mashq qiling', metric: 'activeDays', goal: 4 },
  { id: 'sessions-6', emoji: '⚡', title: '6 ta mashg‘ulotni tugating', metric: 'sessions', goal: 6 },
  { id: 'xp-400', emoji: '⭐', title: 'Bu hafta 400 XP to‘plang', metric: 'xp', goal: 400 },
]

export function challengeForWeek(today: DayKey): ChallengeDef {
  const idx = Math.floor(daySeed(weekStart(today)) / 7) % CHALLENGES.length
  return CHALLENGES[(idx + CHALLENGES.length) % CHALLENGES.length] as ChallengeDef
}

export function challengeProgress(def: ChallengeDef, days: Record<DayKey, DayStats | undefined>, today: DayKey): number {
  const week = weekDays(today)
  if (def.metric === 'activeDays') return week.filter((d) => (days[d]?.xp ?? 0) > 0).length
  const metric = def.metric
  return week.reduce((sum, d) => sum + (days[d]?.[metric] ?? 0), 0)
}
