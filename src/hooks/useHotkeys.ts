import { useEffect, useRef } from 'react'

export type HotkeyMap = Partial<Record<string, (e: KeyboardEvent) => void>>

/** Klaviatura yorliqlari. Matn maydonida yozilayotganda (Enter'dan tashqari) ishlamaydi. */
export function useHotkeys(map: HotkeyMap, enabled = true) {
  const ref = useRef(map)
  useEffect(() => {
    ref.current = map
  })
  useEffect(() => {
    if (!enabled) return
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target as HTMLElement | null
      const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)
      const key = e.key === ' ' ? 'Space' : e.key.length === 1 ? e.key.toLowerCase() : e.key
      if (typing && key !== 'Enter' && key !== 'Escape') return
      if (key === 'Space' && t && (t.tagName === 'BUTTON' || t.getAttribute('role') === 'button')) {
        // Fokus tugmada bo'lsa, Space tugmani bosadi; dublikat bo'lmasin
        if (!ref.current.Space) return
      }
      const fn = ref.current[key]
      if (fn) {
        e.preventDefault()
        fn(e)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enabled])
}
