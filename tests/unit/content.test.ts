import { describe, expect, it } from 'vitest'
import { readContent } from '../../scripts/content-lib'
import type { Pattern, Scene, Word } from '../../src/content/types'
import { MIN_REDUCED, validateExtras, validateLessons, validatePatterns, validateScenes, validateWords } from '../../src/content/validate'

const raw = readContent()

describe('kontent validatorlari — haqiqiy kontent', () => {
  it('1000 so‘z: 20 mavzu × 50, xatosiz', () => {
    const r = validateWords(raw.words)
    expect(r.errors).toEqual([])
    expect(Object.values(raw.words).flat()).toHaveLength(1000)
  })
  it('60+ andoza', () => {
    expect(validatePatterns(raw.patterns).errors).toEqual([])
    expect(raw.patterns.length).toBeGreaterThanOrEqual(60)
  })
  it('100 dars, 4 bosqich', () => {
    expect(validateLessons(raw.lessons, raw.patterns, raw.scenes, raw.words).errors).toEqual([])
  })
  it('40 sahna va 30+ tez nutq shakli', () => {
    expect(validateScenes(raw.scenes).errors).toEqual([])
    const forms = new Set(raw.scenes.flatMap((s) => s.reduced.map((r) => r.form.toLowerCase())))
    expect(forms.size).toBeGreaterThanOrEqual(MIN_REDUCED)
  })
  it('60+ fakt va kun iboralari', () => {
    expect(validateExtras(raw.facts, raw.phrases).errors).toEqual([])
  })
})

describe('kontent validatorlari — xatolarni ushlaydi', () => {
  const w = raw.words.basics![0]!
  it('so‘z misolida so‘zning o‘zi bo‘lmasa yoki uzunligi noto‘g‘ri bo‘lsa', () => {
    const bad: Word[] = [{ ...w, exampleRu: 'This sentence is about something else entirely.' }]
    expect(validateWords({ basics: bad }, false).errors.join('\n')).toMatch(/hello|misol/i)
    const long: Word[] = [{ ...w, exampleRu: 'Hello my dear friend, how are you doing on this fine day?' }]
    expect(validateWords({ basics: long }, false).errors.length).toBeGreaterThan(0)
  })
  it('takror id va noto‘g‘ri daraja', () => {
    const r = validateWords({ basics: [w, { ...w }, { ...w, id: 'x', ru: 'x', level: 7 as 1 }] }, false)
    expect(r.errors.length).toBeGreaterThanOrEqual(2)
  })
  it('andozada 6 misol va 3 xato bo‘lishi shart', () => {
    const p = raw.patterns[0] as Pattern
    const r = validatePatterns([{ ...p, examples: p.examples.slice(0, 3), mistakes: [] }], false)
    expect(r.errors.length).toBeGreaterThanOrEqual(2)
  })
  it('sahna iborasi matnda bo‘lishi kerak', () => {
    const s = raw.scenes[0] as Scene
    const r = validateScenes([{ ...s, phrases: [{ ru: 'completely missing phrase', uz: 'x' }] }], false)
    expect(r.errors.join('\n')).toMatch(/completely missing phrase/)
  })
})
