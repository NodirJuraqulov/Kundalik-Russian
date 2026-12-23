/** Ekrandagi kirill klaviaturasi: sof mantiq (kursor, belgilash, o'chirish). */
export interface FieldState {
  value: string
  start: number
  end: number
}

export type KeyAction = { type: 'char'; char: string } | { type: 'backspace' } | { type: 'space' }

/** ЙЦУКЕН tartibi. ё alohida tugma — oxirgi qatorda. */
export const KEY_ROWS: readonly (readonly string[])[] = [
  ['й', 'ц', 'у', 'к', 'е', 'н', 'г', 'ш', 'щ', 'з', 'х', 'ъ'],
  ['ф', 'ы', 'в', 'а', 'п', 'р', 'о', 'л', 'д', 'ж', 'э'],
  ['я', 'ч', 'с', 'м', 'и', 'т', 'ь', 'б', 'ю', 'ё'],
]

export function applyKey(s: FieldState, key: KeyAction): FieldState {
  const start = Math.max(0, Math.min(s.start, s.end, s.value.length))
  const end = Math.min(s.value.length, Math.max(s.start, s.end))
  if (key.type === 'backspace') {
    if (start !== end) return { value: s.value.slice(0, start) + s.value.slice(end), start, end: start }
    if (start === 0) return { value: s.value, start: 0, end: 0 }
    // Urg'u belgisi harf bilan birga o'chadi; surrogat juftlik ham bo'linmaydi
    let from = start - 1
    while (from > 0 && /[\u0300-\u036f\udc00-\udfff]/.test(s.value[from] as string)) from -= 1
    return { value: s.value.slice(0, from) + s.value.slice(start), start: from, end: from }
  }
  const text = key.type === 'space' ? ' ' : key.char
  // Boshida yoki ketma-ket ikkita bo'sh joy kerak emas
  if (text === ' ' && (start === 0 || s.value[start - 1] === ' ')) return { value: s.value, start, end }
  const value = s.value.slice(0, start) + text + s.value.slice(end)
  const pos = start + text.length
  return { value, start: pos, end: pos }
}

/** Bosh harf kerakmi: gap boshida (ko'p qatorli maydonlar uchun). */
export function shouldCapitalize(s: FieldState): boolean {
  return /(^|[.!?]\s+)$/.test(s.value.slice(0, Math.min(s.start, s.end)))
}
