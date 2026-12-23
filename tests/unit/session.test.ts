import { describe, expect, it } from 'vitest'
import { DAY } from '../../src/core/dates'
import { buildBoss, buildLesson, buildSession, buildTanaffus, buildTezkor, buildUyda, currentLesson, nextNewWordIds } from '../../src/core/session/build'
import { accuracy, advance, currentStep, progress, recordResult, restoreSession, serializeSession } from '../../src/core/session/runner'
import type { SessionState, StepKind } from '../../src/core/session/types'
import { markKnown, review, type SrsCard } from '../../src/core/srs'
import { makeContext, NOW } from './fixtures'

function playAll(s: SessionState, correct: (i: number) => boolean | null = () => true): SessionState {
  let cur = s
  let guard = 0
  while (!cur.finished && guard++ < 500) {
    const step = currentStep(cur)!
    cur = recordResult(cur, { stepId: step.id, correct: correct(cur.index), xp: 1 }, NOW)
    cur = advance(cur, NOW, 1000)
  }
  return cur
}

describe('sessiya qurish', () => {
  it('Tanaffus: takrorlash + yangi so‘zlar + andoza + o‘z gapi', async () => {
    const ctx = await makeContext()
    const s = buildTanaffus(ctx)
    const kinds = new Set(s.steps.map((x) => x.kind))
    expect(s.mode).toBe('tanaffus')
    for (const k of ['flashcard', 'match', 'mc', 'listening', 'type', 'pattern', 'produce'] as StepKind[]) expect(kinds).toContain(k)
    expect(new Set(s.steps.map((x) => x.id)).size).toBe(s.steps.length)
  })

  it('Uyda: gapirish, kino sahnasi va dialog qo‘shiladi', async () => {
    const s = buildUyda(await makeContext())
    const kinds = new Set(s.steps.map((x) => x.kind))
    for (const k of ['speak', 'scene', 'dialogue'] as StepKind[]) expect(kinds).toContain(k)
    expect(s.steps.length).toBeGreaterThan(buildTanaffus(await makeContext()).steps.length)
  })

  it('Tezkor: yangi foydalanuvchiga ham bo‘sh bo‘lmaydi, takrorlash bo‘lsa — takrorlash', async () => {
    const empty = buildTezkor(await makeContext())
    expect(empty.steps.length).toBeGreaterThanOrEqual(5)
    const cards: Record<string, SrsCard> = {}
    for (const id of (await makeContext()).course.topicWords.basics.slice(0, 6)) cards[`w:${id}`] = { ...review(undefined, 2, NOW - 10 * DAY), due: NOW - DAY }
    const ctx = await makeContext(cards)
    const s = buildTezkor(ctx)
    const reviews = s.steps.filter((x) => x.kind === 'flashcard' && !x.fresh)
    expect(reviews.length).toBe(5)
  })

  it('yangi so‘zlar kurs tartibida, ko‘rilganlar takrorlanmaydi', async () => {
    const ctx = await makeContext()
    const first = nextNewWordIds(ctx, 5)
    expect(first).toEqual(ctx.course.lessons[0]!.wordIds.slice(0, 5))
    const cards = Object.fromEntries(first.map((id) => [`w:${id}`, markKnown(undefined, NOW)]))
    const after = nextNewWordIds(await makeContext(cards), 5)
    expect(after.some((id) => first.includes(id))).toBe(false)
  })

  it('dars: 10 so‘z, andoza; Kino darsida sahna bor', async () => {
    const ctx = await makeContext()
    const l1 = buildLesson(ctx, 1)
    expect(l1.target).toBe('1')
    expect(l1.steps.filter((s) => s.kind === 'flashcard' && s.fresh)).toHaveLength(10)
    expect(l1.steps.some((s) => s.kind === 'pattern')).toBe(true)
    const l80 = buildLesson(ctx, 80)
    expect(l80.steps.some((s) => s.kind === 'scene')).toBe(true)
    expect(currentLesson(ctx).n).toBe(1)
  })

  it('boss: faqat o‘rganilgan so‘zlardan, ko‘pi bilan 12 savol', async () => {
    const ctx0 = await makeContext()
    const ids = ctx0.course.topicWords.food.slice(0, 20)
    const cards = Object.fromEntries(ids.map((id) => [`w:${id}`, markKnown(undefined, NOW)]))
    const s = buildBoss(await makeContext(cards), 'food', 'Ovqat')
    expect(s.steps).toHaveLength(12)
    expect(s.target).toBe('food')
    for (const st of s.steps) if ('wordId' in st && st.wordId) expect(ids).toContain(st.wordId)
  })

  it('bir xil seed — bir xil sessiya (deterministik)', async () => {
    const a = buildSession('tanaffus', await makeContext({}, 7))
    const b = buildSession('tanaffus', await makeContext({}, 7))
    expect(a.steps).toEqual(b.steps)
  })
})

describe('sessiya runner', () => {
  it('xato javob bir marta, 3 qadamdan keyin qaytadi', async () => {
    const s = buildTanaffus(await makeContext())
    const mcIndex = s.steps.findIndex((x) => x.kind === 'mc')
    let cur: SessionState = { ...s, index: mcIndex }
    const step = currentStep(cur)!
    cur = recordResult(cur, { stepId: step.id, correct: false, xp: 1 }, NOW)
    expect(cur.steps).toHaveLength(s.steps.length + 1)
    expect(cur.steps[mcIndex + 4]!.id).toBe(`${step.id}~r`)
    // qayta xato — yana qo'shilmaydi
    cur = { ...cur, index: mcIndex + 4 }
    cur = recordResult(cur, { stepId: `${step.id}~r`, correct: false, xp: 1 }, NOW)
    expect(cur.steps).toHaveLength(s.steps.length + 1)
  })

  it('bir qadamga ikki marta javob yozilmaydi', async () => {
    const s = buildTezkor(await makeContext())
    const st = currentStep(s)!
    const a = recordResult(s, { stepId: st.id, correct: true, xp: 2 }, NOW)
    const b = recordResult(a, { stepId: st.id, correct: true, xp: 2 }, NOW)
    expect(b.xp).toBe(2)
    expect(b.results).toHaveLength(1)
  })

  it('oxirigacha o‘ynash — tugaydi, aniqlik va vaqt hisoblanadi', async () => {
    const s = buildTanaffus(await makeContext())
    const done = playAll(s, (i) => (i % 4 === 0 ? false : true))
    expect(done.finished).toBe(true)
    expect(progress(done)).toBe(1)
    expect(accuracy(done)).toBeGreaterThan(0)
    expect(accuracy(done)).toBeLessThan(1)
    expect(done.activeMs).toBe(done.steps.length * 1000)
  })
})

describe('sessiyani davom ettirish (resume)', () => {
  it('serialize → restore — aynan shu joydan davom etadi', async () => {
    let s = buildTanaffus(await makeContext())
    for (let i = 0; i < 4; i++) {
      const st = currentStep(s)!
      s = advance(recordResult(s, { stepId: st.id, correct: true, xp: 3 }, NOW), NOW, 500)
    }
    const restored = restoreSession(JSON.parse(serializeSession(s)))
    expect(restored).not.toBeNull()
    expect(restored!.index).toBe(4)
    expect(restored!.xp).toBe(12)
    expect(currentStep(restored!)!.id).toBe(currentStep(s)!.id)
  })

  it('buzilgan, eski versiya yoki tugagan sessiya tiklanmaydi', async () => {
    const s = buildTezkor(await makeContext())
    expect(restoreSession(null)).toBeNull()
    expect(restoreSession('garbage')).toBeNull()
    expect(restoreSession({ ...s, v: 0 })).toBeNull()
    expect(restoreSession({ ...s, finished: true })).toBeNull()
    expect(restoreSession({ ...s, index: s.steps.length })).toBeNull()
    expect(restoreSession({ ...s, steps: [{ kind: 'mc' }] })).toBeNull()
    expect(restoreSession(s, () => false)).toBeNull()
  })
})
