import type { Word } from '../../../content/types'
import { useContent } from '../../../stores/content'

export function useWord(id: string | undefined): Word | undefined {
  return useContent((s) => (id ? s.words[id] : undefined))
}

export function useWords(ids: readonly string[]): Word[] {
  const words = useContent((s) => s.words)
  return ids.map((id) => words[id]).filter((w): w is Word => !!w)
}
