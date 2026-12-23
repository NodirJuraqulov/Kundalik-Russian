/**
 * Yumshoq eslatma: faqat o'rnatilgan PWA'da, brauzer ruxsat bersa va foydalanuvchi yoqsa.
 * Periodic Background Sync (Chromium, o'rnatilgan PWA) orqali kuniga ko'pi bilan bir marta
 * "bugun hali mashq qilinmagan" bo'lsa SW bildirishnoma ko'rsatadi. iOS/Firefox'da ishlamaydi —
 * buni sozlamalarda ochiq aytamiz.
 */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true
}

export function reminderSupport(): 'ok' | 'not-installed' | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) return 'unsupported'
  if (!isStandalone()) return 'not-installed'
  return 'ok'
}

interface PeriodicSyncManager {
  register(tag: string, opts: { minInterval: number }): Promise<void>
  unregister(tag: string): Promise<void>
}

const TAG = 'ki-daily-reminder'

export async function enableReminder(): Promise<'enabled' | 'denied' | 'unsupported'> {
  if (reminderSupport() !== 'ok') return 'unsupported'
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') return 'denied'
  const reg = await navigator.serviceWorker.ready
  const ps = (reg as unknown as { periodicSync?: PeriodicSyncManager }).periodicSync
  if (!ps) return 'unsupported'
  try {
    await ps.register(TAG, { minInterval: 12 * 60 * 60 * 1000 })
    return 'enabled'
  } catch {
    return 'unsupported'
  }
}

export async function disableReminder(): Promise<void> {
  if (!('serviceWorker' in navigator)) return
  const reg = await navigator.serviceWorker.getRegistration()
  const ps = (reg as unknown as { periodicSync?: PeriodicSyncManager } | undefined)?.periodicSync
  await ps?.unregister(TAG).catch(() => undefined)
}
