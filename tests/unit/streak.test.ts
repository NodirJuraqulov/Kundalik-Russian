import { describe, expect, it } from 'vitest'
import { addDays } from '../../src/core/dates'
import { computeStreak, MAX_FREEZES, streakMessage } from '../../src/core/streak'

const TODAY = '2026-03-20'
const range = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i))

describe('streak', () => {
  it('bo‘sh tarix', () => {
    const s = computeStreak([], TODAY)
    expect(s).toMatchObject({ current: 0, best: 0, status: 'none', freezes: 0 })
  })

  it('bugun bajarilgan', () => {
    const s = computeStreak(range(addDays(TODAY, -2), 3), TODAY)
    expect(s).toMatchObject({ current: 3, status: 'done-today' })
  })

  it('kecha bajarilgan — kutmoqda, uzilmagan', () => {
    const s = computeStreak(range(addDays(TODAY, -4), 4), TODAY)
    expect(s).toMatchObject({ current: 4, status: 'pending' })
  })

  it('har 7 kunda 1 muzlatish, ko‘pi bilan 2', () => {
    expect(computeStreak(range(addDays(TODAY, -6), 7), TODAY).freezes).toBe(1)
    expect(computeStreak(range(addDays(TODAY, -13), 14), TODAY).freezes).toBe(2)
    expect(computeStreak(range(addDays(TODAY, -27), 28), TODAY).freezes).toBe(MAX_FREEZES)
  })

  it('muzlatish bir kunlik bo‘shliqni yopadi', () => {
    // 7 kun, 1 kun o'tkazildi, keyin bugun
    const days = [...range(addDays(TODAY, -8), 7), TODAY]
    const s = computeStreak(days, TODAY)
    expect(s.current).toBe(8)
    expect(s.freezes).toBe(0)
    expect(s.frozenDays).toEqual([addDays(TODAY, -1)])
  })

  it('bugun hali mashq qilinmagan, lekin muzlatish himoya qiladi', () => {
    const days = range(addDays(TODAY, -8), 7) // oxirgisi 2 kun oldin
    const s = computeStreak(days, TODAY)
    expect(s.status).toBe('protected')
    expect(s.pendingFreezeCost).toBe(1)
    expect(s.current).toBe(7)
  })

  it('muzlatishsiz uzilish — yumshoq qayta boshlash, eng yaxshisi saqlanadi', () => {
    const days = range(addDays(TODAY, -10), 3)
    const s = computeStreak(days, TODAY)
    expect(s.status).toBe('reset')
    expect(s.current).toBe(0)
    expect(s.previous).toBe(3)
    expect(s.best).toBe(3)
    expect(streakMessage(s)).toContain('3 kunlik')
    expect(streakMessage(s)).not.toMatch(/afsus|yo‘qotdingiz|uyat/i)
  })

  it('kelajakdagi va takror kunlar hisobga olinmaydi', () => {
    const s = computeStreak([TODAY, TODAY, addDays(TODAY, 3)], TODAY)
    expect(s.current).toBe(1)
    expect(s.totalDays).toBe(1)
  })

  it('barcha holatlar uchun mehribon xabar bor', () => {
    for (const days of [[], [TODAY], [addDays(TODAY, -1)], range(addDays(TODAY, -8), 7), [addDays(TODAY, -5)]]) {
      expect(streakMessage(computeStreak(days, TODAY)).length).toBeGreaterThan(10)
    }
  })
})
