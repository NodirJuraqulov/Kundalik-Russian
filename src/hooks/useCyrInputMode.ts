import { useSettings } from '../stores/settings'

/** Yozish maydoni uchun inputMode: ekrandagi klaviatura yoqilgan bo'lsa, telefonniki chiqmaydi. */
export function useCyrInputMode(): 'none' | 'text' {
  return useSettings((s) => (s.cyrKeyboard ? 'none' : 'text'))
}
