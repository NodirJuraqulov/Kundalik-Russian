import { describe, expect, it } from 'vitest'
import { fillTemplate, matchesCheck, toIng, withArticle } from '../../src/core/studio'
import { blankTarget, checkTyped, containsTarget, expand, prettyUz, sameSentence, speechSimilarity } from '../../src/core/text'

describe('matn tekshiruvi', () => {
  it('yozilgan javob: to‘g‘ri, deyarli, xato', () => {
    expect(checkTyped('Kitchen', 'kitchen')).toBe('correct')
    expect(checkTyped('kitchn', 'kitchen')).toBe('almost')
    expect(checkTyped('bedroom', 'kitchen')).toBe('wrong')
    expect(checkTyped('  ', 'kitchen')).toBe('wrong')
    expect(checkTyped("I'm tired", 'I am tired')).toBe('correct')
  })
  it('chiplar: tinish belgisi va qisqartmalar ahamiyatsiz', () => {
    expect(sameSentence("I don't know.", 'i do not know')).toBe(true)
    expect(sameSentence('Know I don’t', "I don't know")).toBe(false)
    expect(expand("Let's go, it's late!")).toBe('let us go it is late')
  })
  it('nutq o‘xshashligi', () => {
    expect(speechSimilarity('can I have the bill please', 'Can I have the bill, please?')).toBe(1)
    expect(speechSimilarity('the bill', 'Can I have the bill, please?')).toBeLessThan(0.5)
  })
  it('maqsad so‘z shakllari va noto‘g‘ri fe’llar', () => {
    expect(containsTarget('She went home early.', 'go')).toBe(true)
    expect(containsTarget('He is cooking dinner.', 'cook')).toBe(true)
    expect(containsTarget('Please turn it off now.', 'turn off')).toBe(true)
    expect(containsTarget('I like tea.', 'coffee')).toBe(false)
  })
  it('bo‘sh joy', () => {
    expect(blankTarget('I need a new phone.', 'phone')).toEqual({ text: 'I need a new ____.', answer: 'phone' })
    expect(blankTarget('Nothing here.', 'phone')).toBeNull()
  })
  it('o‘zbekcha apostroflar', () => {
    expect(prettyUz("o'zbek tili, g'oya")).toBe('o‘zbek tili, g‘oya')
  })
})

describe('gap studiyasi', () => {
  it('shablonni to‘ldirish', () => {
    expect(toIng('make')).toBe('making')
    expect(toIng('run')).toBe('running')
    expect(withArticle('apple')).toBe('an apple')
    expect(withArticle('university')).toBe('a university')
    expect(fillTemplate("I'm {x:ing} … right now.", 'cook')).toBe("I'm cooking … right now.")
    expect(fillTemplate('I have {x:a} …', 'idea')).toBe('I have an idea …')
  })
  it('andoza tekshiruvi (oddiy va re: regex)', () => {
    expect(matchesCheck('Can you help me?', ['can you'])).toBe(true)
    expect(matchesCheck('Could you help me?', ['can you'])).toBe(false)
    expect(matchesCheck('This is the biggest city.', ['re:\\bthe \\w+est\\b'])).toBe(true)
  })
})
