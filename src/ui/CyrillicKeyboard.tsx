import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { ArrowBigUp, Delete, Keyboard, Smartphone } from 'lucide-react'
import { applyKey, KEY_ROWS, shouldCapitalize, type KeyAction } from '../core/keyboard'
import { useSettings } from '../stores/settings'
import { cn } from './cn'

export type TextField = HTMLInputElement | HTMLTextAreaElement

/**
 * Ekrandagi kirill klaviaturasi (ЙЦУКЕН). Fokus yozish maydonida qoladi, kursor joyi saqlanadi.
 * Tugmalar orasida "o'lik" joy yo'q: bosish maydoni qo'shni tugmagacha davom etadi.
 */
export function CyrillicKeyboard({ fieldRef, value, onChange, disabled, sentence = false }: {
  fieldRef: RefObject<TextField | null>
  value: string
  onChange: (v: string) => void
  disabled?: boolean
  /** Gap yozilmoqda: bosh harf avtomatik. */
  sentence?: boolean
}) {
  const on = useSettings((s) => s.cyrKeyboard)
  const set = useSettings((s) => s.set)
  const [shift, setShift] = useState(false)
  const caret = useRef<number | null>(null)

  useLayoutEffect(() => {
    if (caret.current === null) return
    fieldRef.current?.setSelectionRange(caret.current, caret.current)
    caret.current = null
  }, [value, fieldRef])

  const press = (key: KeyAction) => {
    if (disabled) return
    const el = fieldRef.current
    const cur = el?.value ?? value
    const state = { value: cur, start: el?.selectionStart ?? cur.length, end: el?.selectionEnd ?? cur.length }
    const upper = key.type === 'char' && (shift || (sentence && shouldCapitalize(state)))
    const next = applyKey(state, upper && key.type === 'char' ? { type: 'char', char: key.char.toUpperCase() } : key)
    if (shift) setShift(false)
    if (next.value !== cur) {
      caret.current = next.start
      onChange(next.value)
    }
    el?.focus({ preventScroll: true })
  }
  // pointerdown'da fokus maydondan ketmasin
  const keep = (e: React.SyntheticEvent) => e.preventDefault()

  if (!on)
    return (
      <div className="flex justify-center">
        <button type="button" onMouseDown={keep} onClick={() => set({ cyrKeyboard: true })} className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-bold text-ink-2 hover:bg-surface-2">
          <Keyboard className="size-4" aria-hidden /> Ekran klaviaturasi
        </button>
      </div>
    )

  const key = (label: React.ReactNode, name: string, action: () => void, cls = 'flex-1', face = '') => (
    <button key={name} type="button" tabIndex={-1} disabled={disabled} aria-label={name} onMouseDown={keep} onClick={action} className={cn('group h-12 min-w-0 p-[2px] disabled:opacity-50', cls)}>
      <span className={cn('grid h-full w-full place-items-center rounded-[9px] border border-line bg-surface-2 text-[1.1875rem] font-bold transition-colors group-hover:bg-surface-3 group-active:bg-brand group-active:text-on-brand', face)}>{label}</span>
    </button>
  )
  const last = KEY_ROWS.length - 1
  return (
    <div role="group" aria-label="Kirill klaviaturasi" data-testid="cyr-keyboard" className="-mx-3 select-none touch-manipulation sm:mx-0">
      {KEY_ROWS.map((row, r) => (
        <div key={r} className={cn('flex', r === 1 && 'px-[4%]')}>
          {r === last && key(<ArrowBigUp className="size-5" aria-hidden />, 'Bosh harf', () => setShift((v) => !v), 'flex-[1.25]', shift ? 'bg-brand text-on-brand' : 'text-ink-2')}
          {row.map((c) => key(shift ? c.toUpperCase() : c, c, () => press({ type: 'char', char: c })))}
          {r === last && key(<Delete className="size-5" aria-hidden />, 'O‘chirish', () => press({ type: 'backspace' }), 'flex-[1.25]', 'text-ink-2')}
        </div>
      ))}
      <div className="flex">
        {key(<span className="flex items-center gap-1 px-1 text-xs"><Smartphone className="size-4 shrink-0" aria-hidden /><span className="leading-tight">Telefon klaviaturasi</span></span>, 'Telefon klaviaturasi', () => {
          set({ cyrKeyboard: false })
          const el = fieldRef.current
          // iOS/Android o'z klaviaturasini ko'rsatishi uchun fokus qayta beriladi
          el?.blur()
          requestAnimationFrame(() => el?.focus({ preventScroll: true }))
        }, 'flex-[3]', 'text-ink-2')}
        {key('bo‘sh joy', 'Bo‘sh joy', () => press({ type: 'space' }), 'flex-[5]', 'text-sm text-ink-2')}
        {sentence && key(',', 'Vergul', () => press({ type: 'char', char: ',' }))}
        {sentence && key('.', 'Nuqta', () => press({ type: 'char', char: '.' }))}
        {sentence && key('?', 'So‘roq belgisi', () => press({ type: 'char', char: '?' }))}
      </div>
    </div>
  )
}
