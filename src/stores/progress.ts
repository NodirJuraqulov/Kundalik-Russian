import { create } from 'zustand'
import { dayKey } from '../core/dates'
import { EMPTY_DAY, keys, kindOfKey, type BossResult, type DayStats, type Item, type SceneResult, type Sentence } from '../core/items'
import { mergeItems } from '../core/merge'
import { markKnown, review, type Grade, type SrsCard } from '../core/srs'
import { loadAllItems, putItems, replaceAllItems, setLocal } from '../data/db'

interface ProgressStore {
  ready: boolean
  items: Record<string, Item>
  /** Har o'zgarishda oshadi — memo'lar uchun arzon kalit. */
  rev: number
  init: () => Promise<void>
  upsert: (items: Item[]) => void
  /** Tashqi manbadan (import/sync) birlashtirish. */
  mergeIn: (incoming: Item[]) => Promise<number>
  replaceAll: (items: Item[]) => Promise<void>
}

let initPromise: Promise<void> | null = null

export const useProgress = create<ProgressStore>((set, get) => ({
  ready: false,
  items: {},
  rev: 0,
  init: () => {
    initPromise ??= (async () => {
      const list = await loadAllItems().catch(() => [] as Item[])
      const items: Record<string, Item> = {}
      for (const i of list) items[i.key] = i
      set({ items, ready: true, rev: get().rev + 1 })
    })()
    return initPromise
  },
  upsert: (list) => {
    if (!list.length) return
    const items = { ...get().items }
    for (const i of list) items[i.key] = i
    set({ items, rev: get().rev + 1 })
    void putItems(list)
  },
  mergeIn: async (incoming) => {
    const { toLocal } = mergeItems(Object.values(get().items), incoming)
    if (toLocal.length) {
      const items = { ...get().items }
      for (const i of toLocal) items[i.key] = i
      set({ items, rev: get().rev + 1 })
      await putItems(toLocal)
    }
    return toLocal.length
  },
  replaceAll: async (list) => {
    const items: Record<string, Item> = {}
    for (const i of list) items[i.key] = i
    set({ items, rev: get().rev + 1 })
    await replaceAllItems(list)
  },
}))

// ---------- yozish amallari ----------

function now() {
  return Date.now()
}

function item<T>(key: string, data: T, deleted = false): Item<T> {
  return { key, kind: kindOfKey(key), data, updatedAt: now(), ...(deleted ? { deleted: true } : {}) }
}

export function getItem<T>(key: string): Item<T> | undefined {
  const i = useProgress.getState().items[key]
  return i && !i.deleted ? (i as Item<T>) : undefined
}

export function getCard(key: string): SrsCard | undefined {
  return getItem<SrsCard>(key)?.data
}

export function gradeWord(wordId: string, grade: Grade): SrsCard {
  const key = keys.word(wordId)
  const prev = getCard(key)
  const card = review(prev, grade, now())
  useProgress.getState().upsert([item(key, card)])
  addActivity(prev ? { reviews: 1 } : { newWords: 1 })
  return card
}

export function knowWord(wordId: string): SrsCard {
  const key = keys.word(wordId)
  const prev = getCard(key)
  const card = markKnown(prev, now())
  useProgress.getState().upsert([item(key, card)])
  addActivity(prev ? { reviews: 1 } : { newWords: 1 })
  return card
}

/** Mashqda to'g'ri/xato javob — kartani yengil yangilaydi (flashcard'dan keyingi tekshiruv). */
export function nudgeWord(wordId: string, correct: boolean) {
  const key = keys.word(wordId)
  const prev = getCard(key)
  if (!prev) {
    gradeWord(wordId, correct ? 2 : 0)
    return
  }
  // Bugun allaqachon baholangan bo'lsa — faqat xato bo'lganda pasaytiramiz
  const reviewedRecently = now() - prev.last < 6 * 60 * 60 * 1000
  if (reviewedRecently) {
    if (!correct && prev.interval > 1) useProgress.getState().upsert([item(key, review(prev, 1, now()))])
    return
  }
  gradeWord(wordId, correct ? 2 : 0)
}

export function practicePattern(patternId: string, grade: Grade) {
  const key = keys.pattern(patternId)
  const prev = getCard(key)
  useProgress.getState().upsert([item(key, review(prev, grade, now()))])
}

export function addActivity(delta: Partial<DayStats>) {
  const today = dayKey()
  const key = keys.day(today)
  const prev = getItem<DayStats>(key)?.data ?? EMPTY_DAY
  const next: DayStats = { ...EMPTY_DAY, ...prev }
  for (const [k, v] of Object.entries(delta) as Array<[keyof DayStats, number]>) next[k] = (next[k] ?? 0) + v
  useProgress.getState().upsert([item(key, next)])
  if ((delta.xp ?? 0) > 0) void setLocal('lastActiveDay', today)
}

export function saveSentence(s: Omit<Sentence, 'id' | 'createdAt' | 'favorite'> & Partial<Pick<Sentence, 'favorite'>>): Sentence {
  const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${now()}-${Math.random().toString(36).slice(2)}`
  const data: Sentence = { id, favorite: false, createdAt: now(), ...s }
  useProgress.getState().upsert([item(keys.sentence(id), data)])
  addActivity({ sentences: 1 })
  return data
}

export function updateSentence(id: string, patch: Partial<Sentence>) {
  const key = keys.sentence(id)
  const prev = getItem<Sentence>(key)?.data
  if (!prev) return
  useProgress.getState().upsert([item(key, { ...prev, ...patch, id })])
}

export function deleteSentence(id: string) {
  const key = keys.sentence(id)
  const prev = getItem<Sentence>(key)?.data
  if (!prev) return
  useProgress.getState().upsert([item(key, prev, true)])
}

export function restoreSentence(s: Sentence) {
  useProgress.getState().upsert([item(keys.sentence(s.id), s)])
}

export function completeScene(id: string, score: number, total: number) {
  const key = keys.scene(id)
  const prev = getItem<SceneResult>(key)?.data
  const data: SceneResult = { completedAt: now(), best: Math.max(prev?.best ?? 0, score), total, times: (prev?.times ?? 0) + 1 }
  useProgress.getState().upsert([item(key, data)])
  if (!prev) addActivity({ scenes: 1 })
}

export function completeBoss(topic: string, score: number, total: number, passed: boolean) {
  const key = keys.boss(topic)
  const prev = getItem<BossResult>(key)?.data
  const data: BossResult = { best: Math.max(prev?.best ?? 0, score), total, passed: passed || !!prev?.passed, at: now() }
  useProgress.getState().upsert([item(key, data)])
}

export function completeLesson(n: number) {
  const key = keys.lesson(n)
  if (getItem(key)) return
  useProgress.getState().upsert([item(key, { completedAt: now() })])
}

export function setFlag(name: string, value: unknown = true) {
  useProgress.getState().upsert([item(keys.flag(name), value)])
}

export function hasFlag(name: string): boolean {
  return !!getItem(keys.flag(name))
}
