import { addDays, diffDays, type DayKey } from './dates'

/**
 * Streak faollik kunlari ro'yxatidan to'liq hosil qilinadi (saqlanmaydi) —
 * shuning uchun bir nechta qurilma sinxronlanganda ham ziddiyat bo'lmaydi.
 *
 * Qoidalar:
 *  - Har 7 kunlik streak (7, 14, 21, ...) 1 ta "muzlatish" beradi, maksimum 2 ta.
 *  - O'tkazib yuborilgan kunlar soni <= muzlatishlar bo'lsa, ular sarflanadi va streak saqlanadi.
 *  - Aks holda streak 1 dan qayta boshlanadi (hech qanday uyaltirish yo'q).
 */
export const FREEZE_EVERY = 7
export const MAX_FREEZES = 2

export type StreakStatus = 'none' | 'done-today' | 'pending' | 'protected' | 'reset'

export interface StreakState {
  /** Ko'rsatiladigan joriy streak. */
  current: number
  best: number
  freezes: number
  /** Muzlatish bilan himoyalangan kunlar (hammasi). */
  frozenDays: DayKey[]
  status: StreakStatus
  /** Agar bugun mashq qilinsa, nechta muzlatish sarflanadi. */
  pendingFreezeCost: number
  /** Uzilgan bo'lsa, oldingi streak uzunligi (mehribon xabar uchun). */
  previous: number
  lastActive: DayKey | null
  totalDays: number
}

export function computeStreak(activeDaysInput: readonly DayKey[], today: DayKey): StreakState {
  const days = Array.from(new Set(activeDaysInput)).filter((d) => diffDays(d, today) >= 0).sort()

  let current = 0
  let best = 0
  let freezes = 0
  const frozenDays: DayKey[] = []
  let prev: DayKey | null = null

  for (const d of days) {
    if (prev === null) {
      current = 1
    } else {
      const gap = diffDays(prev, d) - 1
      if (gap === 0) {
        current += 1
      } else if (gap <= freezes) {
        freezes -= gap
        for (let i = 1; i <= gap; i++) frozenDays.push(addDays(prev, i))
        current += 1
      } else {
        current = 1
      }
    }
    if (current % FREEZE_EVERY === 0) freezes = Math.min(MAX_FREEZES, freezes + 1)
    best = Math.max(best, current)
    prev = d
  }

  if (prev === null) {
    return { current: 0, best: 0, freezes: 0, frozenDays, status: 'none', pendingFreezeCost: 0, previous: 0, lastActive: null, totalDays: 0 }
  }

  const sinceLast = diffDays(prev, today)
  const base = { best, freezes, frozenDays, lastActive: prev, totalDays: days.length }

  if (sinceLast === 0) return { ...base, current, status: 'done-today', pendingFreezeCost: 0, previous: 0 }
  if (sinceLast === 1) return { ...base, current, status: 'pending', pendingFreezeCost: 0, previous: 0 }

  const missed = sinceLast - 1
  if (missed <= freezes) {
    return { ...base, current, status: 'protected', pendingFreezeCost: missed, previous: 0 }
  }
  return { ...base, current: 0, status: 'reset', pendingFreezeCost: 0, previous: current }
}

/** Mehribon, uyaltirmaydigan xabar. */
export function streakMessage(s: StreakState): string {
  switch (s.status) {
    case 'none':
      return "Birinchi mashqdan keyin streak boshlanadi. Shoshilmang, 3 daqiqa ham yetadi."
    case 'done-today':
      return s.current === 1 ? 'Ajoyib boshlanish! Ertaga yana uchrashamiz.' : `${s.current} kun ketma-ket. Bugungi ish bajarildi!`
    case 'pending':
      return `${s.current} kunlik streak sizni kutyapti. Bitta qisqa raund kifoya.`
    case 'protected':
      return `Muzlatish streakingizni asradi (${s.pendingFreezeCost} kun). Hammasi joyida — davom etamiz!`
    case 'reset':
      return s.previous > 1
        ? `Oldingi ${s.previous} kunlik streak — zo'r natija edi. Hayot bo'ladi; bugun yangisini boshlaymiz.`
        : 'Qaytganingizdan xursandmiz! Bugun yangi streak boshlaymiz.'
  }
}
