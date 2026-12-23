import type { TopicId } from '../../content/types'
import { TOPICS } from '../../content/meta'
import { currentLesson, buildSession, stepWordIds, type BuildContext } from '../../core/session/build'
import type { SessionMode, SessionState, Step } from '../../core/session/types'
import type { SrsCard } from '../../core/srs'
import { course, stagesForKeys, useContent } from '../../stores/content'
import { useProgress } from '../../stores/progress'
import { useSession } from '../../stores/session'

/** Progressdagi kartalar (o'chirilmaganlari). */
export function currentCards(): Record<string, SrsCard> {
  const out: Record<string, SrsCard> = {}
  for (const [k, it] of Object.entries(useProgress.getState().items)) {
    if (it.kind === 'card' && !it.deleted) out[k] = it.data as SrsCard
  }
  return out
}

export function scenesDone(): string[] {
  return Object.values(useProgress.getState().items)
    .filter((i) => i.kind === 'scene' && !i.deleted)
    .map((i) => i.key.slice('scene:'.length))
}

/** Kontekst uchun kerakli kontentni yuklaydi (bosqich bo'yicha lazy). */
export async function buildContext(opts: { needScenes?: boolean; allWords?: boolean } = {}): Promise<BuildContext> {
  const cards = currentCards()
  const content = useContent.getState()
  const wordIds = Object.keys(cards).filter((k) => k.startsWith('w:')).map((k) => k.slice(2))
  // Joriy dars raqami uchun so'zlarning o'zi kerak emas — kartalar yetarli
  const lessonN = (() => {
    for (const l of course.lessons) if (l.wordIds.some((id) => !cards[`w:${id}`])) return l.n
    return course.lessons.length
  })()
  await Promise.all([
    opts.allWords ? content.ensureAllWords() : content.ensureStages(stagesForKeys(wordIds, lessonN)),
    content.ensurePatterns(),
    opts.needScenes ? content.ensureScenes() : Promise.resolve([]),
  ])
  const c = useContent.getState()
  return {
    now: Date.now(),
    seed: (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0,
    course,
    words: c.words,
    patterns: c.patterns ?? [],
    scenes: c.scenes ?? undefined,
    cards,
    scenesDone: scenesDone(),
  }
}

export interface LaunchOptions {
  lessonN?: number
  topic?: TopicId
  bonus?: boolean
}

function needsScenes(mode: SessionMode, opts: LaunchOptions): boolean {
  if (mode === 'uyda') return true
  if (mode === 'lesson' && (opts.lessonN ?? 0) > 75) return true
  return false
}

/** Yangi sessiya quradi va do'konga yozadi. */
export async function launchSession(mode: SessionMode, opts: LaunchOptions = {}): Promise<SessionState> {
  const ctx = await buildContext({ needScenes: needsScenes(mode, opts) || mode === 'lesson', allWords: mode === 'boss' })
  const lessonN = mode === 'lesson' ? opts.lessonN ?? currentLesson(ctx).n : undefined
  if (lessonN) {
    // Dars so'zlari boshqa bosqichda bo'lishi mumkin (oldinga sakrash)
    const stage = lessonN <= 25 ? 1 : lessonN <= 50 ? 2 : lessonN <= 75 ? 3 : 4
    await useContent.getState().ensureStages([stage])
    ctx.words = useContent.getState().words
  }
  const title = opts.topic ? TOPICS[opts.topic].title : ''
  const state = buildSession(mode, ctx, { lessonN, topic: opts.topic, bonus: opts.bonus }, title)
  if (opts.bonus) state.bonus = true
  useSession.getState().start(state)
  return state
}

/** Tiklangan sessiya uchun kerakli kontent yuklanganini ta'minlaydi. */
export async function ensureSessionContent(s: SessionState): Promise<void> {
  const ids = new Set<string>()
  let scenes = false
  for (const step of s.steps) {
    for (const id of stepWordIds(step)) ids.add(id)
    if (step.kind === 'scene' || step.kind === 'dialogue') scenes = true
    if ('wordId' in step && step.wordId) ids.add(step.wordId)
  }
  const stages = Array.from(new Set(Array.from(ids).map((id) => course.wordStage[id]).filter((x): x is 1 | 2 | 3 | 4 => !!x)))
  const c = useContent.getState()
  await Promise.all([c.ensureStages(stages), c.ensurePatterns(), scenes ? c.ensureScenes() : Promise.resolve([])])
}

/** Kunning vaqtiga qarab aqlli tavsiya. */
export function suggestedMode(date = new Date()): Extract<SessionMode, 'tezkor' | 'tanaffus' | 'uyda'> {
  const h = date.getHours()
  const weekend = date.getDay() === 0 || date.getDay() === 6
  if (h >= 19 || h < 1) return 'uyda'
  if (weekend && h >= 10) return 'uyda'
  if (h < 9) return 'tezkor'
  return 'tanaffus'
}

export function stepUsesWord(step: Step): string | undefined {
  return 'wordId' in step ? step.wordId : undefined
}
