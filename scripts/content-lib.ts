import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { TOPIC_IDS, type DailyPhrase, type Fact, type LessonDef, type Pattern, type Scene, type TopicId, type Word } from '../src/content/types'

export const ROOT = join(import.meta.dirname, '..')
export const CONTENT = join(ROOT, 'src/content')
export const WORDS_DIR = join(CONTENT, 'words')
export const DATA_DIR = join(CONTENT, 'data')
export const GEN_DIR = join(CONTENT, 'generated')

function readJson<T>(path: string, fallback: T): T {
  if (!existsSync(path)) return fallback
  return JSON.parse(readFileSync(path, 'utf8')) as T
}

export interface RawContent {
  words: Partial<Record<TopicId, Word[]>>
  patterns: Pattern[]
  scenes: Scene[]
  lessons: LessonDef[]
  facts: Fact[]
  phrases: DailyPhrase[]
}

export function readContent(): RawContent {
  const words: Partial<Record<TopicId, Word[]>> = {}
  for (const t of TOPIC_IDS) {
    const p = join(WORDS_DIR, `${t}.json`)
    if (existsSync(p)) words[t] = readJson<Word[]>(p, [])
  }
  return {
    words,
    patterns: readJson<Pattern[]>(join(DATA_DIR, 'patterns.json'), []),
    scenes: readJson<Scene[]>(join(DATA_DIR, 'scenes.json'), []),
    lessons: readJson<LessonDef[]>(join(DATA_DIR, 'lessons.json'), []),
    facts: readJson<Fact[]>(join(DATA_DIR, 'facts.json'), []),
    phrases: readJson<DailyPhrase[]>(join(DATA_DIR, 'phrases.json'), []),
  }
}

/** O'zbekcha apostroflar: o' g' -> o‘ g‘ (U+2018), tutuq belgisi -> ’ (U+2019). */
export function prettyUz(s: string): string {
  return s.replace(/([oOgG])['`ʻʼ‘]/g, '$1‘').replace(/(\p{L})'(?=\p{L})/gu, '$1’')
}
