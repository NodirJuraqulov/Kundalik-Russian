import { useCallback } from 'react'
import { formatRu } from '../core/text'
import { useSettings } from '../stores/settings'

/** Ruscha matnni foydalanuvchi sozlamasiga moslash: so'zlovchi jinsi va urg'u belgilari. */
export function useRu(): (text: string) => string {
  const gender = useSettings((s) => s.gender)
  const stress = useSettings((s) => s.stressMarks)
  return useCallback((text: string) => formatRu(text, { gender, stress }), [gender, stress])
}
