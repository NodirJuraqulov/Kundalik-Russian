/**
 * Ruscha matn bilan ishlash. Kontentda ikki xil belgi bor:
 *  - urg'u: unlidan keyingi U+0301 (молоко́);
 *  - so'zlovchi jinsi: "Я {был|была} дома" — chapda erkak, o'ngda ayol shakli.
 * Ekranga chiqarishdan oldin formatRu(), ovozga berishdan oldin plainRu() qo'llanadi.
 */
export const STRESS = '\u0301'
export type SpeakerGender = 'm' | 'f'

const GENDER_RE = /\{([^{}|:]*)\|([^{}|]*)\}/g
const COLLOQUIAL: Record<string, string> = {
  'щас': 'сейчас', 'ща': 'сейчас', 'чё': 'что', 'че': 'что', 'чо': 'что', 'шо': 'что', 'ниче': 'ничего', 'ничё': 'ничего', 'здрасьте': 'здравствуйте', 'здрасте': 'здравствуйте',
  'тыща': 'тысяча', 'тыщу': 'тысячу', 'тыщи': 'тысячи', 'тыщ': 'тысяч', 'спасиб': 'спасибо', 'пасиб': 'спасибо', 'пасибо': 'спасибо', 'пожалста': 'пожалуйста', 'пожалста́': 'пожалуйста',
  'ваще': 'вообще', 'када': 'когда', 'грит': 'говорит', 'грю': 'говорю', 'тока': 'только', 'скока': 'сколько', 'наверн': 'наверное', 'наверно': 'наверное', 'чтоб': 'чтобы', 'вобщем': 'в общем',
}

export function stripStress(s: string): string {
  return s.replaceAll(STRESS, '')
}

export function applyGender(s: string, gender: SpeakerGender): string {
  return s.replace(GENDER_RE, (_, m: string, f: string) => (gender === 'm' ? m : f))
}

/** Ikkala jins shakli (belgi bo'lmasa — bitta variant). */
export function genderVariants(s: string): string[] {
  const m = applyGender(s, 'm')
  const f = applyGender(s, 'f')
  return m === f ? [m] : [m, f]
}

/** Ekranga chiqadigan ko'rinish. */
export function formatRu(s: string, opts: { gender: SpeakerGender; stress: boolean }): string {
  const g = applyGender(s, opts.gender)
  return opts.stress ? g : stripStress(g)
}

/** Ovoz uchun: belgilar ham, urg'u ham yo'q. */
export function plainRu(s: string, gender: SpeakerGender): string {
  return stripStress(applyGender(s, gender))
}

/** Solishtirish uchun: urg'u, katta-kichik harf va tinish belgilari hisobga olinmaydi, ё = е. */
export function normalize(s: string): string {
  return stripStress(s.normalize('NFC'))
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[‘’ʼʻ`´]/g, "'")
    .replace(/[.,!?;:"“”„«»()…–—-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const COLLOQUIAL_NORM = new Map(Object.entries(COLLOQUIAL).map(([k, v]) => [normalize(k), normalize(v)]))

/** Normallashtirish + og'zaki shakllarni to'liq shaklga keltirish (щас = сейчас). */
export function expand(s: string): string {
  return normalize(s)
    .split(' ')
    .map((w) => COLLOQUIAL_NORM.get(w) ?? w)
    .join(' ')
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
 * Yozilgan javobni tekshirish. Erkak va ayol shakllari ikkalasi ham qabul qilinadi.
 * Kichik imlo xatosi "almost" (deyarli) — to'g'ri hisoblanadi, lekin to'g'ri yozilishi ko'rsatiladi.
 */
export function checkTyped(input: string, targets: string | readonly string[]): AnswerVerdict {
  const list = (typeof targets === 'string' ? [targets] : targets).flatMap(genderVariants)
  const got = expand(input)
  if (!got) return 'wrong'
  let best: AnswerVerdict = 'wrong'
  for (const t of list) {
    const want = expand(t)
    if (got === want) return 'correct'
    const allowed = want.length >= 12 ? 2 : want.length >= 5 ? 1 : 0
    if (levenshtein(got, want) <= allowed) best = 'almost'
  }
  return best
}

/** Gapni chiplar (so'zlar)ga bo'lish; tinish belgisi oxirgi so'zga yopishib qoladi, yakka tire tashlanadi. */
export function tokenize(sentence: string): string[] {
  return sentence.trim().split(/\s+/).filter((t) => /[\p{L}\d_]/u.test(t))
}

export function joinTokens(tokens: readonly string[]): string {
  return tokens.join(' ')
}

/** Chip-javobni solishtirish: tinish belgisi, katta harf, urg'u va so'zlovchi jinsi hisobga olinmaydi. */
export function sameSentence(a: string, b: string): boolean {
  const right = new Set(genderVariants(b).map(expand))
  return genderVariants(a).some((x) => right.has(expand(x)))
}

function similarityTo(heard: string, target: string): number {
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

/** Nutqni tanish natijasini maqsad gap bilan solishtirish (0..1); ikkala jins shakli ham sinab ko'riladi. */
export function speechSimilarity(heard: string, target: string): number {
  return Math.max(...genderVariants(target).map((t) => similarityTo(heard, t)))
}

// ---------- so'z shakllari ----------

/** So'zning gapda uchrashi mumkin bo'lgan shakllarini topish uchun kerakli maydonlar. */
export interface Inflected {
  ru: string
  forms?: readonly string[]
  cases?: readonly string[]
  plural?: string
  genitive?: string
  adj?: readonly string[]
  also?: readonly string[]
}

/** O'zak: tipik qo'shimchalar olib tashlanadi (работать → работ, новый → нов, кухня → кухн). */
export function stemOf(word: string): string {
  let w = normalize(word)
  const full = w
  w = w.replace(/(ться|тись|чься)$/, 'ть')
  if (/(ть|ти|чь)$/.test(w) && w.length > 4) w = w.replace(/[аеиоуыяю]?(ть|ти|чь)$/, '')
  else if (/(ый|ий|ой|ая|яя|ое|ее|ые|ие)$/.test(w) && w.length > 4) w = w.slice(0, -2)
  else w = w.replace(/[аеиоуыэюяьй]$/, '')
  return w.length >= 2 ? w : full
}

function tokenMatches(token: string, part: string, extra: ReadonlySet<string>): boolean {
  if (token === part || extra.has(token)) return true
  if (part.length < 3) return false
  const stem = stemOf(part)
  return stem.length >= 2 && token.startsWith(stem) && token.length <= part.length + 4
}

/** я/ты/они shakllaridan qolganlarini hosil qilish: живёшь → живёт, живём, живёте; ищут → ищи, ищите. */
function conjugate(forms: readonly string[] | undefined): string[] {
  if (forms?.length !== 3) return []
  const [, second, third] = forms.map((f) => normalize(f).split(' ')[0] as string) as [string, string, string]
  const refl = /ся$/.test(second)
  const base = second.replace(/шь(ся)?$/, '')
  const stem = third.replace(/(ут|ют|ат|ят)(ся)?$/, '')
  return [
    ...[`${base}т`, `${base}м`].map((f) => (refl ? `${f}ся` : f)),
    ...[`${base}те`, `${stem}и`, `${stem}ите`, `${stem}йте`].map((f) => (refl ? `${f}сь` : f)),
    refl ? `${stem}йся` : `${stem}й`,
  ]
}

/** Notekis ko'plikning kelishiklari: иностранцы → иностранцев, иностранцам … */
function pluralCases(plural: string | undefined): string[] {
  if (!plural) return []
  const stem = normalize(plural).replace(/[ыиая]$/, '')
  return ['ов', 'ев', 'ей', 'ам', 'ям', 'ами', 'ями', 'ах', 'ях'].map((e) => stem + e)
}

function extraForms(w: Inflected): Set<string> {
  const list = [
    ...(w.forms ?? []), ...conjugate(w.forms), ...(w.cases ?? []), ...(w.adj ?? []), ...(w.also ?? []), w.plural ?? '', w.genitive ?? '', ...pluralCases(w.plural),
  ]
  return new Set(list.flatMap((x) => genderVariants(x)).flatMap((x) => normalize(x).split(' ')).filter(Boolean))
}

/** Gapdagi so'zlar orasidan maqsad so'z (yoki birikma) joyini topish: [boshi, oxiri). */
export function findTarget(sentence: string, target: string | Inflected): [number, number] | null {
  const w: Inflected = typeof target === 'string' ? { ru: target } : target
  const words = tokenize(sentence).map((t) => normalize(applyGender(t, 'm')))
  const extra = extraForms(w)
  // Avval aynan o'zi, keyin shakllari — "стоит" bilan "сто" adashmasin
  for (const exact of [true, false]) {
    for (const variant of genderVariants(w.ru)) {
      const parts = tokenize(variant).map(normalize)
      if (!parts.length) continue
      for (let i = 0; i + parts.length <= words.length; i++) {
        const ok = parts.every((p, k) => {
          const tok = words[i + k] as string
          return exact ? tok === p : tokenMatches(tok, p, extra)
        })
        if (ok) return [i, i + parts.length]
      }
    }
  }
  return null
}

/** Maqsad so'z gapda bormi (urg'u va so'z o'zgarishi hisobga olinmaydi; birikma orasiga so'z kirishi mumkin). */
export function containsTarget(sentence: string, target: string | Inflected): boolean {
  if (findTarget(sentence, target)) return true
  const w: Inflected = typeof target === 'string' ? { ru: target } : target
  const parts = tokenize(applyGender(w.ru, 'm')).map(normalize)
  if (parts.length < 2) return false
  const extra = extraForms(w)
  const words = tokenize(sentence).map((t) => normalize(applyGender(t, 'm')))
  let pos = -1
  for (const p of parts) {
    const from = pos + 1
    const next = words.findIndex((x, i) => i >= from && (pos < 0 || i <= pos + 4) && tokenMatches(x, p, extra))
    if (next < 0) return false
    pos = next
  }
  return true
}

/** Gapdagi maqsad so'zni bo'sh joy bilan almashtirish (fill-the-gap). Javob — gapdagi haqiqiy shakl. */
export function blankTarget(sentence: string, target: string | Inflected): { text: string; answer: string } | null {
  const at = findTarget(sentence, target)
  if (!at) return null
  const words = tokenize(sentence)
  const original = words.slice(at[0], at[1]).join(' ')
  const trailing = original.match(/[.,!?;:»]+$/)?.[0] ?? ''
  const answer = original.replace(/[.,!?;:»]+$/, '').replace(/^[«"]/, '')
  const text = [...words.slice(0, at[0]), `____${trailing}`, ...words.slice(at[1])].join(' ')
  return { text, answer }
}

/** O'zbekcha apostroflarni chiroyli shaklga: o' -> o‘, g' -> g‘. */
export function prettyUz(s: string): string {
  return s.replace(/([oOgG])['’`ʼ]/g, '$1‘')
}
