/** Matnni solishtirish uchun normallashtirish: katta-kichik harf, apostroflar, tinish belgilari. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[‘’ʼʻ`´]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[.,!?;:"()…–—-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Qisqartmalarni yoyish — "I'm" va "I am" ikkalasi ham to'g'ri qabul qilinadi. */
const CONTRACTIONS: Array<[RegExp, string]> = [
  [/\bi'm\b/g, 'i am'],
  [/\bcan't\b/g, 'can not'],
  [/\bcannot\b/g, 'can not'],
  [/\bwon't\b/g, 'will not'],
  [/\bdon't\b/g, 'do not'],
  [/\bdoesn't\b/g, 'does not'],
  [/\bdidn't\b/g, 'did not'],
  [/\bisn't\b/g, 'is not'],
  [/\baren't\b/g, 'are not'],
  [/\bwasn't\b/g, 'was not'],
  [/\bweren't\b/g, 'were not'],
  [/\bhaven't\b/g, 'have not'],
  [/\bhasn't\b/g, 'has not'],
  [/\bshouldn't\b/g, 'should not'],
  [/\bcouldn't\b/g, 'could not'],
  [/\bwouldn't\b/g, 'would not'],
  [/\blet's\b/g, 'let us'],
  [/\b(\w+)'re\b/g, '$1 are'],
  [/\b(\w+)'ve\b/g, '$1 have'],
  [/\b(\w+)'ll\b/g, '$1 will'],
  [/\b(\w+)'d\b/g, '$1 would'],
  [/\b(it|that|what|where|who|there|here|he|she|how)'s\b/g, '$1 is'],
]

export function expand(s: string): string {
  let out = normalize(s)
  for (const [re, rep] of CONTRACTIONS) out = out.replace(re, rep)
  return out.replace(/\s+/g, ' ').trim()
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      cur[j] = Math.min((prev[j] as number) + 1, (cur[j - 1] as number) + 1, (prev[j - 1] as number) + cost)
    }
    prev = cur
  }
  return prev[b.length] as number
}

export type AnswerVerdict = 'correct' | 'almost' | 'wrong'

/**
 * Yozilgan javobni tekshirish. Kichik imlo xatosi "almost" (deyarli) —
 * to'g'ri hisoblanadi, lekin to'g'ri yozilishi ko'rsatiladi.
 */
export function checkTyped(input: string, targets: string | readonly string[]): AnswerVerdict {
  const list = typeof targets === 'string' ? [targets] : targets
  const got = expand(input)
  if (!got) return 'wrong'
  let best: AnswerVerdict = 'wrong'
  for (const t of list) {
    const want = expand(t)
    if (got === want) return 'correct'
    const dist = levenshtein(got, want)
    const allowed = want.length >= 12 ? 2 : want.length >= 5 ? 1 : 0
    if (dist <= allowed) best = 'almost'
  }
  return best
}

/** Gapni chiplar (so'zlar)ga bo'lish; tinish belgisi oxirgi so'zga yopishib qoladi. */
export function tokenize(sentence: string): string[] {
  return sentence.trim().split(/\s+/).filter(Boolean)
}

export function joinTokens(tokens: readonly string[]): string {
  return tokens.join(' ')
}

/** Chip-javobni solishtirish: tinish belgilari va katta harf hisobga olinmaydi. */
export function sameSentence(a: string, b: string): boolean {
  return expand(a) === expand(b)
}

/** Nutqni tanish natijasini maqsad gap bilan solishtirish (0..1). */
export function speechSimilarity(heard: string, target: string): number {
  const want = expand(target).split(' ').filter(Boolean)
  const got = expand(heard).split(' ').filter(Boolean)
  if (!want.length) return 0
  const pool = new Map<string, number>()
  for (const w of got) pool.set(w, (pool.get(w) ?? 0) + 1)
  let hit = 0
  for (const w of want) {
    const n = pool.get(w) ?? 0
    if (n > 0) {
      hit += 1
      pool.set(w, n - 1)
    }
  }
  const extra = Math.max(0, got.length - want.length)
  return Math.max(0, (hit - extra * 0.25) / want.length)
}

/** Noto'g'ri fe'llar: misollarda o'tgan zamon shakllari ham "so'zning o'zi" hisoblanadi. */
const IRREGULAR: Record<string, string[]> = {
  be: ['am', 'is', 'are', 'was', 'were', 'been', "i'm", "it's", "you're", "we're", "they're", "he's", "she's"],
  have: ['has', 'had', "i've", "we've", "you've"], do: ['does', 'did', 'done'], go: ['went', 'gone', 'goes'],
  get: ['got', 'gotten'], make: ['made'], take: ['took', 'taken'], give: ['gave', 'given'], come: ['came'],
  see: ['saw', 'seen'], say: ['said', 'says'], tell: ['told'], find: ['found'], think: ['thought'], know: ['knew', 'known'],
  understand: ['understood'], forget: ['forgot', 'forgotten'], mean: ['meant'], grow: ['grew', 'grown'], meet: ['met'],
  buy: ['bought'], sell: ['sold'], pay: ['paid'], cost: ['cost'], spend: ['spent'], lend: ['lent'], leave: ['left'],
  sleep: ['slept'], fall: ['fell', 'fallen'], wake: ['woke', 'woken'], eat: ['ate', 'eaten'], drink: ['drank', 'drunk'],
  drive: ['drove', 'driven'], ride: ['rode', 'ridden'], write: ['wrote', 'written'], read: ['read'], run: ['ran'],
  sit: ['sat'], stand: ['stood'], bring: ['brought'], catch: ['caught'], teach: ['taught'], feel: ['felt'], keep: ['kept'],
  lose: ['lost'], win: ['won'], send: ['sent'], break: ['broke', 'broken'], choose: ['chose', 'chosen'], hold: ['held'],
  hang: ['hung'], hurt: ['hurt'], put: ['put'], set: ['set'], let: ['let'], cut: ['cut'], shut: ['shut'], quit: ['quit'],
  fly: ['flew', 'flown'], swim: ['swam', 'swum'], begin: ['began', 'begun'], wear: ['wore', 'worn'], throw: ['threw', 'thrown'],
  draw: ['drew', 'drawn'], speak: ['spoke', 'spoken'], steal: ['stole', 'stolen'], hear: ['heard'], build: ['built'],
  stay: ['stayed'], lie: ['lay', 'lying'], sing: ['sang', 'sung'], show: ['showed', 'shown'], become: ['became'],
  oversleep: ['overslept'], light: ['lit'], deal: ['dealt'], shake: ['shook'], forgive: ['forgave', 'forgiven'], ring: ['rang', 'rung'],
}

/** Maqsad so'z gapda bormi (so'z shakllari: -s, -ed, -ing, -es; phrasal fe'llar uchun bo'linishi). */
export function containsTarget(sentence: string, target: string): boolean {
  const s = ` ${normalize(sentence)} `
  const t = normalize(target)
  if (!t) return false
  if (s.includes(` ${t} `) || s.includes(` ${t}`)) return true
  const parts = t.split(' ')
  const stems = (w: string) => {
    const out = new Set([w, `${w}s`, `${w}es`, `${w}ed`, `${w}d`, `${w}ing`, `${w}'s`])
    if (w.endsWith('e')) out.add(`${w.slice(0, -1)}ing`)
    if (w.endsWith('y')) {
      out.add(`${w.slice(0, -1)}ies`)
      out.add(`${w.slice(0, -1)}ied`)
    }
    if (/[^aeiou][aeiou][bdgmnprt]$/.test(w)) {
      out.add(`${w}${w.slice(-1)}ing`)
      out.add(`${w}${w.slice(-1)}ed`)
    }
    for (const f of IRREGULAR[w] ?? []) out.add(f)
    if (w === 'my' || w === 'your') ['my', 'your', 'his', 'her', 'our', 'their'].forEach((x) => out.add(x))
    if (w === 'someone' || w === 'somebody') ['me', 'you', 'him', 'her', 'us', 'them', 'someone'].forEach((x) => out.add(x))
    return out
  }
  const words = s.trim().split(' ')
  if (parts.length === 1) {
    const forms = stems(parts[0] as string)
    return words.some((w) => forms.has(w))
  }
  // Ko'p so'zli birikma: birinchi so'z shakli + qolgan so'zlar tartib bilan (orasida 3 tagacha so'z bo'lishi mumkin)
  const first = stems(parts[0] as string)
  for (let i = 0; i < words.length; i++) {
    if (!first.has(words[i] as string)) continue
    let pos = i
    let ok = true
    for (const p of parts.slice(1)) {
      const forms = stems(p)
      let found = -1
      for (let j = pos + 1; j <= Math.min(words.length - 1, pos + 4); j++) {
        if (forms.has(words[j] as string)) {
          found = j
          break
        }
      }
      if (found < 0) {
        ok = false
        break
      }
      pos = found
    }
    if (ok) return true
  }
  return false
}

/** Gapdagi maqsad so'zni bo'sh joy bilan almashtirish (fill-the-gap). */
export function blankTarget(sentence: string, target: string): { text: string; answer: string } | null {
  const words = tokenize(sentence)
  const t = normalize(target).split(' ')
  const clean = (w: string) => normalize(w)
  for (let i = 0; i < words.length; i++) {
    const seg = words.slice(i, i + t.length).map(clean).join(' ')
    if (seg === t.join(' ')) {
      const original = words.slice(i, i + t.length).join(' ')
      const trailing = original.match(/[.,!?;:]+$/)?.[0] ?? ''
      const answer = original.replace(/[.,!?;:]+$/, '')
      const text = [...words.slice(0, i), `____${trailing}`, ...words.slice(i + t.length)].join(' ')
      return { text, answer }
    }
  }
  return null
}

/** O'zbekcha apostroflarni chiroyli shaklga: o' -> o‘, g' -> g‘. */
export function prettyUz(s: string): string {
  return s.replace(/([oOgG])['’`ʼ]/g, '$1‘')
}
