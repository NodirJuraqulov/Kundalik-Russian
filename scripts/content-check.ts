/** Kontent tekshiruvi: sxema, takrorlar, bo'sh maydonlar, misolda so'z borligi, mavzular bo'yicha sonlar. */
import { TOPIC_IDS } from '../src/content/types'
import { validateExtras, validateLessons, validatePatterns, validateScenes, validateWords, type Report } from '../src/content/validate'
import { readContent } from './content-lib'

const c = readContent()
const reports: Array<[string, Report]> = [
  ['So‘zlar', validateWords(c.words)],
  ['Andozalar', validatePatterns(c.patterns)],
  ['Darslar', validateLessons(c.lessons, c.patterns, c.scenes, c.words)],
  ['Sahnalar', validateScenes(c.scenes)],
  ['Qo‘shimchalar', validateExtras(c.facts, c.phrases)],
]

console.log('\nMavzular bo‘yicha so‘zlar:')
let total = 0
for (const t of TOPIC_IDS) {
  const n = c.words[t]?.length ?? 0
  total += n
  const levels = [1, 2, 3, 4].map((lv) => (c.words[t] ?? []).filter((w) => w.level === lv).length)
  console.log(`  ${t.padEnd(11)} ${String(n).padStart(3)}   (daraja 1-4: ${levels.join('/')})`)
}
const reduced = new Set(c.scenes.flatMap((s) => s.reduced.map((r) => r.form.toLowerCase())))
console.log(`\nJami: ${total} so‘z · ${c.patterns.length} andoza · ${c.lessons.length} dars · ${c.scenes.length} sahna · ${reduced.size} tez nutq shakli · ${c.facts.length} fakt · ${c.phrases.length} kun iborasi\n`)

let errors = 0
for (const [name, r] of reports) {
  for (const w of r.warnings) console.warn(`  ⚠︎ ${name}: ${w}`)
  for (const e of r.errors) console.error(`  ✗ ${name}: ${e}`)
  errors += r.errors.length
}
if (errors) {
  console.error(`\n✗ ${errors} ta xato topildi.`)
  process.exit(1)
}
console.log('✓ Kontent tekshiruvidan o‘tdi.')
