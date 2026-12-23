import { newlyEarned } from '../core/badges'
import { dayKey } from '../core/dates'
import { derive } from '../core/derive'
import { course } from '../content/load'
import { LOCAL, setLocal } from '../data/db'
import { useProgress } from '../stores/progress'

export const SEEN_LEVEL = 'seenLevel'

/** Import yoki qayta boshlashdan keyin — eski yutuqlar uchun qayta tabrik ko'rsatmaslik. */
export async function resetSeenAchievements(): Promise<void> {
  const d = derive(useProgress.getState().items, course, dayKey(), Date.now())
  await setLocal(LOCAL.seenBadges, newlyEarned(d.stats, []).map((b) => b.id))
  await setLocal(SEEN_LEVEL, d.level.level)
}
