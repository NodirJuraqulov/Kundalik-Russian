import type { Grade } from '../srs'

export type SessionMode = 'tezkor' | 'tanaffus' | 'uyda' | 'lesson' | 'boss' | 'bonus'

export type Section = 'review' | 'new' | 'pattern' | 'builder' | 'produce' | 'speak' | 'scene' | 'quiz' | 'bonus'

interface Base {
  id: string
  section: Section
}

export interface FlashcardStep extends Base { kind: 'flashcard'; wordId: string; fresh: boolean }
export interface ChoiceStep extends Base { kind: 'mc'; wordId: string; dir: 'ru-uz' | 'uz-ru'; options: string[] }
export interface ListeningStep extends Base { kind: 'listening'; wordId: string; options: string[] }
export interface TypeStep extends Base { kind: 'type'; wordId: string }
export interface MatchStep extends Base { kind: 'match'; wordIds: string[] }
export interface OrderStep extends Base { kind: 'order'; ru: string; uz: string; extra: string[]; wordId?: string; patternId?: string }
export interface GapStep extends Base { kind: 'gap'; text: string; full: string; uz: string; answer: string; options: string[]; wordId?: string }
export interface UzRuStep extends Base { kind: 'uz-ru'; ru: string; uz: string; extra: string[]; patternId?: string; wordId?: string }
export interface RuUzStep extends Base { kind: 'ru-uz'; ru: string; options: string[]; answer: number; patternId?: string }
export interface DialogueStep extends Base {
  kind: 'dialogue'
  sceneId: string
  context: Array<{ speaker: string; ru: string; uz: string }>
  options: string[]
  answer: number
}
export interface SpeakStep extends Base { kind: 'speak'; ru: string; uz: string; patternId?: string }
export interface PatternStep extends Base { kind: 'pattern'; patternId: string; review: boolean }
export interface ProduceStep extends Base { kind: 'produce'; patternId: string; prompts: string[] }
export interface SceneStep extends Base { kind: 'scene'; sceneId: string }

export type Step =
  | FlashcardStep
  | ChoiceStep
  | ListeningStep
  | TypeStep
  | MatchStep
  | OrderStep
  | GapStep
  | UzRuStep
  | RuUzStep
  | DialogueStep
  | SpeakStep
  | PatternStep
  | ProduceStep
  | SceneStep

export type StepKind = Step['kind']

/** Qadam id va bo'limsiz (qurish paytida). Union bo'yicha taqsimlanadi. */
export type StepDraft = Step extends infer S ? (S extends Step ? Omit<S, 'id' | 'section'> : never) : never

export interface StepResult {
  stepId: string
  correct: boolean | null
  grade?: Grade
  /** Ushbu qadamda olingan XP. */
  xp: number
}

export interface SessionState {
  v: 1
  id: string
  mode: SessionMode
  title: string
  /** Dars yoki boss uchun maqsad (dars raqami / mavzu). */
  target?: string
  seed: number
  createdAt: number
  updatedAt: number
  steps: Step[]
  index: number
  results: StepResult[]
  /** Bir marta qayta navbatga qo'yilgan qadamlar (asl id). */
  requeued: string[]
  xp: number
  bonus: boolean
  newWordIds: string[]
  reviewedWordIds: string[]
  patternIds: string[]
  /** Sessiyada aytilgan/yozilgan gaplar — xulosa ekranida "Endi siz ayta olasiz". */
  canSay: string[]
  activeMs: number
  finished: boolean
}

export const SESSION_VERSION = 1

export const MODE_INFO: Record<SessionMode, { title: string; minutes: string; emoji: string }> = {
  tezkor: { title: 'Tezkor', minutes: '3–5 daq', emoji: '⚡' },
  tanaffus: { title: 'Tanaffus', minutes: '10–15 daq', emoji: '☕' },
  uyda: { title: 'Uyda', minutes: '25–30 daq', emoji: '🛋️' },
  lesson: { title: 'Dars', minutes: '12–15 daq', emoji: '📘' },
  boss: { title: 'Boss quiz', minutes: '5 daq', emoji: '🐉' },
  bonus: { title: 'Bonus raund', minutes: '2 daq', emoji: '🎁' },
}
