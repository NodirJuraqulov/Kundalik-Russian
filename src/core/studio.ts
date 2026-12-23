import type { Pattern, SlotType, Word } from '../content/types'
import { normalize } from './text'

const ING_IRREGULAR: Record<string, string> = {
  be: 'being', see: 'seeing', flee: 'fleeing', agree: 'agreeing', die: 'dying', lie: 'lying', tie: 'tying',
  visit: 'visiting', open: 'opening', listen: 'listening', happen: 'happening', travel: 'traveling', cancel: 'canceling',
  enter: 'entering', offer: 'offering', order: 'ordering', answer: 'answering', remember: 'remembering', wonder: 'wondering',
  cover: 'covering', deliver: 'delivering', borrow: 'borrowing', follow: 'following', fix: 'fixing', mix: 'mixing',
  relax: 'relaxing', snow: 'snowing', show: 'showing', grow: 'growing', play: 'playing', stay: 'staying', pay: 'paying',
  forget: 'forgetting', begin: 'beginning', prefer: 'preferring', admit: 'admitting', refer: 'referring',
  edit: 'editing', limit: 'limiting', wait: 'waiting', eat: 'eating', rain: 'raining', cook: 'cooking',
  meet: 'meeting', sleep: 'sleeping', need: 'needing', feel: 'feeling', look: 'looking', read: 'reading', cool: 'cooling',
}

/** Fe'lga -ing qo'shish (phrasal fe'lda birinchi so'zga). */
export function toIng(verb: string): string {
  const [head = '', ...rest] = verb.trim().split(/\s+/)
  const w = head.toLowerCase()
  let ing: string
  if (ING_IRREGULAR[w]) ing = ING_IRREGULAR[w] as string
  else if (w.endsWith('ie')) ing = `${w.slice(0, -2)}ying`
  else if (w.endsWith('ee') || w.endsWith('ye') || w.endsWith('oe')) ing = `${w}ing`
  else if (w.endsWith('e') && w.length > 2) ing = `${w.slice(0, -1)}ing`
  else if (/^[^aeiou]*[aeiou][bdgklmnprtv]$/.test(w) && w.length <= 4) ing = `${w}${w.slice(-1)}ing`
  else ing = `${w}ing`
  return [ing, ...rest].join(' ')
}

export function withArticle(noun: string): string {
  const n = noun.trim()
  if (/^(the|a|an|my|your|some|any)\s/i.test(n)) return n
  return /^[aeiou]/i.test(n) && !/^(u[nr]i|use|eu|one)/i.test(n) ? `an ${n}` : `a ${n}`
}

/** Shablonni to'ldirish: {x}, {x:ing}, {x:a}. */
export function fillTemplate(template: string, word: string): string {
  return template
    .replace(/\{x:ing\}/g, toIng(word))
    .replace(/\{x:a\}/g, withArticle(word))
    .replace(/\{x\}/g, word.trim())
}

/** Studiyada tanlash mumkin bo'lgan so'zlar: slot turiga mos. */
export function slotMatches(slot: SlotType, w: Word): boolean {
  switch (slot) {
    case 'verb':
      return w.partOfSpeech === 'verb' || w.partOfSpeech === 'phrasal verb'
    case 'noun':
      return w.partOfSpeech === 'noun'
    case 'adjective':
      return w.partOfSpeech === 'adjective'
    case 'none':
      return false
  }
}

/** Foydalanuvchi o'zi yozgan gap andozaga mosmi? */
export function matchesCheck(sentence: string, checks: readonly string[]): boolean {
  const s = ` ${normalize(sentence)} `
  return checks.some((frag) => {
    if (frag.startsWith('re:')) return new RegExp(frag.slice(3), 'i').test(s)
    const f = normalize(frag)
    return s.includes(` ${f} `) || s.includes(` ${f}`)
  })
}

export function usesPattern(sentence: string, pattern: Pattern): boolean {
  return matchesCheck(sentence, pattern.check)
}

export function capitalize(s: string): string {
  return s ? s[0]!.toUpperCase() + s.slice(1) : s
}

export function wordCount(s: string): number {
  return s.trim().split(/\s+/).filter(Boolean).length
}
