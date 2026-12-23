import { create } from 'zustand'
import { course, loadExtras, loadPatterns, loadScenes, loadStageWords } from '../content/load'
import type { DailyPhrase, Fact, Pattern, Scene, StageId, Word } from '../content/types'

interface ContentStore {
  words: Record<string, Word>
  stages: StageId[]
  patterns: Pattern[] | null
  scenes: Scene[] | null
  facts: Fact[] | null
  phrases: DailyPhrase[] | null
  ensureStages: (stages: StageId[]) => Promise<void>
  ensureAllWords: () => Promise<void>
  ensurePatterns: () => Promise<Pattern[]>
  ensureScenes: () => Promise<Scene[]>
  ensureExtras: () => Promise<void>
}

const inflight = new Map<string, Promise<unknown>>()
function once<T>(key: string, fn: () => Promise<T>): Promise<T> {
  let p = inflight.get(key) as Promise<T> | undefined
  if (!p) {
    p = fn().catch((e) => {
      inflight.delete(key)
      throw e
    })
    inflight.set(key, p)
  }
  return p
}

export const useContent = create<ContentStore>((set, get) => ({
  words: {},
  stages: [],
  patterns: null,
  scenes: null,
  facts: null,
  phrases: null,
  ensureStages: async (stages) => {
    const missing = Array.from(new Set(stages)).filter((s) => !get().stages.includes(s))
    await Promise.all(
      missing.map((s) =>
        once(`stage-${s}`, async () => {
          const list = await loadStageWords(s)
          const words = { ...get().words }
          for (const w of list) words[w.id] = w
          set({ words, stages: [...get().stages, s].sort() })
        }),
      ),
    )
  },
  ensureAllWords: () => get().ensureStages([1, 2, 3, 4]),
  ensurePatterns: async () => {
    const have = get().patterns
    if (have) return have
    return once('patterns', async () => {
      const p = await loadPatterns()
      set({ patterns: p })
      return p
    })
  },
  ensureScenes: async () => {
    const have = get().scenes
    if (have) return have
    return once('scenes', async () => {
      const s = await loadScenes()
      set({ scenes: s })
      return s
    })
  },
  ensureExtras: async () => {
    if (get().facts) return
    await once('extras', async () => {
      const e = await loadExtras()
      set({ facts: e.facts, phrases: e.phrases })
    })
  },
}))

export { course }

/** Qaysi bosqichlar kerak: joriy darsgacha va o'rganilgan so'zlar joylashgan bosqichlar. */
export function stagesForKeys(wordKeys: Iterable<string>, currentLessonN: number): StageId[] {
  const need = new Set<StageId>()
  for (const k of wordKeys) {
    const s = course.wordStage[k]
    if (s) need.add(s)
  }
  const cur = currentLessonN <= 25 ? 1 : currentLessonN <= 50 ? 2 : currentLessonN <= 75 ? 3 : 4
  for (let s = 1; s <= cur; s++) need.add(s as StageId)
  // Keyingi bosqich chegarasida turgan bo'lsak — oldindan yuklab qo'yamiz
  if (cur < 4) need.add((cur + 1) as StageId)
  return Array.from(need).sort()
}
