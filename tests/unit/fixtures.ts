import { course, loadPatterns, loadScenes, loadStageWords } from '../../src/content/load'
import type { Word } from '../../src/content/types'
import type { BuildContext } from '../../src/core/session/build'
import type { SrsCard } from '../../src/core/srs'

export const NOW = Date.UTC(2026, 2, 18, 10, 0)

export async function allWords(): Promise<Record<string, Word>> {
  const out: Record<string, Word> = {}
  for (const s of [1, 2, 3, 4] as const) for (const w of await loadStageWords(s)) out[w.id] = w
  return out
}

export async function makeContext(cards: Record<string, SrsCard> = {}, seed = 42): Promise<BuildContext> {
  return { now: NOW, seed, course, words: await allWords(), patterns: await loadPatterns(), scenes: await loadScenes(), cards, scenesDone: [] }
}
