import { DAY, MINUTE } from './dates'

/**
 * SM-2 uslubidagi takrorlash. Foydalanuvchi avval ingliz tilini o'rgangan,
 * shuning uchun birinchi uchrashuvda "Oson" bosilsa so'z darhol uzoq intervalga
 * o'tadi ("Bilaman" tezkor ko'tarilish) — takrorlash zerikarli bo'lmasin.
 */
export type Grade = 0 | 1 | 2 | 3 // Bilmadim, Qiyin, Bildim, Oson

export const GRADE_LABELS: Record<Grade, string> = {
  0: 'Bilmadim',
  1: 'Qiyin',
  2: 'Bildim',
  3: 'Oson',
}

export interface SrsCard {
  ease: number
  /** Kunlarda. 0 = qayta o'rganilmoqda (bir necha daqiqadan keyin). */
  interval: number
  reps: number
  lapses: number
  due: number
  last: number
  /** Birinchi ko'rilgan vaqt. */
  seen: number
  known?: boolean
}

export const MIN_EASE = 1.3
export const MAX_EASE = 3.0
export const MAX_INTERVAL = 365
export const RELEARN_DELAY = 10 * MINUTE
/** Kunlik intervallar biroz oldinroq "due" bo'ladi: ertaga shu vaqtdan oldin ham takrorlash mumkin. */
export const DUE_SLACK = 4 * 60 * MINUTE

/** Birinchi uchrashuvdagi intervallar (kun). */
export const FIRST_INTERVALS: Record<Grade, number> = { 0: 0, 1: 1, 2: 3, 3: 8 }
export const FIRST_EASE: Record<Grade, number> = { 0: 2.3, 1: 2.35, 2: 2.5, 3: 2.65 }

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

function dueFor(interval: number, now: number): number {
  return interval === 0 ? now + RELEARN_DELAY : now + interval * DAY - DUE_SLACK
}

export function review(card: SrsCard | undefined, grade: Grade, now: number): SrsCard {
  // Birinchi uchrashuv
  if (!card || (card.reps === 0 && card.lapses === 0 && card.interval === 0 && card.last === 0)) {
    const interval = FIRST_INTERVALS[grade]
    return {
      ease: FIRST_EASE[grade],
      interval,
      reps: grade === 0 ? 0 : 1,
      lapses: 0,
      due: dueFor(interval, now),
      last: now,
      seen: card?.seen || now,
      known: false,
    }
  }

  const { lapses } = card
  let { ease, interval, reps } = card

  if (grade === 0) {
    const wasLearned = reps > 0
    return {
      ...card,
      ease: wasLearned ? clamp(ease - 0.2, MIN_EASE, MAX_EASE) : ease,
      interval: 0,
      reps: 0,
      lapses: wasLearned ? lapses + 1 : lapses,
      due: dueFor(0, now),
      last: now,
      known: false,
    }
  }

  if (reps === 0) {
    // Qayta o'rganish bosqichi (0-interval)
    interval = grade === 1 ? 1 : grade === 2 ? (lapses > 0 ? 1 : 3) : lapses > 0 ? 3 : 6
    if (grade === 1) ease = clamp(ease - 0.15, MIN_EASE, MAX_EASE)
    if (grade === 3) ease = clamp(ease + 0.1, MIN_EASE, MAX_EASE)
  } else if (grade === 1) {
    interval = Math.max(1, Math.round(interval * 1.2))
    ease = clamp(ease - 0.15, MIN_EASE, MAX_EASE)
  } else if (grade === 2) {
    interval = Math.max(interval + 1, Math.round(interval * ease))
  } else {
    interval = Math.max(interval + 2, Math.round(interval * ease * 1.3))
    ease = clamp(ease + 0.15, MIN_EASE, MAX_EASE)
  }

  interval = Math.min(MAX_INTERVAL, interval)
  reps += 1
  return { ...card, ease, interval, reps, lapses, due: dueFor(interval, now), last: now }
}

/** "Bu so'zni bilaman" — darhol uzoq intervalga. */
export function markKnown(card: SrsCard | undefined, now: number): SrsCard {
  const interval = Math.max(21, card?.interval ?? 0)
  return {
    ease: Math.max(2.7, card?.ease ?? 2.7),
    interval,
    reps: Math.max(3, card?.reps ?? 0),
    lapses: card?.lapses ?? 0,
    due: dueFor(interval, now),
    last: now,
    seen: card?.seen || now,
    known: true,
  }
}

export function isDue(card: SrsCard, now: number): boolean {
  return card.due <= now
}

export type CardStage = 'new' | 'learning' | 'familiar' | 'mastered'

export function cardStage(card: SrsCard | undefined): CardStage {
  if (!card || card.last === 0) return 'new'
  if (card.interval >= 21) return 'mastered'
  if (card.interval >= 3) return 'familiar'
  return 'learning'
}

/** 0..1 — mastery halqalari uchun. */
export function mastery(card: SrsCard | undefined): number {
  if (!card || card.last === 0) return 0
  if (card.interval === 0) return 0.08
  return clamp(0.15 + (card.interval / 21) * 0.85, 0, 1)
}

/** So'z "o'rganilgan" deb hisoblanadi: kamida bir marta muvaffaqiyatli takrorlangan. */
export function isLearned(card: SrsCard | undefined): boolean {
  return !!card && card.last > 0 && (card.reps > 0 || card.interval > 0)
}

/** Takrorlash navbati: eng kech qolganlari (overdue nisbati katta) birinchi. */
export function sortByUrgency<T extends { card: SrsCard }>(items: T[], now: number): T[] {
  return items.slice().sort((a, b) => urgency(b.card, now) - urgency(a.card, now))
}

function urgency(card: SrsCard, now: number): number {
  const overdue = now - card.due
  const span = Math.max(card.interval, 0.25) * DAY
  return overdue / span + card.lapses * 0.1
}
