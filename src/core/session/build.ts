import type { Course, Lesson, Pattern, Scene, TopicId, Word } from '../../content/types'
import { createRng, hashString, sample, shuffle, type Rng } from '../rng'
import { isLearned, sortByUrgency, type SrsCard } from '../srs'
import { blankTarget, normalize, tokenize } from '../text'
import { SESSION_VERSION, type SessionMode, type SessionState, type Section, type Step, type StepDraft } from './types'

/** Sessiya qurish uchun kerak bo'lgan hamma narsa — sof funksiya, test qilinadi. */
export interface BuildContext {
  now: number
  seed: number
  course: Course
  /** Yuklangan so'zlar (bosqichlar bo'yicha). */
  words: Record<string, Word>
  patterns: Pattern[]
  scenes?: Scene[]
  /** item key -> SRS karta ("w:id", "p:id"). */
  cards: Record<string, SrsCard | undefined>
  /** Tugatilgan sahnalar. */
  scenesDone?: string[]
}

export interface BuildOptions {
  lessonN?: number
  topic?: TopicId
  bonus?: boolean
}

const SIZES = { review: 5, fresh: 5 }

class Builder {
  steps: Step[] = []
  private n = 0
  constructor(private prefix: string) {}
  add(section: Section, step: StepDraft) {
    this.n += 1
    this.steps.push({ ...step, id: `${this.prefix}${this.n}`, section } as Step)
  }
}

// ---------- tanlovchilar ----------

export function dueWordIds(ctx: BuildContext, limit: number): string[] {
  const due = Object.entries(ctx.cards)
    .filter(([k, c]) => k.startsWith('w:') && c && c.last > 0 && c.due <= ctx.now && ctx.words[k.slice(2)])
    .map(([k, c]) => ({ id: k.slice(2), card: c as SrsCard }))
  return sortByUrgency(due, ctx.now).slice(0, limit).map((x) => x.id)
}

/** Takrorlash uchun: avval muddati kelganlar, yetmasa — eng zaif o'rganilganlar. */
export function reviewWordIds(ctx: BuildContext, limit: number, rng: Rng): string[] {
  const due = dueWordIds(ctx, limit)
  if (due.length >= limit) return due
  const taken = new Set(due)
  const weak = Object.entries(ctx.cards)
    .filter(([k, c]) => k.startsWith('w:') && c && c.last > 0 && !taken.has(k.slice(2)) && ctx.words[k.slice(2)] && ctx.now - c.last > 30 * 60_000)
    .map(([k, c]) => ({ id: k.slice(2), score: (c as SrsCard).interval + rng() * 0.5 }))
    .sort((a, b) => a.score - b.score)
    .slice(0, limit - due.length)
    .map((x) => x.id)
  return [...due, ...weak]
}

export function nextNewWordIds(ctx: BuildContext, limit: number): string[] {
  const out: string[] = []
  for (const lesson of ctx.course.lessons) {
    for (const id of lesson.wordIds) {
      if (!ctx.cards[`w:${id}`] && ctx.words[id]) {
        out.push(id)
        if (out.length >= limit) return out
      }
    }
  }
  return out
}

export function currentLesson(ctx: BuildContext): Lesson {
  for (const lesson of ctx.course.lessons) {
    if (lesson.wordIds.some((id) => !ctx.cards[`w:${id}`])) return lesson
  }
  return ctx.course.lessons[ctx.course.lessons.length - 1] as Lesson
}

function patternById(ctx: BuildContext, id: string): Pattern | undefined {
  return ctx.patterns.find((p) => p.id === id)
}

/** Navbatdagi andoza: joriy darsniki; u mashq qilingan bo'lsa — kursdagi birinchi mashq qilinmagani; hammasi bo'lsa — eng muddati o'tgani. */
export function nextPattern(ctx: BuildContext): { pattern: Pattern; review: boolean } | null {
  if (!ctx.patterns.length) return null
  const lesson = currentLesson(ctx)
  const own = patternById(ctx, lesson.patternId)
  if (own && !ctx.cards[`p:${own.id}`]) return { pattern: own, review: false }
  for (const l of ctx.course.lessons) {
    const p = patternById(ctx, l.patternId)
    if (p && !ctx.cards[`p:${p.id}`]) return { pattern: p, review: false }
  }
  const sorted = ctx.patterns
    .filter((p) => ctx.cards[`p:${p.id}`])
    .sort((a, b) => (ctx.cards[`p:${a.id}`]?.due ?? 0) - (ctx.cards[`p:${b.id}`]?.due ?? 0))
  return sorted[0] ? { pattern: sorted[0], review: true } : { pattern: ctx.patterns[0] as Pattern, review: false }
}

function learnedWordIds(ctx: BuildContext): string[] {
  return Object.entries(ctx.cards)
    .filter(([k, c]) => k.startsWith('w:') && isLearned(c) && ctx.words[k.slice(2)])
    .map(([k]) => k.slice(2))
}

// ---------- mashq generatorlari ----------

function distractorWords(ctx: BuildContext, target: Word, n: number, rng: Rng): string[] {
  const all = Object.values(ctx.words).filter((w) => w.id !== target.id && w.uz !== target.uz && w.ru.toLowerCase() !== target.ru.toLowerCase())
  const sameTopic = all.filter((w) => w.topic === target.topic && w.partOfSpeech === target.partOfSpeech)
  const samePos = all.filter((w) => w.partOfSpeech === target.partOfSpeech)
  const picked: string[] = []
  for (const pool of [sameTopic, samePos, all]) {
    for (const w of shuffle(pool, rng)) {
      if (picked.length >= n) break
      if (!picked.includes(w.id)) picked.push(w.id)
    }
    if (picked.length >= n) break
  }
  return picked
}

function choiceOptions(ctx: BuildContext, w: Word, rng: Rng, n = 3): string[] {
  return shuffle([w.id, ...distractorWords(ctx, w, n, rng)], rng)
}

/** Chiplar uchun ortiqcha so'zlar: boshqa gaplardan, maqsad gapda yo'qlari. */
function extraChips(ctx: BuildContext, sentence: string, n: number, rng: Rng): string[] {
  const inSentence = new Set(tokenize(sentence).map(normalize))
  const pool = Object.values(ctx.words)
    .flatMap((w) => tokenize(w.exampleRu))
    .map((t) => t.replace(/[.,!?;:«»"…]/g, ''))
    .filter((t) => normalize(t).length > 1 && !t.includes('{') && !/^\p{Lu}/u.test(t) && !inSentence.has(normalize(t)))
  return sample(Array.from(new Set(pool)), n, rng)
}

function uzOptionsFor(_ctx: BuildContext, correctUz: string, rng: Rng, from: string[]): { options: string[]; answer: number } {
  const pool = Array.from(new Set(from.filter((u) => u !== correctUz)))
  const wrong = sample(pool, 2, rng)
  const options = shuffle([correctUz, ...wrong], rng)
  return { options, answer: options.indexOf(correctUz) }
}

function allPatternUz(ctx: BuildContext): string[] {
  return ctx.patterns.flatMap((p) => p.examples.map((e) => e.uz))
}

function addNewWordBlock(b: Builder, ctx: BuildContext, ids: string[], rng: Rng, opts: { matchEvery: number; checks: boolean }) {
  for (const id of ids) b.add('new', { kind: 'flashcard', wordId: id, fresh: true })
  for (let i = 0; i < ids.length; i += opts.matchEvery) {
    const group = ids.slice(i, i + opts.matchEvery)
    if (group.length >= 3) b.add('new', { kind: 'match', wordIds: group })
  }
  if (!opts.checks) return
  const order = shuffle(ids, rng)
  order.forEach((id, i) => {
    const w = ctx.words[id] as Word
    const k = i % 3
    if (k === 0) b.add('new', { kind: 'mc', wordId: id, dir: 'uz-ru', options: choiceOptions(ctx, w, rng) })
    else if (k === 1) b.add('new', { kind: 'listening', wordId: id, options: choiceOptions(ctx, w, rng) })
    else b.add('new', { kind: 'type', wordId: id })
  })
}

function addPatternBlock(b: Builder, ctx: BuildContext, p: Pattern, review: boolean, rng: Rng, count: number) {
  b.add('pattern', { kind: 'pattern', patternId: p.id, review })
  const ex = shuffle(p.examples, rng)
  const kinds = ['order', 'uz-ru', 'ru-uz', 'order', 'uz-ru'] as const
  for (let i = 0; i < Math.min(count, ex.length); i++) {
    const e = ex[i] as { ru: string; uz: string }
    const kind = kinds[i % kinds.length]
    if (kind === 'order') b.add('pattern', { kind: 'order', ru: e.ru, uz: e.uz, extra: extraChips(ctx, e.ru, 2, rng), patternId: p.id })
    else if (kind === 'uz-ru') b.add('pattern', { kind: 'uz-ru', ru: e.ru, uz: e.uz, extra: extraChips(ctx, e.ru, 3, rng), patternId: p.id })
    else {
      const { options, answer } = uzOptionsFor(ctx, e.uz, rng, [...p.examples.map((x) => x.uz), ...allPatternUz(ctx)])
      b.add('pattern', { kind: 'ru-uz', ru: e.ru, options, answer, patternId: p.id })
    }
  }
}

function addBuilderGame(b: Builder, ctx: BuildContext, wordIds: string[], rng: Rng, count: number) {
  const ids = shuffle(wordIds, rng).slice(0, count)
  ids.forEach((id, i) => {
    const w = ctx.words[id] as Word
    if (i % 2 === 0) {
      b.add('builder', { kind: 'order', ru: w.exampleRu, uz: w.exampleUz, extra: extraChips(ctx, w.exampleRu, 2, rng), wordId: w.id })
    } else {
      const gap = gapStepFor(ctx, w, rng)
      if (gap) b.add('builder', gap)
      else b.add('builder', { kind: 'uz-ru', ru: w.exampleRu, uz: w.exampleUz, extra: extraChips(ctx, w.exampleRu, 3, rng), wordId: w.id })
    }
  })
}

function commonSuffix(a: string, b: string): number {
  let n = 0
  while (n < a.length && n < b.length && a[a.length - 1 - n] === b[b.length - 1 - n]) n++
  return n
}

/**
 * Bo'sh joy: javob — so'zning gapdagi haqiqiy shakli (работе, купила). Chalg'ituvchilar ham boshqa misollardagi
 * tayyor shakllar: qo'shimchasi o'xshashlari oldinga olinadi, shunda javobni qo'shimchadan "topib" bo'lmaydi.
 */
function gapStepFor(ctx: BuildContext, w: Word, rng: Rng): StepDraft | null {
  const blank = blankTarget(w.exampleRu, w)
  if (!blank) return null
  const answer = normalize(blank.answer)
  const upper = /^\p{Lu}/u.test(blank.answer)
  const seen = new Set([answer])
  const wrong = distractorWords(ctx, w, 24, rng)
    .map((id) => {
      const d = ctx.words[id] as Word
      return blankTarget(d.exampleRu, d)?.answer ?? d.ru
    })
    .filter((t) => {
      const n = normalize(t)
      if (seen.has(n)) return false
      seen.add(n)
      return true
    })
    .map((t, i) => ({ t, i, score: commonSuffix(normalize(t), answer) }))
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, 3)
    .map(({ t }) => (upper ? t.charAt(0).toUpperCase() : t.charAt(0).toLowerCase()) + t.slice(1))
  return { kind: 'gap', text: blank.text, full: w.exampleRu, uz: w.exampleUz, answer: blank.answer, options: shuffle([blank.answer, ...wrong], rng), wordId: w.id }
}

function pickScene(ctx: BuildContext, rng: Rng, preferId?: string): Scene | undefined {
  if (!ctx.scenes?.length) return undefined
  if (preferId) {
    const s = ctx.scenes.find((x) => x.id === preferId)
    if (s) return s
  }
  const done = new Set(ctx.scenesDone ?? [])
  const fresh = ctx.scenes.filter((s) => !done.has(s.id))
  return fresh[0] ?? ctx.scenes[Math.floor(rng() * ctx.scenes.length)]
}

export function dialogueStepFor(ctx: BuildContext, scene: Scene, rng: Rng): StepDraft | null {
  if (!ctx.scenes || scene.lines.length < 3) return null
  const i = 1 + Math.floor(rng() * (scene.lines.length - 2))
  const context = scene.lines.slice(Math.max(0, i - 2), i + 1).map((l) => ({ speaker: speakerName(scene, l.speaker), ru: l.ru, uz: l.uz }))
  const correct = (scene.lines[i + 1] as { ru: string }).ru
  const others = ctx.scenes.filter((s) => s.id !== scene.id).flatMap((s) => s.lines.map((l) => l.ru))
  const wrong = sample(others.filter((o) => o !== correct && o.length < 70), 2, rng)
  const options = shuffle([correct, ...wrong], rng)
  return { kind: 'dialogue', sceneId: scene.id, context, options, answer: options.indexOf(correct) }
}

export function speakerName(scene: Scene, id: string): string {
  return scene.speakers.find((s) => s.id === id)?.name ?? id
}

function addReviewBlock(b: Builder, ids: string[]) {
  for (const id of ids) b.add('review', { kind: 'flashcard', wordId: id, fresh: false })
}

function addProduce(b: Builder, p: Pattern) {
  b.add('produce', { kind: 'produce', patternId: p.id, prompts: p.prompts })
}

function addSpeakingDrill(b: Builder, ctx: BuildContext, p: Pattern | undefined, wordIds: string[], rng: Rng) {
  const sentences: Array<{ ru: string; uz: string; patternId?: string }> = []
  if (p) sentences.push(...shuffle(p.examples, rng).slice(0, 2).map((e) => ({ ...e, patternId: p.id })))
  for (const id of shuffle(wordIds, rng)) {
    const w = ctx.words[id]
    if (w && sentences.length < 3) sentences.push({ ru: w.exampleRu, uz: w.exampleUz })
  }
  for (const s of sentences) b.add('speak', { kind: 'speak', ru: s.ru, uz: s.uz, patternId: s.patternId })
}

function quickGame(b: Builder, ctx: BuildContext, ids: string[], rng: Rng) {
  if (ids.length >= 4) b.add('bonus', { kind: 'match', wordIds: ids.slice(0, 5) })
  else if (ids[0]) b.add('bonus', { kind: 'listening', wordId: ids[0], options: choiceOptions(ctx, ctx.words[ids[0]] as Word, rng) })
}

// ---------- rejimlar ----------

function base(mode: SessionMode, title: string, ctx: BuildContext, steps: Step[], extra: Partial<SessionState> = {}): SessionState {
  return {
    v: SESSION_VERSION,
    id: `${mode}-${ctx.now.toString(36)}-${(ctx.seed >>> 0).toString(36)}`,
    mode,
    title,
    seed: ctx.seed,
    createdAt: ctx.now,
    updatedAt: ctx.now,
    steps,
    index: 0,
    results: [],
    requeued: [],
    xp: 0,
    bonus: false,
    newWordIds: [],
    reviewedWordIds: [],
    patternIds: [],
    canSay: [],
    activeMs: 0,
    finished: false,
    ...extra,
  }
}

export function buildTezkor(ctx: BuildContext): SessionState {
  const rng = createRng(ctx.seed)
  const b = new Builder('t')
  let ids = reviewWordIds(ctx, SIZES.review, rng)
  if (ids.length >= 3) {
    addReviewBlock(b, ids)
  } else {
    const fresh = nextNewWordIds(ctx, SIZES.review - ids.length)
    addReviewBlock(b, ids)
    for (const id of fresh) b.add('new', { kind: 'flashcard', wordId: id, fresh: true })
    ids = [...ids, ...fresh]
  }
  quickGame(b, ctx, ids, rng)
  return base('tezkor', 'Tezkor takrorlash', ctx, b.steps)
}

export function buildTanaffus(ctx: BuildContext, withHome = false): SessionState {
  const rng = createRng(ctx.seed)
  const b = new Builder(withHome ? 'u' : 'n')
  const review = reviewWordIds(ctx, SIZES.review, rng)
  addReviewBlock(b, review)
  const fresh = nextNewWordIds(ctx, SIZES.fresh)
  addNewWordBlock(b, ctx, fresh, rng, { matchEvery: 5, checks: true })
  const np = nextPattern(ctx)
  if (np) addPatternBlock(b, ctx, np.pattern, np.review, rng, 4)
  const gameWords = fresh.length >= 2 ? fresh : [...fresh, ...review]
  if (gameWords.length) addBuilderGame(b, ctx, gameWords, rng, 2)
  if (np) addProduce(b, np.pattern)
  if (withHome) {
    addSpeakingDrill(b, ctx, np?.pattern, [...fresh, ...review], rng)
    const scene = pickScene(ctx, rng)
    if (scene) {
      b.add('scene', { kind: 'scene', sceneId: scene.id })
    }
    const other = ctx.scenes?.length ? ctx.scenes[Math.floor(rng() * ctx.scenes.length)] : undefined
    const dlg = other ? dialogueStepFor(ctx, other, rng) : null
    if (dlg) b.add('scene', dlg)
  }
  return base(withHome ? 'uyda' : 'tanaffus', withHome ? 'Uydagi mashg‘ulot' : 'Tanaffus mashg‘uloti', ctx, b.steps)
}

export function buildUyda(ctx: BuildContext): SessionState {
  return buildTanaffus(ctx, true)
}

export function buildLesson(ctx: BuildContext, n: number): SessionState {
  const rng = createRng(ctx.seed)
  const lesson = ctx.course.lessons.find((l) => l.n === n)
  if (!lesson) throw new Error(`Dars topilmadi: ${n}`)
  const b = new Builder('l')
  const review = dueWordIds(ctx, 5).filter((id) => !lesson.wordIds.includes(id))
  addReviewBlock(b, review)
  const ids = lesson.wordIds.filter((id) => ctx.words[id])
  addNewWordBlock(b, ctx, ids, rng, { matchEvery: 5, checks: true })
  const p = patternById(ctx, lesson.patternId)
  if (p) addPatternBlock(b, ctx, p, lesson.patternReview, rng, 4)
  addBuilderGame(b, ctx, ids, rng, 2)
  if (p) addProduce(b, p)
  if (lesson.sceneId) {
    const scene = pickScene(ctx, rng, lesson.sceneId)
    if (scene) b.add('scene', { kind: 'scene', sceneId: scene.id })
  }
  return base('lesson', `${lesson.n}-dars: ${lesson.title}`, ctx, b.steps, { target: String(n) })
}

export const BOSS_QUESTIONS = 12
export const BOSS_PASS = 0.8

export function bossPool(ctx: BuildContext, topic: TopicId): string[] {
  const ids = ctx.course.topicWords[topic] ?? []
  return ids.filter((id) => ctx.words[id] && isLearned(ctx.cards[`w:${id}`]))
}

export function buildBoss(ctx: BuildContext, topic: TopicId, topicTitle: string): SessionState {
  const rng = createRng(ctx.seed ^ hashString(topic))
  const b = new Builder('b')
  const pool = shuffle(bossPool(ctx, topic), rng).slice(0, BOSS_QUESTIONS)
  pool.forEach((id, i) => {
    const w = ctx.words[id] as Word
    const k = i % 4
    if (k === 0) b.add('quiz', { kind: 'mc', wordId: id, dir: 'ru-uz', options: choiceOptions(ctx, w, rng) })
    else if (k === 1) b.add('quiz', { kind: 'listening', wordId: id, options: choiceOptions(ctx, w, rng) })
    else if (k === 2) b.add('quiz', { kind: 'type', wordId: id })
    else b.add('quiz', gapStepFor(ctx, w, rng) ?? { kind: 'mc', wordId: id, dir: 'uz-ru', options: choiceOptions(ctx, w, rng) })
  })
  return base('boss', `Boss: ${topicTitle}`, ctx, b.steps, { target: topic })
}

export function buildBonus(ctx: BuildContext, surprise: boolean): SessionState {
  const rng = createRng(ctx.seed)
  const b = new Builder('x')
  let ids = shuffle(learnedWordIds(ctx), rng).slice(0, 6)
  if (ids.length < 4) ids = [...ids, ...nextNewWordIds(ctx, 6 - ids.length)]
  const kinds = ['listening', 'mc', 'type', 'gap', 'mc', 'listening'] as const
  ids.forEach((id, i) => {
    const w = ctx.words[id] as Word
    const kind = kinds[i % kinds.length]
    if (kind === 'gap') b.add('bonus', gapStepFor(ctx, w, rng) ?? { kind: 'mc', wordId: id, dir: 'ru-uz', options: choiceOptions(ctx, w, rng) })
    else if (kind === 'type') b.add('bonus', { kind: 'type', wordId: id })
    else if (kind === 'listening') b.add('bonus', { kind: 'listening', wordId: id, options: choiceOptions(ctx, w, rng) })
    else b.add('bonus', { kind: 'mc', wordId: id, dir: i % 2 ? 'uz-ru' : 'ru-uz', options: choiceOptions(ctx, w, rng) })
  })
  return base('bonus', surprise ? 'Kutilmagan bonus raund!' : 'Yana bir raund', ctx, b.steps, { bonus: surprise })
}

export function buildSession(mode: SessionMode, ctx: BuildContext, opts: BuildOptions = {}, topicTitle = ''): SessionState {
  switch (mode) {
    case 'tezkor':
      return buildTezkor(ctx)
    case 'tanaffus':
      return buildTanaffus(ctx)
    case 'uyda':
      return buildUyda(ctx)
    case 'lesson':
      return buildLesson(ctx, opts.lessonN ?? currentLesson(ctx).n)
    case 'boss':
      if (!opts.topic) throw new Error('Boss uchun mavzu kerak')
      return buildBoss(ctx, opts.topic, topicTitle)
    case 'bonus':
      return buildBonus(ctx, !!opts.bonus)
  }
}

/** Qadam qaysi so'z/andoza/sahnaga tayanadi — resume paytida kontent yuklanganini tekshirish uchun. */
export function stepWordIds(step: Step): string[] {
  switch (step.kind) {
    case 'flashcard':
    case 'type':
      return [step.wordId]
    case 'mc':
    case 'listening':
      return [step.wordId, ...step.options]
    case 'match':
      return step.wordIds
    default:
      return []
  }
}
