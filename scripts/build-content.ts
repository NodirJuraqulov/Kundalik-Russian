/**
 * Kontentni ilova uchun tayyorlaydi:
 *   src/content/generated/course.json   — darslar, so'z tartibi, bosqich xaritasi (asosiy bundle'da)
 *   src/content/generated/stage-N.json  — bosqich bo'yicha so'zlar (lazy)
 *   src/content/generated/patterns.json, scenes.json, extras.json (lazy)
 * O'zbekcha matnlarda apostroflar chiroyli shaklga keltiriladi.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { stageOfLesson } from '../src/content/meta'
import { TOPIC_IDS, type Course, type Lesson, type StageId, type TopicId, type Word } from '../src/content/types'
import { GEN_DIR, prettyUz, readContent } from './content-lib'

const c = readContent()
mkdirSync(GEN_DIR, { recursive: true })

const words: Word[] = []
const byId = new Map<string, Word>()
for (const t of TOPIC_IDS) {
  for (const w of c.words[t] ?? []) {
    const pretty: Word = { ...w, uz: prettyUz(w.uz), exampleUz: prettyUz(w.exampleUz), ...(w.note ? { note: prettyUz(w.note) } : {}) }
    words.push(pretty)
    byId.set(w.id, pretty)
  }
}

const seenPatterns = new Set<string>()
const lessons: Lesson[] = c.lessons.map((l) => {
  const list = c.words[l.topic] ?? []
  const wordIds = list.slice(l.chunk * 10, l.chunk * 10 + 10).map((w) => w.id)
  const patternReview = seenPatterns.has(l.patternId)
  seenPatterns.add(l.patternId)
  return { ...l, title: prettyUz(l.title), stage: stageOfLesson(l.n), wordIds, patternReview }
})

const topicWords = Object.fromEntries(TOPIC_IDS.map((t) => [t, (c.words[t] ?? []).map((w) => w.id)])) as Record<TopicId, string[]>
const wordRank: Record<string, number> = {}
const wordStage: Record<string, StageId> = {}
const wordLesson: Record<string, number> = {}
let rank = 0
for (const l of lessons) {
  for (const id of l.wordIds) {
    wordRank[id] = rank++
    wordStage[id] = l.stage
    wordLesson[id] = l.n
  }
}
// Darsga kirmagan so'zlar (qisman kontent paytida) oxirgi bosqichga
for (const w of words) {
  if (wordRank[w.id] === undefined) {
    wordRank[w.id] = rank++
    wordStage[w.id] = 4
  }
}

const course: Course = { lessons, topicWords, wordRank, wordStage, wordLesson, totalWords: words.length }
writeFileSync(join(GEN_DIR, 'course.json'), JSON.stringify(course))

for (const s of [1, 2, 3, 4] as StageId[]) {
  const list = words.filter((w) => wordStage[w.id] === s)
  writeFileSync(join(GEN_DIR, `stage-${s}.json`), JSON.stringify({ stage: s, words: list }))
}

const patterns = c.patterns.map((p) => ({
  ...p,
  title: prettyUz(p.title),
  explanation: prettyUz(p.explanation),
  examples: p.examples.map((e) => ({ ...e, uz: prettyUz(e.uz) })),
  mistakes: p.mistakes.map((m) => ({ ...m, why: prettyUz(m.why) })),
  prompts: p.prompts.map(prettyUz),
}))
writeFileSync(join(GEN_DIR, 'patterns.json'), JSON.stringify(patterns))

const scenes = c.scenes.map((s) => ({
  ...s,
  title: prettyUz(s.title),
  place: prettyUz(s.place),
  lines: s.lines.map((l) => ({ ...l, uz: prettyUz(l.uz) })),
  phrases: s.phrases.map((p) => ({ ...p, uz: prettyUz(p.uz) })),
  reduced: s.reduced.map((r) => ({ ...r, uz: prettyUz(r.uz) })),
  quiz: s.quiz.map((q) => ({ ...q, q: prettyUz(q.q), options: q.options.map((o) => (/[a-z]/.test(o) && /[‘'ʻ]/.test(o) && /\b(o|g)'/.test(o) ? prettyUz(o) : o)) })),
}))
writeFileSync(join(GEN_DIR, 'scenes.json'), JSON.stringify(scenes))

const extras = {
  facts: c.facts.map((f) => ({ ...f, text: prettyUz(f.text) })),
  phrases: c.phrases.map((p) => ({ ...p, uz: prettyUz(p.uz), exampleUz: prettyUz(p.exampleUz), ...(p.note ? { note: prettyUz(p.note) } : {}) })),
}
writeFileSync(join(GEN_DIR, 'extras.json'), JSON.stringify(extras))

console.log(`content:build → ${words.length} so‘z, ${lessons.length} dars, ${patterns.length} andoza, ${scenes.length} sahna, ${extras.facts.length} fakt, ${extras.phrases.length} ibora`)
