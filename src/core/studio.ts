import type { NounCase, Pattern, StudioSpec, Word } from '../content/types'
import { genderVariants, normalize } from './text'

const CASES: NounCase[] = ['gen', 'dat', 'acc', 'ins', 'pre']

/** Otning kerakli kelishigi; turlanmaydigan so'z (метро, кофе) o'zgarmaydi. */
export function caseForm(w: Word, c: NounCase): string {
  return w.cases?.[CASES.indexOf(c)] ?? w.ru
}

/** Fe'lning kerakli aspekti: o'zi mos kelmasa — juftining birinchisi. */
export function aspectForm(w: Word, aspect: 'ipf' | 'pf'): string {
  if (!w.aspect || w.aspect === aspect || w.aspect === 'both' || !w.pair) return w.ru
  return (w.pair.split(/\s*\/\s*/)[0] as string) || w.ru
}

function adjForm(w: Word, code: 'f' | 'n' | 'pl'): string {
  return w.adj?.[code === 'f' ? 0 : code === 'n' ? 1 : 2] ?? w.ru
}

/**
 * Shablonni to'ldirish:
 *  {x} — lug'at shakli; {x:gen|dat|acc|ins|pre} — ot kelishigi; {x:ipf|pf} — fe'l aspekti;
 *  {x:f|n|pl} — sifat shakli; {agr:нужен|нужна|нужно|нужны} — ot jinsiga moslashuvchi so'z; {vna} — в/на.
 */
export function fillTemplate(template: string, w: Word): string {
  return template
    .replace(/\{agr:([^{}|]*)\|([^{}|]*)\|([^{}|]*)\|([^{}|]*)\}/g, (_, m: string, f: string, n: string, pl: string) => ({ m, f, n, pl })[w.gender ?? 'm'])
    .replace(/\{vna\}/g, w.place ?? 'в')
    .replace(/\{x(?::(\w+))?\}/g, (_, code?: string) => {
      if (!code) return w.ru
      if ((CASES as string[]).includes(code)) return caseForm(w, code as NounCase)
      if (code === 'ipf' || code === 'pf') return aspectForm(w, code)
      return adjForm(w, code as 'f' | 'n' | 'pl')
    })
}

/** So'z shu shablonda qaysi shaklda turadi: {x:pf} uchun есть → съесть. */
export function slotForm(template: string, w: Word): string {
  return fillTemplate(template.match(/\{x(?::\w+)?\}/)?.[0] ?? '{x}', w)
}

/** Tanlanmagan shablonning ko'rinishi: bo'sh joylar ___ bilan. */
export function previewTemplate(template: string): string {
  return template
    .replace(/\{agr:([^{}|]*)\|[^{}]*\}/g, '$1…')
    .replace(/\{vna\}/g, 'в/на')
    .replace(/\{x(:\w+)?\}/g, '___')
}

const CASE_UZ: Record<NounCase, string> = {
  gen: 'родительный (кого? чего?)', dat: 'дательный (кому? чему?)', acc: 'винительный (кого? что?)', ins: 'творительный (кем? чем?)', pre: 'предложный (о ком? где?)',
}

/** Foydalanuvchiga: bo'sh joyga qanday shakl tushadi. */
export function slotLabel(spec: StudioSpec, template: string): string {
  const code = template.match(/\{x:(\w+)\}/)?.[1]
  switch (spec.slot) {
    case 'verb':
      return code === 'pf' ? 'fe’l, tugallangan (совершенный)' : code === 'ipf' ? 'fe’l, davomli (несовершенный)' : 'fe’l, infinitiv'
    case 'noun':
      return code && code in CASE_UZ ? `ot, ${CASE_UZ[code as NounCase]}` : 'ot, именительный (кто? что?)'
    case 'adjective':
      return code === 'f' ? 'sifat, женский род' : code === 'n' ? 'sifat, средний род' : code === 'pl' ? 'sifat, ko‘plik' : 'sifat, мужской род'
    case 'none':
      return ''
  }
}

/** Ham joy, ham "menda bor" bo'ladigan otlar. */
const PLACE_AND_OWN = new Set(['rabota', 'dacha', 'kvartira', 'balkon', 'vstrecha', 'kontsert', 'trenirovka', 'parkovka', 'komnata', 'dvor'])

/** Studiyada tanlash mumkin bo'lgan so'zlar: slot turi, kelishik va aspektga mos. */
export function slotMatches(spec: StudioSpec, w: Word): boolean {
  const all = [spec.template, ...spec.alternatives].join(' ')
  switch (spec.slot) {
    case 'verb': {
      if (w.partOfSpeech !== 'verb') return false
      const need = all.includes('{x:pf}') ? 'pf' : all.includes('{x:ipf}') ? 'ipf' : null
      return !need || w.aspect === need || w.aspect === 'both' || !!w.pair
    }
    case 'noun':
      if (w.partOfSpeech !== 'noun' || !w.gender) return false
      if (/\{x:(gen|dat|acc|ins|pre)\}/.test(all) && !w.cases && !w.indeclinable) return false
      if (w.use === 'none') return false
      if (spec.only === 'place') return !!w.place && (w.use === 'place' || PLACE_AND_OWN.has(w.id))
      if (spec.only === 'person') return w.use === 'person'
      if (spec.only === 'thing') return w.use === 'thing'
      if (spec.only === 'own') return w.use === 'thing' || w.use === 'own' || w.use === 'person'
      return true
    case 'adjective':
      return w.partOfSpeech === 'adjective' && !!w.adj && w.use !== 'none'
    case 'none':
      return false
  }
}

/** Foydalanuvchi o'zi yozgan gap andozaga mosmi? Bo'lak so'z boshidan mos kelsa yetadi (нуж → нужен/нужна). */
export function matchesCheck(sentence: string, checks: readonly string[]): boolean {
  return genderVariants(sentence).some((variant) => {
    const s = ` ${normalize(variant)} `
    return checks.some((frag) => {
      if (frag.startsWith('re:')) return new RegExp(frag.slice(3), 'iu').test(s)
      return genderVariants(frag).some((f) => s.includes(` ${normalize(f)}`))
    })
  })
}

export function usesPattern(sentence: string, pattern: Pattern): boolean {
  return matchesCheck(sentence, pattern.check)
}

export function capitalize(s: string): string {
  return s ? s[0]!.toUpperCase() + s.slice(1) : s
}

export function wordCount(s: string): number {
  return s.trim().split(/\s+/).filter((t) => /[\p{L}\d]/u.test(t)).length
}
