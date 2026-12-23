/** XP mukofotlari — kichik, tez-tez va adolatli. */
export const XP = {
  reviewCorrect: 2,
  reviewWrong: 1,
  newWord: 4,
  exerciseCorrect: 3,
  exerciseTry: 1,
  ownSentence: 10,
  spoken: 6,
  sessionDone: 15,
  sceneDone: 20,
  bossPassed: 40,
  bonusMultiplier: 2,
} as const

export const LEVEL_TITLES = [
  '«Привет» degan mehmon',
  'Samovar qo‘riqchisi',
  '«Сколько стоит?» ustasi',
  'Choyxona diplomati',
  'Marshrutka navigatori',
  'Kelishiklar ovchisi',
  '«Алло!» qahramoni',
  'Fe’l juftlari sovchisi',
  'Matryoshka ochuvchi',
  'Chuchvara faylasufi',
  'Dacha hikoyachisi',
  '«Да нет, наверное» tarjimoni',
  'Kupe suhbatdoshi',
  'Kundalik rus ustasi',
  'Tildagi kosmonavt',
] as const

/** n-darajadan (n+1)-darajaga o'tish uchun kerak bo'lgan XP. */
export function xpForNext(level: number): number {
  return 100 + 60 * (level - 1)
}

/** n-darajaga yetish uchun jami XP. */
export function xpToReach(level: number): number {
  let total = 0
  for (let l = 1; l < level; l++) total += xpForNext(l)
  return total
}

export interface LevelInfo {
  level: number
  title: string
  nextTitle: string
  intoLevel: number
  needed: number
  progress: number
  totalXp: number
}

export function levelTitle(level: number): string {
  const idx = Math.min(level, LEVEL_TITLES.length) - 1
  const base = LEVEL_TITLES[Math.max(0, idx)] as string
  const extra = level - LEVEL_TITLES.length
  return extra > 0 ? `${base} ${extra + 1}` : base
}

export function levelForXp(xpInput: number): LevelInfo {
  const xp = Math.max(0, Math.floor(xpInput))
  let level = 1
  let remaining = xp
  while (remaining >= xpForNext(level)) {
    remaining -= xpForNext(level)
    level += 1
  }
  const needed = xpForNext(level)
  return {
    level,
    title: levelTitle(level),
    nextTitle: levelTitle(level + 1),
    intoLevel: remaining,
    needed,
    progress: remaining / needed,
    totalXp: xp,
  }
}
