import { useEffect } from 'react'
import { configureFeedback } from '../services/feedback'
import { waitForVoices } from '../services/speech'
import { useProgress } from '../stores/progress'
import { useSession } from '../stores/session'
import { useSettings } from '../stores/settings'
import { useSync } from '../stores/sync'
import { isSyncConfigured } from '../data/sync/config'
import { useMediaQuery } from '../hooks/useMediaQuery'

/** Ilova ishga tushganda: progress va sessiyani yuklash, mavzu, ovoz/haptika sozlamalari. */
export function useBootstrap(): boolean {
  const ready = useProgress((s) => s.ready)
  const theme = useSettings((s) => s.theme)
  const sound = useSettings((s) => s.sound)
  const haptics = useSettings((s) => s.haptics)
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')

  useEffect(() => {
    void useProgress.getState().init()
    void useSession.getState().load()
    void waitForVoices()
    if (isSyncConfigured) {
      void useProgress.getState().init().then(() => useSync.getState().init())
      // Ilovaga qaytganda va har 5 daqiqada fon sinxronizatsiyasi
      const onVis = () => document.visibilityState === 'visible' && void useSync.getState().syncNow()
      document.addEventListener('visibilitychange', onVis)
      const id = setInterval(() => void useSync.getState().syncNow(), 5 * 60_000)
      return () => {
        document.removeEventListener('visibilitychange', onVis)
        clearInterval(id)
      }
    }
  }, [])

  useEffect(() => {
    const dark = theme === 'dark' || (theme === 'system' && systemDark)
    document.documentElement.classList.toggle('dark', dark)
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', dark ? '#082D1A' : '#0C3A22'))
  }, [theme, systemDark])

  useEffect(() => configureFeedback({ sound, haptics }), [sound, haptics])

  // iOS klaviaturasi ochilganda ko'rinadigan balandlik (yozish mashqlari uchun)
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const set = () => document.documentElement.style.setProperty('--app-h', `${Math.round(vv.height)}px`)
    set()
    vv.addEventListener('resize', set)
    return () => vv.removeEventListener('resize', set)
  }, [])

  return ready
}
