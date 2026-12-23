/**
 * Ko'p so'zni tez qo'shish: quvur (|) bilan ajratilgan matn faylidan mavzu JSON'iga.
 *   npm run content:import -- <topic> <fayl.txt> [--append]
 * Har qator:  en | uz | pos | level | emoji | exampleEn | exampleUz | note(ixtiyoriy)
 * pos qisqartmalari: n v adj adv ph pv pron prep conj int num det q
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { TOPIC_IDS, type PartOfSpeech, type TopicId, type Word } from '../src/content/types'
import { slugify } from '../src/content/validate'
import { WORDS_DIR } from './content-lib'

const POS: Record<string, PartOfSpeech> = {
  n: 'noun', v: 'verb', adj: 'adjective', adv: 'adverb', ph: 'phrase', pv: 'phrasal verb', pron: 'pronoun',
  prep: 'preposition', conj: 'conjunction', int: 'interjection', num: 'number', det: 'determiner', q: 'question word',
}

const [topic, file, flag] = process.argv.slice(2)
if (!topic || !file || !(TOPIC_IDS as readonly string[]).includes(topic)) {
  console.error('Foydalanish: npm run content:import -- <topic> <fayl.txt> [--append]')
  process.exit(1)
}
const lines = readFileSync(file, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
const words: Word[] = lines.map((line, i) => {
  const parts = line.split('|').map((p) => p.trim())
  if (parts.length < 7) throw new Error(`${i + 1}-qator: kamida 7 ta ustun kerak → ${line}`)
  const [en, uz, pos, level, emoji, exampleEn, exampleUz, note] = parts as [string, string, string, string, string, string, string, string | undefined]
  const partOfSpeech = POS[pos] ?? (pos as PartOfSpeech)
  return {
    id: slugify(en), en, uz, partOfSpeech, topic: topic as TopicId, level: Number(level) as Word['level'], emoji, exampleEn, exampleUz,
    ...(note ? { note } : {}),
  }
})
const out = join(WORDS_DIR, `${topic}.json`)
const existing: Word[] = flag === '--append' && existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : []
writeFileSync(out, JSON.stringify([...existing, ...words], null, 2) + '\n')
console.log(`${topic}: ${words.length} ta so‘z yozildi → ${out}`)
