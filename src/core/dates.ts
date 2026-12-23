/** Mahalliy kalendar kuni: "YYYY-MM-DD". Vaqt zonasi foydalanuvchiniki. */
export type DayKey = string

export const MINUTE = 60_000
export const HOUR = 60 * MINUTE
export const DAY = 24 * HOUR

const pad = (n: number) => String(n).padStart(2, '0')

export function dayKey(d: Date | number = new Date()): DayKey {
  const date = typeof d === 'number' ? new Date(d) : d
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** DayKey ni UTC yarim tunidagi ms ga aylantiradi (faqat farq hisoblash uchun). */
function dayIndex(key: DayKey): number {
  const [y, m, d] = key.split('-').map(Number) as [number, number, number]
  return Math.round(Date.UTC(y, m - 1, d) / DAY)
}

/** b - a, kunlarda. */
export function diffDays(a: DayKey, b: DayKey): number {
  return dayIndex(b) - dayIndex(a)
}

export function addDays(key: DayKey, n: number): DayKey {
  const [y, m, d] = key.split('-').map(Number) as [number, number, number]
  const dt = new Date(Date.UTC(y, m - 1, d + n))
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`
}

/** ISO hafta boshlanishi (dushanba) uchun DayKey. */
export function weekStart(key: DayKey): DayKey {
  const [y, m, d] = key.split('-').map(Number) as [number, number, number]
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay() // 0 = yakshanba
  const shift = (dow + 6) % 7
  return addDays(key, -shift)
}

/** Haftaning 7 kuni (dushanbadan). */
export function weekDays(key: DayKey): DayKey[] {
  const start = weekStart(key)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

/** Kun bo'yicha barqaror son (kun iborasi, kun so'zi uchun). */
export function daySeed(key: DayKey): number {
  return dayIndex(key)
}

export type DayPart = 'morning' | 'work' | 'evening' | 'night'

export function dayPart(date: Date = new Date()): DayPart {
  const h = date.getHours()
  if (h >= 5 && h < 9) return 'morning'
  if (h >= 9 && h < 18) return 'work'
  if (h >= 18 && h < 23) return 'evening'
  return 'night'
}
