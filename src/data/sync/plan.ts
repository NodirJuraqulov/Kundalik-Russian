import type { Item } from '../../core/items'
import { mergeItems } from '../../core/merge'

/**
 * Sinxronlash rejasi (sof funksiya):
 *  - remoteChanged: serverdan oxirgi sinxronlashdan beri o'zgargan qatorlar
 *  - local: barcha lokal itemlar
 *  - since: oxirgi muvaffaqiyatli yuborish vaqti (lokal updatedAt bo'yicha)
 */
export function planSync(local: readonly Item[], remoteChanged: readonly Item[], since: number): { toLocal: Item[]; toRemote: Item[] } {
  const remoteKeys = new Set(remoteChanged.map((i) => i.key))
  const relevantLocal = local.filter((i) => i.updatedAt > since || remoteKeys.has(i.key))
  const { toLocal, toRemote } = mergeItems(relevantLocal, remoteChanged)
  const localKeys = new Set(local.map((i) => i.key))
  const localMap = new Map(local.map((i) => [i.key, i]))
  // toLocal: faqat lokaldagidan farq qiladiganlar (relevantLocal ichida bo'lmagan, lekin lokalda bor itemlar uchun ham tekshiramiz)
  const realToLocal = toLocal.filter((m) => {
    const l = localMap.get(m.key)
    if (!l || !localKeys.has(m.key)) return true
    return l.updatedAt !== m.updatedAt || JSON.stringify(l.data) !== JSON.stringify(m.data) || !!l.deleted !== !!m.deleted
  })
  return { toLocal: realToLocal, toRemote }
}
