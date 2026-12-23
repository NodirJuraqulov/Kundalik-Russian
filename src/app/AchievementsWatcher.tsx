import { useEffect, useRef } from 'react'
import { newlyEarned } from '../core/badges'
import { challengeForWeek, challengeProgress } from '../core/challenge'
import { weekStart } from '../core/dates'
import { getLocal, LOCAL, setLocal } from '../data/db'
import { cue } from '../services/feedback'
import { useDerived } from '../stores/derived'
import { hasFlag, setFlag } from '../stores/progress'
import { useSession } from '../stores/session'
import { burstConfetti, useUi } from '../stores/ui'

import { SEEN_LEVEL } from './achievements'

/**
 * Yangi badge, daraja va haftalik vazifa bajarilishini kuzatadi.
 * Sessiya davomida xalaqit bermaydi — tabriklar sessiya tugagach ko'rsatiladi.
 */
export function AchievementsWatcher() {
  const d = useDerived()
  const inSession = useSession((s) => !!s.active)
  const seen = useRef<{ badges: string[]; level: number } | null>(null)

  useEffect(() => {
    let alive = true
    void Promise.all([getLocal<string[]>(LOCAL.seenBadges), getLocal<number>(SEEN_LEVEL)]).then(([badges, level]) => {
      if (!alive) return
      // Birinchi ishga tushishda (yoki import'dan keyin) — jim sinxronlash
      seen.current = { badges: badges ?? newlyEarned(d.stats, []).map((b) => b.id), level: level ?? d.level.level }
      if (!badges) void setLocal(LOCAL.seenBadges, seen.current.badges)
      if (level === undefined) void setLocal(SEEN_LEVEL, seen.current.level)
    })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const s = seen.current
    if (!s || inSession) return
    const celebrate = useUi.getState().celebrate
    let party = false
    // Haftalik vazifa
    const ch = challengeForWeek(d.todayKey)
    const flag = `challenge-${weekStart(d.todayKey)}`
    if (challengeProgress(ch, d.days, d.todayKey) >= ch.goal && !hasFlag(flag)) {
      setFlag(flag, ch.id)
      celebrate({ emoji: '🎯', title: 'Haftalik vazifa bajarildi!', text: `“${ch.title}” — qoyil! Keyingi hafta yangi vazifa bo‘ladi.` })
      party = true
    }
    const fresh = newlyEarned(d.stats, s.badges)
    for (const b of fresh) celebrate({ emoji: b.emoji, title: `Yangi nishon: ${b.title}`, text: b.description })
    if (fresh.length) {
      s.badges = [...s.badges, ...fresh.map((b) => b.id)]
      void setLocal(LOCAL.seenBadges, s.badges)
      party = true
    }
    if (d.level.level > s.level) {
      celebrate({ emoji: '⭐', title: `${d.level.level}-daraja!`, text: `Endi siz — “${d.level.title}”. Keyingisi: “${d.level.nextTitle}”.` })
      s.level = d.level.level
      void setLocal(SEEN_LEVEL, s.level)
      party = true
      cue('levelup')
    }
    if (party) burstConfetti()
  }, [d, inSession])

  return null
}
