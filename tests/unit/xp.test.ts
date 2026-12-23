import { describe, expect, it } from 'vitest'
import { badgeStatuses, BADGES, newlyEarned } from '../../src/core/badges'
import { challengeForWeek, challengeProgress, CHALLENGES } from '../../src/core/challenge'
import { coveragePercent, MAX_COVERAGE } from '../../src/core/coverage'
import { addDays, weekDays } from '../../src/core/dates'
import { EMPTY_DAY } from '../../src/core/items'
import { EMPTY_STATS } from '../../src/core/stats'
import { LEVEL_TITLES, levelForXp, xpForNext, xpToReach } from '../../src/core/xp'

describe('XP va darajalar', () => {
  it('formula: 100 + 60·(l−1)', () => {
    expect(xpForNext(1)).toBe(100)
    expect(xpForNext(2)).toBe(160)
    expect(xpToReach(3)).toBe(260)
  })
  it('chegaralar', () => {
    expect(levelForXp(0)).toMatchObject({ level: 1, intoLevel: 0, needed: 100 })
    expect(levelForXp(99).level).toBe(1)
    expect(levelForXp(100)).toMatchObject({ level: 2, intoLevel: 0 })
    expect(levelForXp(259).level).toBe(2)
    expect(levelForXp(260).level).toBe(3)
    expect(levelForXp(-50).level).toBe(1)
  })
  it('har darajaning o‘zbekcha nomi bor, oxiridan keyin ham', () => {
    expect(LEVEL_TITLES.length).toBeGreaterThanOrEqual(15)
    const far = levelForXp(xpToReach(LEVEL_TITLES.length + 3))
    expect(far.title).toMatch(/\d$/)
    expect(levelForXp(0).title).toBe(LEVEL_TITLES[0])
  })
  it('progress 0..1', () => {
    const l = levelForXp(150)
    expect(l.progress).toBeGreaterThan(0)
    expect(l.progress).toBeLessThan(1)
  })
})

describe('qamrov', () => {
  it('0 dan 85% gacha, eng foydali so‘zlar ko‘proq og‘irlikka ega', () => {
    expect(coveragePercent([], 1000)).toBe(0)
    expect(coveragePercent(Array.from({ length: 1000 }, (_, i) => i), 1000)).toBe(MAX_COVERAGE)
    expect(coveragePercent(Array.from({ length: 100 }, (_, i) => i), 1000)).toBeGreaterThan(coveragePercent(Array.from({ length: 100 }, (_, i) => 900 + i), 1000))
  })
})

describe('nishonlar va haftalik vazifa', () => {
  it('nishon holati va yangi qo‘lga kiritilganlar', () => {
    const stats = { ...EMPTY_STATS, sessions: 1, learnedWords: 30 }
    const earned = badgeStatuses(stats).filter((b) => b.earned).map((b) => b.id)
    expect(earned).toEqual(expect.arrayContaining(['first-session', 'words-25']))
    expect(newlyEarned(stats, ['first-session']).map((b) => b.id)).toEqual(['words-25'])
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length)
  })
  it('har hafta bir xil vazifa, haftalar bo‘yicha aylanadi', () => {
    const mon = '2026-03-16'
    expect(challengeForWeek(mon).id).toBe(challengeForWeek(addDays(mon, 6)).id)
    const ids = new Set(Array.from({ length: 16 }, (_, w) => challengeForWeek(addDays(mon, w * 7)).id))
    expect(ids.size).toBeGreaterThan(3)
    expect(CHALLENGES.length).toBeGreaterThanOrEqual(8)
  })
  it('vazifa progressi hafta kunlari bo‘yicha yig‘iladi', () => {
    const today = '2026-03-18'
    const days = Object.fromEntries(weekDays(today).map((d, i) => [d, { ...EMPTY_DAY, reviews: 10, xp: i < 3 ? 5 : 0 }]))
    const reviews = CHALLENGES.find((c) => c.metric === 'reviews')
    const active = CHALLENGES.find((c) => c.metric === 'activeDays')
    expect(challengeProgress(reviews!, days, today)).toBe(70)
    expect(challengeProgress(active!, days, today)).toBe(3)
  })
})
