import courseJson from './generated/course.json'
import type { Course, DailyPhrase, Fact, Pattern, Scene, StageId, Word } from './types'

export const course = courseJson as unknown as Course

const stageLoaders: Record<StageId, () => Promise<{ default: unknown }>> = {
  1: () => import('./generated/stage-1.json'),
  2: () => import('./generated/stage-2.json'),
  3: () => import('./generated/stage-3.json'),
  4: () => import('./generated/stage-4.json'),
}

export async function loadStageWords(stage: StageId): Promise<Word[]> {
  const m = await stageLoaders[stage]()
  return (m.default as { words: Word[] }).words
}

export async function loadPatterns(): Promise<Pattern[]> {
  const m = await import('./generated/patterns.json')
  return m.default as unknown as Pattern[]
}

export async function loadScenes(): Promise<Scene[]> {
  const m = await import('./generated/scenes.json')
  return m.default as unknown as Scene[]
}

export async function loadExtras(): Promise<{ facts: Fact[]; phrases: DailyPhrase[] }> {
  const m = await import('./generated/extras.json')
  return m.default as unknown as { facts: Fact[]; phrases: DailyPhrase[] }
}
