import { describe, expect, it } from 'vitest'
import { DAY, MINUTE } from '../../src/core/dates'
import { cardStage, DUE_SLACK, FIRST_INTERVALS, isDue, isLearned, markKnown, mastery, MAX_INTERVAL, MIN_EASE, RELEARN_DELAY, review, sortByUrgency, type SrsCard } from '../../src/core/srs'

const T0 = Date.UTC(2026, 0, 10, 9, 0)

describe('SRS — birinchi uchrashuv', () => {
  it.each([0, 1, 2, 3] as const)('grade %i — boshlang‘ich interval', (g) => {
    const c = review(undefined, g, T0)
    expect(c.interval).toBe(FIRST_INTERVALS[g])
    expect(c.last).toBe(T0)
    expect(c.seen).toBe(T0)
    expect(c.reps).toBe(g === 0 ? 0 : 1)
  })

  it('Bilmadim — bir necha daqiqadan keyin qayta chiqadi', () => {
    const c = review(undefined, 0, T0)
    expect(c.due).toBe(T0 + RELEARN_DELAY)
    expect(isDue(c, T0 + 5 * MINUTE)).toBe(false)
    expect(isDue(c, T0 + 11 * MINUTE)).toBe(true)
  })

  it('kunlik interval — o‘sha kuni ertaroq ham chiqishi uchun slack bor', () => {
    const c = review(undefined, 2, T0)
    expect(c.due).toBe(T0 + 3 * DAY - DUE_SLACK)
  })
})

describe('SRS — takrorlash', () => {
  const learned = (): SrsCard => review(review(undefined, 2, T0), 2, T0 + 3 * DAY)

  it('Bildim — interval ease bo‘yicha o‘sadi', () => {
    const c1 = review(undefined, 2, T0)
    const c2 = review(c1, 2, T0 + 3 * DAY)
    expect(c2.interval).toBeGreaterThan(c1.interval)
    expect(c2.reps).toBe(2)
  })

  it('Oson — Bildim’dan uzunroq va ease oshadi', () => {
    const base = learned()
    const good = review(base, 2, T0 + 20 * DAY)
    const easy = review(base, 3, T0 + 20 * DAY)
    expect(easy.interval).toBeGreaterThan(good.interval)
    expect(easy.ease).toBeGreaterThan(base.ease)
  })

  it('Qiyin — ease kamayadi, interval sekin o‘sadi', () => {
    const base = learned()
    const hard = review(base, 1, T0 + 20 * DAY)
    expect(hard.ease).toBeLessThan(base.ease)
    expect(hard.interval).toBeLessThanOrEqual(Math.max(1, Math.round(base.interval * 1.2)))
  })

  it('unutilgan so‘z — lapse, interval 0 va ease pasayadi', () => {
    const base = learned()
    const lapsed = review(base, 0, T0 + 20 * DAY)
    expect(lapsed.interval).toBe(0)
    expect(lapsed.lapses).toBe(1)
    expect(lapsed.ease).toBeCloseTo(base.ease - 0.2)
    // qayta o'rganishda keyingi "Bildim" — 1 kun (lapse bo'lgani uchun)
    expect(review(lapsed, 2, T0 + 20 * DAY + 11 * MINUTE).interval).toBe(1)
  })

  it('ease pastki chegaradan tushmaydi, interval yuqori chegaradan oshmaydi', () => {
    let c = review(undefined, 1, T0)
    for (let i = 0; i < 30; i++) c = review(c, 1, T0 + i * DAY)
    expect(c.ease).toBeGreaterThanOrEqual(MIN_EASE)
    let e = review(undefined, 3, T0)
    for (let i = 0; i < 30; i++) e = review(e, 3, T0 + i * 400 * DAY)
    expect(e.interval).toBeLessThanOrEqual(MAX_INTERVAL)
  })
})

describe('SRS — “Buni bilaman” tezkor yo‘li', () => {
  it('yangi so‘z darhol 21 kunlik intervalga o‘tadi', () => {
    const c = markKnown(undefined, T0)
    expect(c.interval).toBe(21)
    expect(c.known).toBe(true)
    expect(isLearned(c)).toBe(true)
    expect(cardStage(c)).toBe('mastered')
  })
  it('uzun intervalni qisqartirmaydi', () => {
    const c = markKnown({ ...markKnown(undefined, T0), interval: 60 }, T0)
    expect(c.interval).toBe(60)
  })
})

describe('SRS — yordamchilar', () => {
  it('bosqich va mastery', () => {
    expect(cardStage(undefined)).toBe('new')
    expect(mastery(undefined)).toBe(0)
    const c = review(undefined, 2, T0)
    expect(cardStage(c)).toBe('familiar')
    expect(mastery(c)).toBeGreaterThan(0)
    expect(mastery(markKnown(undefined, T0))).toBe(1)
  })
  it('kechikkanlar birinchi', () => {
    const a = { id: 'a', card: { ...review(undefined, 2, T0), due: T0 - DAY } }
    const b = { id: 'b', card: { ...review(undefined, 2, T0), due: T0 - 10 * DAY } }
    expect(sortByUrgency([a, b], T0).map((x) => x.id)).toEqual(['b', 'a'])
  })
})
