export const TOPIC_IDS = [
  'basics',
  'chunks',
  'people',
  'home',
  'food',
  'routine',
  'time',
  'shopping',
  'transport',
  'work',
  'tech',
  'feelings',
  'health',
  'weather',
  'city',
  'plans',
  'motion',
  'describing',
  'travel',
  'freetime',
] as const

export type TopicId = (typeof TOPIC_IDS)[number]

export const PARTS_OF_SPEECH = [
  'noun',
  'verb',
  'adjective',
  'adverb',
  'phrase',
  'pronoun',
  'preposition',
  'conjunction',
  'interjection',
  'number',
  'particle',
  'question word',
] as const

export type PartOfSpeech = (typeof PARTS_OF_SPEECH)[number]
export type Level = 1 | 2 | 3 | 4

export interface Word {
  id: string
  ru: string
  uz: string
  partOfSpeech: PartOfSpeech
  topic: TopicId
  level: Level
  emoji: string
  exampleRu: string
  exampleUz: string
  note?: string
  /** Ot jinsi; pl — faqat ko'plikda ishlatiladigan (деньги, часы). */
  gender?: NounGender
  animate?: boolean
  indeclinable?: boolean
  /** Noodatiy ko'plik (город → города́) va qaratqich (день → дня). */
  plural?: string
  genitive?: string
  /** Kelishiklar tartibi: gen, dat, acc, ins, pre. */
  cases?: string[]
  /** Joy otlari: "qayerda" savoliga в yoki на bilan javob beradi. */
  place?: 'в' | 'на'
  /** Studiyada qaysi bo'sh joyga mos: Дайте… (thing), У меня есть… (own), Я иду в… (place). none — taklif qilinmaydi. */
  use?: 'thing' | 'own' | 'person' | 'place' | 'none'
  aspect?: Aspect
  /** Aspekt jufti (bir nechta bo'lsa "/" bilan). */
  pair?: string
  /** я / ты / они shakllari (hozirgi yoki kelasi zamon). */
  forms?: string[]
  /** Sifat: ayol, o'rta, ko'plik shakllari. */
  adj?: string[]
  /** Javob sifatida qabul qilinadigan boshqa variantlar. */
  accept?: string[]
  /** Misolda uchraydigan noodatiy shakllar (идти → шёл). */
  also?: string[]
}

export type NounGender = 'm' | 'f' | 'n' | 'pl'
export type NounCase = 'gen' | 'dat' | 'acc' | 'ins' | 'pre'
export type Aspect = 'ipf' | 'pf' | 'both'

export interface Example {
  ru: string
  uz: string
}

export interface Mistake {
  wrong: string
  right: string
  why: string
}

export type SlotType = 'verb' | 'noun' | 'adjective' | 'none'

export interface StudioSpec {
  /** "{x}" o'rniga tanlangan so'z kerakli shaklda qo'yiladi (kodlar: core/studio.ts → fillTemplate). */
  template: string
  slot: SlotType
  alternatives: string[]
  /** Ma'no bo'yicha: joy / shaxs / sotib olinadigan narsa / "menda bor" bo'ladigan narsa / har qanday aniq ot. */
  only?: 'place' | 'person' | 'thing' | 'own' | 'any'
}

export interface Pattern {
  id: string
  order: number
  title: string
  formula: string
  level: Level
  explanation: string
  examples: Example[]
  mistakes: Mistake[]
  prompts: string[]
  /** O'z gapini tekshirish: kichik harfdagi bo'laklardan biri gapda bo'lishi kerak. */
  check: string[]
  studio: StudioSpec
}

export interface SceneLine {
  speaker: string
  ru: string
  uz: string
}

export interface ReducedForm {
  form: string
  full: string
  example: string
  uz: string
}

export interface QuizQuestion {
  q: string
  options: string[]
  answer: number
}

export interface Scene {
  id: string
  title: string
  emoji: string
  place: string
  level: Level
  speakers: Array<{ id: string; name: string; voice: 'a' | 'b' }>
  lines: SceneLine[]
  phrases: Example[]
  reduced: ReducedForm[]
  quiz: QuizQuestion[]
}

export interface Fact {
  id: string
  emoji: string
  text: string
}

export interface DailyPhrase {
  id: string
  ru: string
  uz: string
  example: string
  exampleUz: string
  note?: string
}

export type StageId = 1 | 2 | 3 | 4

export interface LessonDef {
  n: number
  title: string
  emoji: string
  topic: TopicId
  /** Mavzu ichidagi 10 talik bo'lak (0..4). */
  chunk: number
  patternId: string
  /** Kino bosqichida darsga biriktirilgan sahna. */
  sceneId?: string
}

export interface Lesson extends LessonDef {
  stage: StageId
  wordIds: string[]
  /** Andoza oldin o'tilgan bo'lsa — takrorlash. */
  patternReview: boolean
}

export interface StageInfo {
  id: StageId
  title: string
  subtitle: string
  emoji: string
  from: number
  to: number
}

export interface TopicInfo {
  id: TopicId
  title: string
  emoji: string
  hue: 'brand' | 'leaf' | 'sun' | 'sky' | 'berry' | 'plum'
}

export interface StageBundle {
  stage: StageId
  words: Word[]
}

export interface Course {
  lessons: Lesson[]
  /** Har bir mavzudagi so'z id'lari (foydalilik tartibida). */
  topicWords: Record<TopicId, string[]>
  /** So'z -> global foydalilik o'rni (0 = eng foydali). */
  wordRank: Record<string, number>
  /** So'z -> bosqich (lazy yuklash uchun). */
  wordStage: Record<string, StageId>
  /** So'z -> dars raqami. */
  wordLesson: Record<string, number>
  totalWords: number
}
