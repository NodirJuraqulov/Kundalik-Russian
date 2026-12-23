import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Item } from '../core/items'

interface KiSchema extends DBSchema {
  items: { key: string; value: Item }
  local: { key: string; value: unknown }
  audio: { key: string; value: Blob }
}

export const DB_NAME = 'kundalik-ingliz'
const DB_VERSION = 1

let dbPromise: Promise<IDBPDatabase<KiSchema>> | null = null
/** Ochilgan baza — yozish tranzaksiyasini kutmasdan, shu zahoti boshlash uchun. */
let openDb: IDBPDatabase<KiSchema> | null = null

export function getDb(): Promise<IDBPDatabase<KiSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<KiSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('items')) db.createObjectStore('items', { keyPath: 'key' })
        if (!db.objectStoreNames.contains('local')) db.createObjectStore('local')
        if (!db.objectStoreNames.contains('audio')) db.createObjectStore('audio')
      },
    }).then((db) => (openDb = db))
  }
  return dbPromise
}

export async function loadAllItems(): Promise<Item[]> {
  return (await getDb()).getAll('items')
}

export async function putItems(items: readonly Item[]): Promise<void> {
  if (!items.length) return
  // Baza ochiq bo'lsa, tranzaksiya sinxron boshlanadi: foydalanuvchi darhol ilovani yopsa yoki
  // sahifani yangilasa ham yozuv brauzerga allaqachon topshirilgan bo'ladi.
  const db = openDb ?? (await getDb())
  const tx = db.transaction('items', 'readwrite')
  const writes = items.map((i) => tx.store.put(i))
  // Darhol yakunlash: ilova shu zahoti yopilsa ham yozuv saqlanadi (eski brauzerlarda commit yo'q)
  if (typeof tx.commit === 'function') tx.commit()
  await Promise.all([...writes, tx.done])
}

export async function replaceAllItems(items: readonly Item[]): Promise<void> {
  const db = await getDb()
  const tx = db.transaction('items', 'readwrite')
  await tx.store.clear()
  await Promise.all([...items.map((i) => tx.store.put(i)), tx.done])
}

export async function getLocal<T>(key: string): Promise<T | undefined> {
  return (await (await getDb()).get('local', key)) as T | undefined
}

export async function setLocal(key: string, value: unknown): Promise<void> {
  await (await getDb()).put('local', value, key)
}

export async function delLocal(key: string): Promise<void> {
  await (await getDb()).delete('local', key)
}

export async function putAudio(id: string, blob: Blob): Promise<void> {
  await (await getDb()).put('audio', blob, id)
}

export async function getAudio(id: string): Promise<Blob | undefined> {
  return (await getDb()).get('audio', id)
}

export async function deleteAudio(id: string): Promise<void> {
  await (await getDb()).delete('audio', id)
}

/** Butun progressni o'chirish (sozlamalardan "Qayta boshlash"). */
export async function wipeAll(): Promise<void> {
  const db = await getDb()
  const tx = db.transaction(['items', 'local', 'audio'], 'readwrite')
  await Promise.all([tx.objectStore('items').clear(), tx.objectStore('local').clear(), tx.objectStore('audio').clear(), tx.done])
}

/** Local store kalitlari. */
export const LOCAL = {
  activeSession: 'activeSession',
  syncMeta: 'syncMeta',
  seenBadges: 'seenBadges',
} as const
