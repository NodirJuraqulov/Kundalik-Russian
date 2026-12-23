import type { SrsCard } from './srs'
import type { DayKey } from './dates'

/**
 * Barcha progress — bitta umumiy "item" modeli. Har bir item mustaqil sinxronlanadi
 * (per-item last-write-wins, updatedAt bo'yicha).
 *
 * Kalitlar:
 *   w:<wordId>      — so'z kartasi (SRS)
 *   p:<patternId>   — andoza kartasi (SRS)
 *   s:<uuid>        — "Mening gaplarim" yozuvi
 *   day:<YYYY-MM-DD>— kunlik faollik (XP, daqiqa, ...)
 *   scene:<id>      — Kino sahnasi natijasi
 *   boss:<topic>    — mavzu boss-quiz natijasi
 *   lesson:<n>      — dars tugatilgan
 *   flag:<name>     — bir martalik belgilar (birinchi gapirish va h.k.)
 */
export type ItemKind = 'card' | 'sentence' | 'day' | 'scene' | 'boss' | 'lesson' | 'flag'

export interface Item<T = unknown> {
  key: string
  kind: ItemKind
  data: T
  updatedAt: number
  deleted?: boolean
}

export interface DayStats {
  xp: number
  /** Mashq vaqti, ms. */
  ms: number
  reviews: number
  newWords: number
  sessions: number
  spoken: number
  sentences: number
  scenes: number
  correct: number
  answered: number
}

export const EMPTY_DAY: DayStats = {
  xp: 0, ms: 0, reviews: 0, newWords: 0, sessions: 0, spoken: 0, sentences: 0, scenes: 0, correct: 0, answered: 0,
}

export interface Sentence {
  id: string
  text: string
  uz?: string
  patternId?: string
  favorite: boolean
  createdAt: number
  /** Ovoz yozuvi faqat shu qurilmada saqlanadi (local store). */
  hasAudio?: boolean
}

export interface SceneResult {
  completedAt: number
  best: number
  total: number
  times: number
}

export interface BossResult {
  best: number
  total: number
  passed: boolean
  at: number
}

export interface LessonResult {
  completedAt: number
}

export type CardItem = Item<SrsCard>
export type DayItem = Item<DayStats>

export const keys = {
  word: (id: string) => `w:${id}`,
  pattern: (id: string) => `p:${id}`,
  sentence: (id: string) => `s:${id}`,
  day: (d: DayKey) => `day:${d}`,
  scene: (id: string) => `scene:${id}`,
  boss: (topic: string) => `boss:${topic}`,
  lesson: (n: number) => `lesson:${n}`,
  flag: (name: string) => `flag:${name}`,
}

export function kindOfKey(key: string): ItemKind {
  const prefix = key.slice(0, key.indexOf(':'))
  switch (prefix) {
    case 'w':
    case 'p':
      return 'card'
    case 's':
      return 'sentence'
    case 'day':
      return 'day'
    case 'scene':
      return 'scene'
    case 'boss':
      return 'boss'
    case 'lesson':
      return 'lesson'
    default:
      return 'flag'
  }
}
