import { describe, expect, it } from 'vitest'
import { applyKey, KEY_ROWS, shouldCapitalize, type FieldState } from '../../src/core/keyboard'

const at = (value: string, start = value.length, end = start): FieldState => ({ value, start, end })
const type = (s: FieldState, text: string) => [...text].reduce((cur, char) => applyKey(cur, char === ' ' ? { type: 'space' } : { type: 'char', char }), s)

describe('ekrandagi kirill klaviaturasi', () => {
  it('33 ta harfning hammasi bor, takrorsiz', () => {
    const keys = KEY_ROWS.flat()
    expect([...keys].sort()).toEqual([...'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'].sort())
  })
  it('harf va bo‘sh joy yozadi, kursor oldinga siljiydi', () => {
    expect(type(at(''), 'я дома')).toEqual(at('я дома'))
  })
  it('kursor o‘rtada bo‘lsa — o‘sha joyga yozadi', () => {
    expect(applyKey(at('кхня', 1), { type: 'char', char: 'у' })).toEqual(at('кухня', 2))
  })
  it('belgilangan qism almashtiriladi yoki o‘chiriladi', () => {
    expect(applyKey(at('кот', 0, 3), { type: 'char', char: 'я' })).toEqual(at('я', 1))
    expect(applyKey(at('котик', 3, 5), { type: 'backspace' })).toEqual(at('кот', 3))
  })
  it('o‘chirish: harf urg‘usi bilan birga, boshida hech narsa qilmaydi', () => {
    expect(applyKey(at('да́'), { type: 'backspace' })).toEqual(at('д'))
    expect(applyKey(at('дом', 0), { type: 'backspace' })).toEqual(at('дом', 0))
  })
  it('boshida va ketma-ket bo‘sh joy qo‘yilmaydi', () => {
    expect(applyKey(at(''), { type: 'space' })).toEqual(at(''))
    expect(applyKey(at('я '), { type: 'space' })).toEqual(at('я '))
  })
  it('gap boshida bosh harf', () => {
    expect(shouldCapitalize(at(''))).toBe(true)
    expect(shouldCapitalize(at('Да. '))).toBe(true)
    expect(shouldCapitalize(at('Да, '))).toBe(false)
  })
})
