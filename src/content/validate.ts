import { matchesCheck } from '../core/studio'
import { containsTarget, normalize, plainRu, STRESS } from '../core/text'
import { PARTS_OF_SPEECH, TOPIC_IDS, type DailyPhrase, type Fact, type LessonDef, type Pattern, type Scene, type TopicId, type Word } from './types'

export interface Report {
  errors: string[]
  warnings: string[]
}

export const WORDS_PER_TOPIC = 50
export const LESSON_COUNT = 100
export const MIN_PATTERNS = 75
export const SCENE_COUNT = 40
export const MIN_FACTS = 60
export const MIN_REDUCED = 35

const TRANSLIT: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p',
  р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: 'j', э: 'e', ю: 'yu', я: 'ya',
}

/** Kirill so'zdan barqaror lotin id: "Ско́лько сто́ит?" → "skoljko-stoit". "ь" → j: брат/брать ajralib tursin. */
export function slugify(ru: string): string {
  return plainRu(ru, 'm')
    .toLowerCase()
    .replace(/[а-яё]/g, (c) => TRANSLIT[c] ?? '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

const UNSTRESSED = new Set(['нибудь'])
const RU_VOWELS = /[аеёиоуыэюя]/gi

/** Matn tuzilishidagi xatolar: urg'usiz ko'p bo'g'inli so'z, noto'g'ri {erkak|ayol} belgisi. */
export function markupProblems(ru: string): string[] {
  const out: string[] = []
  const withoutGender = ru.replace(/\{([^{}|]*)\|([^{}|]*)\}/g, '$1 $2')
  if (/[{}|]/.test(withoutGender)) out.push(`jins belgisi buzilgan: "${ru}"`)
  if (/\u0301/.test(ru) && ru.split(STRESS).slice(0, -1).some((part) => !/[аеёиоуыэюя]$/i.test(part))) out.push(`urg‘u unlidan keyin emas: "${ru}"`)
  if (/[а-яё]'|[a-z][а-яё]|[а-яё][a-z]/i.test(ru)) out.push(`aralash belgi: "${ru}"`)
  // Defisli so'zlarda (кто-нибудь) har bo'lak alohida: urg'usiz yuklamalar xato emas
  for (const w of withoutGender.match(/(?:[А-Яа-яЁё]|\u0301)+/g) ?? []) {
    if (UNSTRESSED.has(w.toLowerCase())) continue
    const vowels = w.match(RU_VOWELS)?.length ?? 0
    if (vowels > 1 && !w.includes(STRESS) && !/ё/i.test(w)) out.push(`urg‘u qo‘yilmagan: "${w}"`)
  }
  return out
}

const TEMPLATE_CODE = /\{(x(:(gen|dat|acc|ins|pre|ipf|pf|f|n|pl))?|vna|agr:[^{}|]+\|[^{}|]+\|[^{}|]+\|[^{}|]+|[^{}|:]+\|[^{}|:]+)\}/g

export function wordCount(s: string): number {
  return s.trim().split(/\s+/).filter(Boolean).length
}

export function validateWords(byTopic: Partial<Record<TopicId, Word[]>>, strict = true): Report {
  const errors: string[] = []
  const warnings: string[] = []
  const seenId = new Map<string, string>()
  const seenRu = new Map<string, string>()
  for (const topic of TOPIC_IDS) {
    const list = byTopic[topic]
    if (!list) {
      if (strict) errors.push(`[${topic}] mavzu fayli yo‘q`)
      continue
    }
    if (strict && list.length !== WORDS_PER_TOPIC) errors.push(`[${topic}] ${list.length} ta so‘z (kerak: ${WORDS_PER_TOPIC})`)
    list.forEach((w, i) => {
      const at = `[${topic}#${i + 1} ${w.ru ?? '?'}]`
      for (const f of ['id', 'ru', 'uz', 'partOfSpeech', 'topic', 'level', 'emoji', 'exampleRu', 'exampleUz'] as const) {
        if (w[f] === undefined || w[f] === null || String(w[f]).trim() === '') errors.push(`${at} "${f}" maydoni bo‘sh`)
      }
      if (w.topic !== topic) errors.push(`${at} topic "${w.topic}" fayl nomiga mos emas`)
      if (w.id !== slugify(w.ru)) errors.push(`${at} id "${w.id}" kutilgan "${slugify(w.ru)}"`)
      if (![1, 2, 3, 4].includes(w.level)) errors.push(`${at} level 1-4 bo‘lishi kerak`)
      if (!(PARTS_OF_SPEECH as readonly string[]).includes(w.partOfSpeech)) errors.push(`${at} partOfSpeech noto‘g‘ri: ${w.partOfSpeech}`)
      const prevId = seenId.get(w.id)
      if (prevId) errors.push(`${at} id takrorlangan (${prevId})`)
      seenId.set(w.id, at)
      const ruKey = w.ru.trim().toLowerCase()
      const prevRu = seenRu.get(ruKey)
      if (prevRu) errors.push(`${at} so‘z takrorlangan (${prevRu})`)
      seenRu.set(ruKey, at)
      const wc = wordCount(w.exampleRu)
      if (wc < 3 || wc > 10) errors.push(`${at} misol ${wc} so‘zli (3-10 bo‘lishi kerak): "${w.exampleRu}"`)
      if (!containsTarget(w.exampleRu, w)) errors.push(`${at} misolda so‘zning o‘zi yo‘q: "${w.exampleRu}"`)
      for (const m of [...markupProblems(w.ru), ...markupProblems(w.exampleRu)]) errors.push(`${at} ${m}`)
      if (w.partOfSpeech === 'noun') {
        if (!w.gender) errors.push(`${at} otning jinsi yo‘q`)
        if (!w.indeclinable && w.cases && w.cases.length !== 5) errors.push(`${at} kelishiklar ${w.cases.length} ta (5 kerak)`)
      }
      if (w.partOfSpeech === 'verb') {
        if (!w.aspect) errors.push(`${at} fe’l aspekti yo‘q`)
        if (w.forms && w.forms.length !== 3) errors.push(`${at} я/ты/они shakllari 3 ta bo‘lishi kerak`)
      }
      if (w.partOfSpeech === 'adjective' && w.adj && w.adj.length !== 3) errors.push(`${at} sifat shakllari 3 ta bo‘lishi kerak`)
      const meanings = w.uz.split(/[;,]/).filter((x) => x.trim())
      if (meanings.length > 3) errors.push(`${at} tarjimada 3 tadan ko‘p ma’no`)
      if (w.note && w.note.length > 140) warnings.push(`${at} izoh juda uzun (${w.note.length})`)
      if (!/[.!?]["”]?$/.test(w.exampleRu.trim())) warnings.push(`${at} misol tinish belgisi bilan tugamaydi`)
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
      if (!e.ru?.trim() || !e.uz?.trim()) errors.push(`${at} misol ${j + 1} bo‘sh`)
      if (!matchesCheck(e.ru, p.check)) errors.push(`${at} misol ${j + 1} andozaga mos emas: "${e.ru}"`)
      for (const m of markupProblems(e.ru)) errors.push(`${at} misol ${j + 1}: ${m}`)
      const wc = wordCount(e.ru)
      if (wc < 3 || wc > 11) warnings.push(`${at} misol ${j + 1} uzunligi ${wc}`)
    })
    p.mistakes?.forEach((m, j) => {
      if (!m.wrong?.trim() || !m.right?.trim() || !m.why?.trim()) errors.push(`${at} xato ${j + 1} to‘liq emas`)
      for (const x of markupProblems(m.right)) errors.push(`${at} xato ${j + 1}: ${x}`)
      if (m.wrong === m.right) errors.push(`${at} xato ${j + 1}: noto‘g‘ri va to‘g‘ri bir xil`)
    })
    if (!p.studio) errors.push(`${at} studio yo‘q`)
    else {
      if (p.studio.slot !== 'none' && !p.studio.template.includes('{x')) errors.push(`${at} studio shablonida {x} yo‘q`)
      for (const t of [p.studio.template, ...p.studio.alternatives]) {
        if (/[{}]/.test(t.replace(TEMPLATE_CODE, ''))) errors.push(`${at} shablonda noto‘g‘ri kod: ${t}`)
      }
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
    if (s.lines.length < 7 || s.lines.length > 9) errors.push(`${at} ${s.lines.length} qator (7-9 kerak)`)
    const speakers = new Set(s.speakers.map((x) => x.id))
    s.lines.forEach((l, j) => {
      if (!speakers.has(l.speaker)) errors.push(`${at} qator ${j + 1}: noma’lum so‘zlovchi ${l.speaker}`)
      if (!l.ru.trim() || !l.uz.trim()) errors.push(`${at} qator ${j + 1} bo‘sh`)
      for (const m of markupProblems(l.ru)) errors.push(`${at} qator ${j + 1}: ${m}`)
    })
    const allText = s.lines.map((l) => normalize(plainRu(l.ru, 'm'))).join(' ')
    if (s.phrases.length < 2) errors.push(`${at} kamida 2 ta ibora kerak`)
    s.phrases.forEach((p) => {
      if (!allText.includes(normalize(plainRu(p.ru, 'm')))) errors.push(`${at} ibora sahnada yo‘q: "${p.ru}"`)
    })
    if (!s.reduced.length) errors.push(`${at} tez nutq izohi yo‘q`)
    s.reduced.forEach((r) => {
      reduced.add(r.form.toLowerCase())
      if (!r.full.trim() || !r.example.trim() || !r.uz.trim()) errors.push(`${at} tez nutq "${r.form}" to‘liq emas`)
    })
    if (s.quiz.length < 3) errors.push(`${at} kamida 3 ta savol kerak`)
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
    for (const m of [...markupProblems(p.ru), ...markupProblems(p.example)]) errors.push(`[ibora ${p.id}] ${m}`)
    if (!p.ru.trim() || !p.uz.trim() || !p.example.trim() || !p.exampleUz.trim()) errors.push(`[ibora ${p.id}] to‘liq emas`)
  }
  return { errors, warnings }
}
