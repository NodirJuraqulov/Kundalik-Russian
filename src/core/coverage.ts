/**
 * Kundalik nutq qamrovi bahosi. So'zlar foydalilik tartibida joylashgan;
 * Zipf qonuniga o'xshash og'irlik beriladi (1 / (rank + K)). Tadqiqotlarga ko'ra
 * eng ko'p ishlatiladigan ~1000 so'z oilasi og'zaki nutqning taxminan 80-85% ini qamraydi,
 * shuning uchun maksimal qiymat 85% ga cheklangan. Bu — rag'batlantiruvchi taxmin, aniq o'lchov emas.
 */
export const MAX_COVERAGE = 85
const K = 8

export function wordWeight(rank: number): number {
  return 1 / (rank + K)
}

export function totalWeight(total: number): number {
  let s = 0
  for (let r = 0; r < total; r++) s += wordWeight(r)
  return s
}

export function coveragePercent(learnedRanks: readonly number[], total: number): number {
  if (total <= 0) return 0
  const all = totalWeight(total)
  let got = 0
  for (const r of learnedRanks) got += wordWeight(r)
  return Math.round((got / all) * MAX_COVERAGE)
}
