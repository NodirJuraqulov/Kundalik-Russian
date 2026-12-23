/**
 * Ko'p so'zni tez qo'shish: quvur (|) bilan ajratilgan matn faylidan mavzu JSON'iga.
 *   npm run content:import -- <topic> <fayl.txt> [--append]
 * Har qator:  ru | uz | pos | level | emoji | exampleRu | exampleUz | grammatika | note(ixtiyoriy)
 * pos qisqartmalari: n v adj adv ph pron prep conj int num part q
 * Urg'u: unlidan keyin oddiy ' yoziladi (молоко') — U+0301 ga aylantiriladi.
 * Grammatika ";" bilan: g=f; anim; indecl; place=в; cases=a,b,c,d,e; pl=...; gen=...; asp=ipf; pair=...; forms=я,ты,они; adj=f,n,pl; accept=..; also=..
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { TOPIC_IDS, type Aspect, type NounGender, type PartOfSpeech, type TopicId, type Word } from '../src/content/types'
import { slugify } from '../src/content/validate'
import { WORDS_DIR } from './content-lib'

const POS: Record<string, PartOfSpeech> = {
  n: 'noun', v: 'verb', adj: 'adjective', adv: 'adverb', ph: 'phrase', pron: 'pronoun', prep: 'preposition',
  conj: 'conjunction', int: 'interjection', num: 'number', part: 'particle', q: 'question word',
}
const acute = (s: string) => s.replace(/([аеиоуыэюяАЕИОУЫЭЮЯ])'/g, '$1\u0301')

function grammar(spec: string): Partial<Word> {
  const out: Partial<Word> = {}
  for (const part of spec.split(';').map((x) => x.trim()).filter(Boolean)) {
    const [key = '', raw = ''] = part.split('=').map((x) => x.trim())
    const value = acute(raw)
    const list = value.split(',').map((x) => x.trim()).filter(Boolean)
    if (key === 'g') out.gender = value as NounGender
    else if (key === 'anim') out.animate = true
    else if (key === 'indecl') out.indeclinable = true
    else if (key === 'place') out.place = value as 'в' | 'на'
    else if (key === 'pl') out.plural = value
    else if (key === 'gen') out.genitive = value
    else if (key === 'asp') out.aspect = value as Aspect
    else if (key === 'pair') out.pair = value
    else if (key === 'cases' || key === 'forms' || key === 'adj' || key === 'accept' || key === 'also') out[key] = list
    else throw new Error(`Noma'lum grammatika kaliti: ${key}`)
  }
  return out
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
  const [ru, uz, pos, level, emoji, exampleRu, exampleUz, gram, note] = parts as [string, string, string, string, string, string, string, string | undefined, string | undefined]
  return {
    id: slugify(ru), ru: acute(ru), uz, partOfSpeech: POS[pos] ?? (pos as PartOfSpeech), topic: topic as TopicId, level: Number(level) as Word['level'],
    emoji, exampleRu: acute(exampleRu), exampleUz, ...grammar(gram ?? ''), ...(note ? { note } : {}),
  }
})
const out = join(WORDS_DIR, `${topic}.json`)
const existing: Word[] = flag === '--append' && existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : []
writeFileSync(out, JSON.stringify([...existing, ...words], null, 2) + '\n')
console.log(`${topic}: ${words.length} ta so‘z yozildi → ${out}`)
