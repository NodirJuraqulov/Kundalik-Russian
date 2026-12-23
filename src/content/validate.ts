import { matchesCheck } from '../core/studio'
import { containsTarget } from '../core/text'
import { PARTS_OF_SPEECH, TOPIC_IDS, type DailyPhrase, type Fact, type LessonDef, type Pattern, type Scene, type TopicId, type Word } from './types'

export interface Report {
  errors: string[]
  warnings: string[]
}

export const WORDS_PER_TOPIC = 50
export const LESSON_COUNT = 100
export const MIN_PATTERNS = 60
export const SCENE_COUNT = 40
export const MIN_FACTS = 60
export const MIN_REDUCED = 30

export function slugify(en: string): string {
  return en
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function wordCount(s: string): number {
  return s.trim().split(/\s+/).filter(Boolean).length
}

export function validateWords(byTopic: Partial<Record<TopicId, Word[]>>, strict = true): Report {
  const errors: string[] = []
  const warnings: string[] = []
  const seenId = new Map<string, string>()
  const seenEn = new Map<string, string>()
  for (const topic of TOPIC_IDS) {
    const list = byTopic[topic]
    if (!list) {
      if (strict) errors.push(`[${topic}] mavzu fayli yo‘q`)
      continue
    }
    if (strict && list.length !== WORDS_PER_TOPIC) errors.push(`[${topic}] ${list.length} ta so‘z (kerak: ${WORDS_PER_TOPIC})`)
    list.forEach((w, i) => {
      const at = `[${topic}#${i + 1} ${w.en ?? '?'}]`
      for (const f of ['id', 'en', 'uz', 'partOfSpeech', 'topic', 'level', 'emoji', 'exampleEn', 'exampleUz'] as const) {
        if (w[f] === undefined || w[f] === null || String(w[f]).trim() === '') errors.push(`${at} "${f}" maydoni bo‘sh`)
      }
      if (w.topic !== topic) errors.push(`${at} topic "${w.topic}" fayl nomiga mos emas`)
      if (w.id !== slugify(w.en)) errors.push(`${at} id "${w.id}" kutilgan "${slugify(w.en)}"`)
      if (![1, 2, 3, 4].includes(w.level)) errors.push(`${at} level 1-4 bo‘lishi kerak`)
      if (!(PARTS_OF_SPEECH as readonly string[]).includes(w.partOfSpeech)) errors.push(`${at} partOfSpeech noto‘g‘ri: ${w.partOfSpeech}`)
      const prevId = seenId.get(w.id)
      if (prevId) errors.push(`${at} id takrorlangan (${prevId})`)
      seenId.set(w.id, at)
      const enKey = w.en.trim().toLowerCase()
      const prevEn = seenEn.get(enKey)
      if (prevEn) errors.push(`${at} so‘z takrorlangan (${prevEn})`)
      seenEn.set(enKey, at)
      const wc = wordCount(w.exampleEn)
      if (wc < 4 || wc > 9) errors.push(`${at} misol ${wc} so‘zli (4-9 bo‘lishi kerak): "${w.exampleEn}"`)
      if (!containsTarget(w.exampleEn, w.en)) errors.push(`${at} misolda so‘zning o‘zi yo‘q: "${w.exampleEn}"`)
      const meanings = w.uz.split(/[;,]/).filter((x) => x.trim())
      if (meanings.length > 3) errors.push(`${at} tarjimada 3 tadan ko‘p ma’no`)
      if (w.note && w.note.length > 140) warnings.push(`${at} izoh juda uzun (${w.note.length})`)
      if (!/[.!?]["”]?$/.test(w.exampleEn.trim())) warnings.push(`${at} misol tinish belgisi bilan tugamaydi`)
      if (!/[.!?]["”]?$/.test(w.exampleUz.trim())) warnings.push(`${at} o‘zbekcha misol tinish belgisi bilan tugamaydi`)
    })
  }
  return { errors, warnings }
}

export function validatePatterns(patterns: Pattern[], strict = true): Report {
  const errors: string[] = []
  const warnings: string[] = []
  if (strict && patterns.length < MIN_PATTERNS) errors.push(`Andozalar ${patterns.length} ta (kamida ${MIN_PATTERNS})`)
  const ids = new Set<string>()
  patterns.forEach((p, i) => {
    const at = `[pattern ${p.id ?? i}]`
    if (!p.id || ids.has(p.id)) errors.push(`${at} id bo‘sh yoki takrorlangan`)
    ids.add(p.id)
    if (p.order !== i + 1) errors.push(`${at} order ${p.order}, kutilgan ${i + 1}`)
    for (const f of ['title', 'formula', 'explanation'] as const) if (!p[f]?.trim()) errors.push(`${at} "${f}" bo‘sh`)
    if (p.examples?.length !== 6) errors.push(`${at} ${p.examples?.length ?? 0} ta misol (kerak: 6)`)
    if (p.mistakes?.length !== 3) errors.push(`${at} ${p.mistakes?.length ?? 0} ta xato (kerak: 3)`)
    if (p.prompts?.length !== 2) errors.push(`${at} ${p.prompts?.length ?? 0} ta topshiriq (kerak: 2)`)
    if (!p.check?.length) errors.push(`${at} check bo‘laklari yo‘q`)
    if (p.explanation && p.explanation.length > 360) warnings.push(`${at} izoh uzun (${p.explanation.length})`)
    p.examples?.forEach((e, j) => {
      if (!e.en?.trim() || !e.uz?.trim()) errors.push(`${at} misol ${j + 1} bo‘sh`)
      if (!matchesCheck(e.en, p.check)) errors.push(`${at} misol ${j + 1} andozaga mos emas: "${e.en}"`)
      const wc = wordCount(e.en)
      if (wc < 3 || wc > 11) warnings.push(`${at} misol ${j + 1} uzunligi ${wc}`)
    })
    p.mistakes?.forEach((m, j) => {
      if (!m.wrong?.trim() || !m.right?.trim() || !m.why?.trim()) errors.push(`${at} xato ${j + 1} to‘liq emas`)
      if (m.wrong === m.right) errors.push(`${at} xato ${j + 1}: noto‘g‘ri va to‘g‘ri bir xil`)
    })
    if (!p.studio) errors.push(`${at} studio yo‘q`)
    else {
      if (p.studio.slot !== 'none' && !p.studio.template.includes('{x')) errors.push(`${at} studio shablonida {x} yo‘q`)
      for (const alt of p.studio.alternatives) if (p.studio.slot !== 'none' && !alt.includes('{x')) errors.push(`${at} muqobil shablonda {x} yo‘q: ${alt}`)
    }
  })
  return { errors, warnings }
}

export function validateLessons(lessons: LessonDef[], patterns: Pattern[], scenes: Scene[], byTopic: Partial<Record<TopicId, Word[]>>, strict = true): Report {
  const errors: string[] = []
  const warnings: string[] = []
  if (strict && lessons.length !== LESSON_COUNT) errors.push(`Darslar ${lessons.length} ta (kerak: ${LESSON_COUNT})`)
  const pIds = new Set(patterns.map((p) => p.id))
  const sIds = new Set(scenes.map((s) => s.id))
  const combos = new Set<string>()
  lessons.forEach((l, i) => {
    const at = `[dars ${l.n}]`
    if (l.n !== i + 1) errors.push(`${at} raqam ketma-ket emas`)
    if (!l.title?.trim() || !l.emoji?.trim()) errors.push(`${at} sarlavha yoki emoji yo‘q`)
    if (!(TOPIC_IDS as readonly string[]).includes(l.topic)) errors.push(`${at} mavzu noto‘g‘ri: ${l.topic}`)
    if (l.chunk < 0 || l.chunk > 4) errors.push(`${at} chunk 0-4 bo‘lishi kerak`)
    const key = `${l.topic}:${l.chunk}`
    if (combos.has(key)) errors.push(`${at} ${key} takrorlangan`)
    combos.add(key)
    const words = byTopic[l.topic]
    if (strict && (!words || words.length < (l.chunk + 1) * 10)) errors.push(`${at} ${key} uchun so‘zlar yetarli emas`)
    if (strict && !pIds.has(l.patternId)) errors.push(`${at} andoza topilmadi: ${l.patternId}`)
    if (l.sceneId && strict && !sIds.has(l.sceneId)) errors.push(`${at} sahna topilmadi: ${l.sceneId}`)
    if (strict && l.n > 75 && !l.sceneId) errors.push(`${at} Kino bosqichidagi darsga sahna biriktirilmagan`)
  })
  return { errors, warnings }
}

export function validateScenes(scenes: Scene[], strict = true): Report {
  const errors: string[] = []
  const warnings: string[] = []
  if (strict && scenes.length !== SCENE_COUNT) errors.push(`Sahnalar ${scenes.length} ta (kerak: ${SCENE_COUNT})`)
  const ids = new Set<string>()
  const reduced = new Set<string>()
  scenes.forEach((s) => {
    const at = `[sahna ${s.id}]`
    if (ids.has(s.id)) errors.push(`${at} id takrorlangan`)
    ids.add(s.id)
    if (s.lines.length < 6 || s.lines.length > 10) errors.push(`${at} ${s.lines.length} qator (6-10 kerak)`)
    const speakers = new Set(s.speakers.map((x) => x.id))
    s.lines.forEach((l, j) => {
      if (!speakers.has(l.speaker)) errors.push(`${at} qator ${j + 1}: noma’lum so‘zlovchi ${l.speaker}`)
      if (!l.en.trim() || !l.uz.trim()) errors.push(`${at} qator ${j + 1} bo‘sh`)
    })
    const allText = s.lines.map((l) => l.en.toLowerCase()).join(' ')
    if (s.phrases.length < 2) errors.push(`${at} kamida 2 ta ibora kerak`)
    s.phrases.forEach((p) => {
      if (!allText.includes(p.en.toLowerCase().replace(/[.!?]$/, ''))) errors.push(`${at} ibora sahnada yo‘q: "${p.en}"`)
    })
    if (!s.reduced.length) errors.push(`${at} tez nutq izohi yo‘q`)
    s.reduced.forEach((r) => {
      reduced.add(r.form.toLowerCase())
      if (!r.full.trim() || !r.example.trim() || !r.uz.trim()) errors.push(`${at} tez nutq "${r.form}" to‘liq emas`)
    })
    if (s.quiz.length < 2) errors.push(`${at} kamida 2 ta savol kerak`)
    s.quiz.forEach((q, j) => {
      if (q.answer < 0 || q.answer >= q.options.length) errors.push(`${at} savol ${j + 1}: javob indeksi noto‘g‘ri`)
      if (new Set(q.options).size !== q.options.length) errors.push(`${at} savol ${j + 1}: variantlar takrorlangan`)
    })
  })
  if (strict && reduced.size < MIN_REDUCED) errors.push(`Tez nutq shakllari ${reduced.size} ta (kamida ${MIN_REDUCED})`)
  return { errors, warnings }
}

export function validateExtras(facts: Fact[], phrases: DailyPhrase[], strict = true): Report {
  const errors: string[] = []
  const warnings: string[] = []
  if (strict && facts.length < MIN_FACTS) errors.push(`Faktlar ${facts.length} ta (kamida ${MIN_FACTS})`)
  if (strict && phrases.length < 60) errors.push(`Kun iboralari ${phrases.length} ta (kamida 60)`)
  const fIds = new Set<string>()
  for (const f of facts) {
    if (fIds.has(f.id)) errors.push(`[fakt ${f.id}] takrorlangan`)
    fIds.add(f.id)
    if (!f.text.trim() || !f.emoji.trim()) errors.push(`[fakt ${f.id}] bo‘sh`)
  }
  const pIds = new Set<string>()
  for (const p of phrases) {
    if (pIds.has(p.id)) errors.push(`[ibora ${p.id}] takrorlangan`)
    pIds.add(p.id)
    if (!p.en.trim() || !p.uz.trim() || !p.example.trim() || !p.exampleUz.trim()) errors.push(`[ibora ${p.id}] to‘liq emas`)
  }
  return { errors, warnings }
}
