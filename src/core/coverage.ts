/**
 * Kundalik nutq qamrovi bahosi. So'zlar foydalilik tartibida joylashgan; Zipf qonuniga o'xshash
 * og'irlik beriladi (1 / (rank + K)). Rus tilida bitta so'zning shakllari ko'p (kelishik, jins, aspekt):
 * lug'at shaklini bilish har bir shaklni taniy olishni bildirmaydi, shuning uchun 1000 so'z uchun
 * yuqori chegara 75% (inglizchadagi 85% emas). Bu — rag'batlantiruvchi taxmin, aniq o'lchov emas.
 */
export const MAX_COVERAGE = 75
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
