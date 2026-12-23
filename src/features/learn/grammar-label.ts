import type { Word } from '../../content/types'

const GENDER_UZ = { m: 'мужской род (он)', f: 'женский род (она)', n: 'средний род (оно)', pl: 'faqat ko‘plikda (они)' } as const

const POS_UZ: Record<string, string> = {
  noun: 'ot', verb: 'fe’l', adjective: 'sifat', adverb: 'ravish', phrase: 'ibora', pronoun: 'olmosh', preposition: 'predlog',
  conjunction: 'bog‘lovchi', interjection: 'undov', number: 'son', particle: 'yuklama', 'question word': 'so‘roq so‘z',
}

/** Qisqa bir qatorli ma'lumot: so'z turkumi, ot jinsi yoki fe'l aspekti. */
export function grammarLabel(w: Word): string {
  const pos = POS_UZ[w.partOfSpeech] ?? w.partOfSpeech
  if (w.gender) return `${pos} · ${GENDER_UZ[w.gender]}`
  if (w.aspect) return `${pos} · ${w.aspect === 'ipf' ? 'davomli/takroriy (несов.)' : w.aspect === 'pf' ? 'bir martalik, natijali (сов.)' : 'ikki aspektli'}`
  return pos
}
