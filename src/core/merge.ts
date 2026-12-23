import { EMPTY_DAY, type DayStats, type Item } from './items'

/**
 * Ziddiyatga chidamli birlashtirish.
 *  - Oddiy itemlar: per-item last-write-wins (updatedAt katta bo'lgani yutadi).
 *    Teng bo'lsa — o'chirilgan (tombstone) yutadi, so'ng JSON bo'yicha barqaror tanlov.
 *  - Kunlik faollik (day:*) — ikki qurilmada bir kunda mashq qilinsa ham hech narsa
 *    yo'qolmasin deb maydon bo'yicha maksimum olinadi.
 */
export interface MergeResult {
  merged: Item[]
  /** Lokal bazaga yozilishi kerak bo'lganlar. */
  toLocal: Item[]
  /** Serverga yuborilishi kerak bo'lganlar. */
  toRemote: Item[]
}

function stable(a: Item): string {
  return JSON.stringify(a.data ?? null)
}

export function pickWinner(a: Item, b: Item): Item {
  if (a.updatedAt !== b.updatedAt) return a.updatedAt > b.updatedAt ? a : b
  if (!!a.deleted !== !!b.deleted) return a.deleted ? a : b
  return stable(a) >= stable(b) ? a : b
}

export function mergeDay(a: DayStats, b: DayStats): DayStats {
  const out = { ...EMPTY_DAY }
  for (const k of Object.keys(EMPTY_DAY) as Array<keyof DayStats>) {
    out[k] = Math.max(a[k] ?? 0, b[k] ?? 0)
  }
  return out
}

function sameItem(a: Item, b: Item): boolean {
  return a.updatedAt === b.updatedAt && !!a.deleted === !!b.deleted && stable(a) === stable(b)
}

export function mergeOne(local: Item | undefined, remote: Item | undefined): Item | undefined {
  if (!local) return remote
  if (!remote) return local
  if (local.kind === 'day' && remote.kind === 'day' && !local.deleted && !remote.deleted) {
    return {
      ...local,
      data: mergeDay(local.data as DayStats, remote.data as DayStats),
      updatedAt: Math.max(local.updatedAt, remote.updatedAt),
    }
  }
  return pickWinner(local, remote)
}

export function mergeItems(local: readonly Item[], remote: readonly Item[]): MergeResult {
  const L = new Map(local.map((i) => [i.key, i]))
  const R = new Map(remote.map((i) => [i.key, i]))
  const allKeys = new Set([...L.keys(), ...R.keys()])
  const merged: Item[] = []
  const toLocal: Item[] = []
  const toRemote: Item[] = []
  for (const key of allKeys) {
    const l = L.get(key)
    const r = R.get(key)
    const m = mergeOne(l, r) as Item
    merged.push(m)
    if (!l || !sameItem(l, m)) toLocal.push(m)
    if (!r || !sameItem(r, m)) toRemote.push(m)
  }
  merged.sort((a, b) => a.key.localeCompare(b.key))
  return { merged, toLocal, toRemote }
}
