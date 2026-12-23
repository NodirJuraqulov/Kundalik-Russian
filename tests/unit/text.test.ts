import { describe, expect, it } from 'vitest'
import type { Word } from '../../src/content/types'
import { slugify } from '../../src/content/validate'
import { fillTemplate, matchesCheck, slotMatches } from '../../src/core/studio'
import { blankTarget, checkTyped, containsTarget, expand, formatRu, genderVariants, normalize, plainRu, prettyUz, sameSentence, speechSimilarity } from '../../src/core/text'

const word = (w: Partial<Word>): Word => ({
  id: 'x', ru: 'x', uz: 'x', partOfSpeech: 'noun', topic: 'home', level: 1, emoji: '🏠', exampleRu: '', exampleUz: '', ...w,
})
const kitchen = word({ ru: 'ку́хня', gender: 'f', cases: ['ку́хни', 'ку́хне', 'ку́хню', 'ку́хней', 'ку́хне'], place: 'на', use: 'place' })

describe('ruscha normallashtirish', () => {
  it('urg‘u belgisi, katta harf va tinish belgisi hisobga olinmaydi', () => {
    expect(normalize('Приве́т, как дела́?')).toBe('привет как дела')
    expect(checkTyped('ПРИВЕТ', 'приве́т')).toBe('correct')
  })
  it('ё = е', () => {
    expect(checkTyped('еще', 'ещё')).toBe('correct')
    expect(checkTyped('ещё', 'еще')).toBe('correct')
    expect(sameSentence('Все хорошо', 'Всё хорошо́!')).toBe(true)
  })
  it('jins: ikkala shakl ham qabul qilinadi, ko‘rsatishda tanlangani', () => {
    expect(genderVariants('Я {был|была́} до́ма').map(normalize)).toEqual(['я был дома', 'я была дома'])
    expect(checkTyped('я была дома', 'Я {был|была́} до́ма')).toBe('correct')
    expect(checkTyped('я был дома', 'Я {был|была́} до́ма')).toBe('correct')
    expect(formatRu('Я {был|была́} до́ма', { gender: 'f', stress: true })).toBe('Я была́ до́ма')
    expect(formatRu('Я {был|была́} до́ма', { gender: 'm', stress: false })).toBe('Я был дома')
    expect(plainRu('Я {уста́л|уста́ла}', 'f')).toBe('Я устала')
  })
  it('og‘zaki shakllar to‘liq shaklga teng', () => {
    expect(expand('Щас приду')).toBe('сейчас приду')
    expect(sameSentence('щас приду', 'Сейча́с приду́')).toBe(true)
  })
})

describe('matn tekshiruvi', () => {
  it('yozilgan javob: to‘g‘ri, deyarli, xato', () => {
    expect(checkTyped('Кухня', 'ку́хня')).toBe('correct')
    expect(checkTyped('кухна', 'ку́хня')).toBe('almost')
    expect(checkTyped('спальня', 'ку́хня')).toBe('wrong')
    expect(checkTyped('  ', 'ку́хня')).toBe('wrong')
  })
  it('chiplar: tartib muhim, tinish belgisi emas', () => {
    expect(sameSentence('Я не знаю', 'Я не зна́ю.')).toBe(true)
    expect(sameSentence('Знаю я не', 'Я не зна́ю.')).toBe(false)
  })
  it('nutq o‘xshashligi', () => {
    expect(speechSimilarity('можно счет пожалуйста', 'Мо́жно счёт, пожа́луйста?')).toBe(1)
    expect(speechSimilarity('счет', 'Мо́жно счёт, пожа́луйста?')).toBeLessThan(0.5)
  })
  it('maqsad so‘z: kelishik, tuslanish va notekis shakllar', () => {
    expect(containsTarget('Ма́ма на ку́хне.', kitchen)).toBe(true)
    expect(containsTarget('Мы живём здесь.', { ru: 'жить', forms: ['живу́', 'живёшь', 'живу́т'] })).toBe(true)
    expect(containsTarget('Не волну́йтесь!', { ru: 'волнова́ться', forms: ['волну́юсь', 'волну́ешься', 'волну́ются'] })).toBe(true)
    expect(containsTarget('Он пришёл домо́й.', { ru: 'прийти́', also: ['пришёл'] })).toBe(true)
    expect(containsTarget('Я пью чай.', 'ко́фе')).toBe(false)
  })
  it('bo‘sh joy: javob gapdagi haqiqiy shakl', () => {
    expect(blankTarget('Ма́ма на ку́хне.', kitchen)).toEqual({ text: 'Ма́ма на ____.', answer: 'ку́хне' })
    expect(blankTarget('Здесь ничего́ нет.', kitchen)).toBeNull()
  })
  it('o‘zbekcha apostroflar', () => {
    expect(prettyUz("o'zbek tili, g'oya")).toBe('o‘zbek tili, g‘oya')
  })
  it('id: kirill → lotin, brat/brat’ adashmaydi', () => {
    expect(slugify('Ско́лько сто́ит?')).toBe('skoljko-stoit')
    expect(slugify('{рад|ра́да}')).toBe('rad')
    expect(slugify('брат')).not.toBe(slugify('брать'))
  })
})

describe('gap studiyasi', () => {
  it('ot kerakli kelishikda, predlog va moslashuv bilan', () => {
    expect(fillTemplate('Я иду́ {vna} {x:acc}.', kitchen)).toBe('Я иду́ на ку́хню.')
    expect(fillTemplate('Мне {agr:ну́жен|нужна́|ну́жно|нужны́} {x}.', kitchen)).toBe('Мне нужна́ ку́хня.')
    expect(fillTemplate('Нет {x:gen}.', word({ ru: 'метро́', gender: 'n', indeclinable: true }))).toBe('Нет метро́.')
  })
  it('fe’l kerakli aspektda', () => {
    const buy = word({ ru: 'купи́ть', partOfSpeech: 'verb', aspect: 'pf', pair: 'покупа́ть' })
    expect(fillTemplate('Я хочу́ {x:pf} …', buy)).toBe('Я хочу́ купи́ть …')
    expect(fillTemplate('Не на́до {x:ipf} …', buy)).toBe('Не на́до покупа́ть …')
    expect(slotMatches({ template: 'Я иду́ {vna} {x:acc}.', slot: 'noun', alternatives: [], only: 'place' }, kitchen)).toBe(true)
    expect(slotMatches({ template: 'Я иду́ {vna} {x:acc}.', slot: 'noun', alternatives: [], only: 'place' }, buy)).toBe(false)
  })
  it('andoza tekshiruvi (oddiy, jinsli va re: regex)', () => {
    expect(matchesCheck('Мне нужна́ по́мощь.', ['нужна'])).toBe(true)
    expect(matchesCheck('Я {был|была́} до́ма.', ['{был|была}'])).toBe(true)
    expect(matchesCheck('Я зна́ю.', ['не знаю'])).toBe(false)
    expect(matchesCheck('Кто́-нибудь зна́ет?', ['re:нибудь '])).toBe(true)
  })
})
