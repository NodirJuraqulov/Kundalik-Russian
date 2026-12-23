import { describe, expect, it } from 'vitest'
import { EMPTY_DAY, type Item } from '../../src/core/items'
import { mergeDay, mergeItems, mergeOne, pickWinner } from '../../src/core/merge'
import { planSync } from '../../src/data/sync/plan'

const card = (key: string, interval: number, updatedAt: number, deleted = false): Item => ({ key, kind: 'card', data: { interval }, updatedAt, ...(deleted ? { deleted: true } : {}) })
const day = (key: string, xp: number, reviews: number, updatedAt: number): Item => ({ key, kind: 'day', data: { ...EMPTY_DAY, xp, reviews }, updatedAt })

describe('LWW birlashtirish', () => {
  it('yangiroq updatedAt yutadi', () => {
    expect(pickWinner(card('w:a', 1, 10), card('w:a', 5, 20)).data).toEqual({ interval: 5 })
    expect(pickWinner(card('w:a', 9, 30), card('w:a', 5, 20)).data).toEqual({ interval: 9 })
  })
  it('teng vaqtda o‘chirish (tombstone) yutadi, so‘ng barqaror tanlov', () => {
    expect(pickWinner(card('s:x', 1, 10), card('s:x', 1, 10, true)).deleted).toBe(true)
    const a = card('w:a', 1, 10)
    const b = card('w:a', 2, 10)
    expect(pickWinner(a, b)).toBe(pickWinner(b, a))
  })
  it('kunlik faollik maydon bo‘yicha maksimum bilan qo‘shiladi', () => {
    const m = mergeOne(day('day:2026-03-01', 50, 3, 10), day('day:2026-03-01', 20, 9, 20))!
    expect(m.data).toMatchObject({ xp: 50, reviews: 9 })
    expect(m.updatedAt).toBe(20)
    expect(mergeDay({ ...EMPTY_DAY, ms: 5 }, { ...EMPTY_DAY, ms: 7 }).ms).toBe(7)
  })
  it('mergeItems — qaysi tomonga nima yozilishi kerak', () => {
    const local = [card('w:a', 1, 10), card('w:b', 3, 50)]
    const remote = [card('w:a', 4, 20), card('w:c', 2, 5)]
    const r = mergeItems(local, remote)
    expect(r.merged.map((i) => i.key)).toEqual(['w:a', 'w:b', 'w:c'])
    expect(r.toLocal.map((i) => i.key).sort()).toEqual(['w:a', 'w:c'])
    expect(r.toRemote.map((i) => i.key)).toEqual(['w:b'])
  })
  it('idempotent va kommutativ', () => {
    const A = [card('w:a', 1, 10), day('day:d', 5, 1, 3)]
    const B = [card('w:a', 2, 11), day('day:d', 2, 4, 4)]
    const ab = mergeItems(A, B).merged
    const ba = mergeItems(B, A).merged
    expect(ab).toEqual(ba.map((i) => ({ ...i, kind: i.kind })).sort((x, y) => x.key.localeCompare(y.key)))
    const again = mergeItems(ab, ab)
    expect(again.toLocal).toHaveLength(0)
    expect(again.toRemote).toHaveLength(0)
  })
})

describe('planSync', () => {
  it('faqat oxirgi yuborishdan keyin o‘zgarganlarni yuboradi', () => {
    const local = [card('w:old', 1, 100), card('w:new', 2, 300)]
    const plan = planSync(local, [], 200)
    expect(plan.toRemote.map((i) => i.key)).toEqual(['w:new'])
    expect(plan.toLocal).toHaveLength(0)
  })
  it('serverdagi yangiroq o‘zgarish lokalga tushadi, eskisi esa tashlanadi', () => {
    const local = [card('w:a', 1, 100), card('w:b', 5, 500)]
    const remote = [card('w:a', 3, 400), card('w:b', 2, 450)]
    const plan = planSync(local, remote, 600)
    expect(plan.toLocal.map((i) => i.key)).toEqual(['w:a'])
    expect(plan.toRemote.map((i) => i.key)).toEqual(['w:b'])
  })
  it('ikki qurilmada bir kunlik faollik yo‘qolmaydi', () => {
    const plan = planSync([day('day:x', 30, 0, 100)], [day('day:x', 10, 8, 90)], 0)
    expect(plan.toLocal[0]!.data).toMatchObject({ xp: 30, reviews: 8 })
    expect(plan.toRemote[0]!.data).toMatchObject({ xp: 30, reviews: 8 })
  })
})
