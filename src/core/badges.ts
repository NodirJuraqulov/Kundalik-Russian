import type { ProgressStats } from './stats'

export interface BadgeDef {
  id: string
  emoji: string
  title: string
  description: string
  metric: keyof ProgressStats
  goal: number
}

export const BADGES: BadgeDef[] = [
  { id: 'first-session', emoji: '🚀', title: 'Birinchi qadam', description: 'Birinchi mashg‘ulotni tugating', metric: 'sessions', goal: 1 },
  { id: 'words-25', emoji: '🌱', title: 'Nihol', description: '25 ta so‘z o‘rganing', metric: 'learnedWords', goal: 25 },
  { id: 'words-100', emoji: '🌿', title: 'Yuzlik', description: '100 ta so‘z o‘rganing', metric: 'learnedWords', goal: 100 },
  { id: 'words-250', emoji: '🌳', title: 'So‘z bog‘i', description: '250 ta so‘z o‘rganing', metric: 'learnedWords', goal: 250 },
  { id: 'words-500', emoji: '🏔️', title: 'Yarim yo‘l', description: '500 ta so‘z o‘rganing', metric: 'learnedWords', goal: 500 },
  { id: 'words-1000', emoji: '👑', title: 'Mingta so‘z', description: 'Barcha 1000 so‘zni o‘rganing', metric: 'learnedWords', goal: 1000 },
  { id: 'mastered-50', emoji: '💎', title: 'Mustahkam', description: '50 ta so‘zni to‘liq o‘zlashtiring', metric: 'masteredWords', goal: 50 },
  { id: 'streak-3', emoji: '🔥', title: 'Uch kun', description: '3 kunlik streak', metric: 'streakBest', goal: 3 },
  { id: 'streak-7', emoji: '🏅', title: 'Bir hafta', description: '7 kunlik streak', metric: 'streakBest', goal: 7 },
  { id: 'streak-30', emoji: '🏆', title: 'Bir oy', description: '30 kunlik streak', metric: 'streakBest', goal: 30 },
  { id: 'first-spoken', emoji: '🎙️', title: 'Birinchi ovoz', description: 'Birinchi gapni ovoz chiqarib ayting', metric: 'spoken', goal: 1 },
  { id: 'spoken-50', emoji: '📣', title: 'Gapdon', description: '50 marta ovoz chiqarib gapiring', metric: 'spoken', goal: 50 },
  { id: 'first-sentence', emoji: '✍️', title: 'Muallif', description: 'Birinchi o‘z gapingizni saqlang', metric: 'sentences', goal: 1 },
  { id: 'sentences-25', emoji: '📓', title: 'Daftar egasi', description: '25 ta o‘z gapingizni yozing', metric: 'sentences', goal: 25 },
  { id: 'first-scene', emoji: '🎬', title: 'Premyera', description: 'Birinchi kino sahnasini tugating', metric: 'scenesDone', goal: 1 },
  { id: 'scenes-10', emoji: '🍿', title: 'Kinoman', description: '10 ta sahnani tugating', metric: 'scenesDone', goal: 10 },
  { id: 'scenes-40', emoji: '🌟', title: 'Barcha sahnalar', description: '40 ta sahnaning hammasini ko‘ring', metric: 'scenesDone', goal: 40 },
  { id: 'patterns-10', emoji: '🧱', title: 'Gap quruvchi', description: '10 ta andozani mashq qiling', metric: 'patternsPracticed', goal: 10 },
  { id: 'first-boss', emoji: '🐉', title: 'Boss yengildi', description: 'Birinchi mavzu boss-quizidan o‘ting', metric: 'bossesPassed', goal: 1 },
  { id: 'bosses-5', emoji: '⚔️', title: 'Besh toj', description: '5 ta mavzu boss-quizidan o‘ting', metric: 'bossesPassed', goal: 5 },
  { id: 'lessons-25', emoji: '🗺️', title: 'Birinchi bosqich', description: '25 ta darsni tugating', metric: 'lessonsDone', goal: 25 },
  { id: 'challenge-1', emoji: '🎯', title: 'Haftalik g‘olib', description: 'Haftalik vazifani bajaring', metric: 'challengesDone', goal: 1 },
]

export interface BadgeStatus extends BadgeDef {
  earned: boolean
  value: number
  progress: number
}

export function badgeStatuses(stats: ProgressStats): BadgeStatus[] {
  return BADGES.map((b) => {
    const value = stats[b.metric]
    return { ...b, value, earned: value >= b.goal, progress: Math.min(1, value / b.goal) }
  })
}

export function earnedBadgeIds(stats: ProgressStats): string[] {
  return badgeStatuses(stats).filter((b) => b.earned).map((b) => b.id)
}

/** Yangi qo'lga kiritilgan badge'lar (oldin ko'rilmaganlari). */
export function newlyEarned(stats: ProgressStats, seen: readonly string[]): BadgeDef[] {
  const s = new Set(seen)
  return BADGES.filter((b) => stats[b.metric] >= b.goal && !s.has(b.id))
}
