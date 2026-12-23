import { useEffect } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { toast } from '../stores/ui'

/** Yangi versiya chiqqanda yumshoq taklif; offline tayyor bo'lganda bir martalik xabar. */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({ immediate: true })

  useEffect(() => {
    if (needRefresh) toast('Yangi versiya tayyor.', 'info', { label: 'Yangilash', run: () => void updateServiceWorker(true) })
  }, [needRefresh, updateServiceWorker])

  useEffect(() => {
    if (offlineReady) {
      toast('Ilova endi internetsiz ham ishlaydi.', 'success')
      setOfflineReady(false)
    }
  }, [offlineReady, setOfflineReady])

  return null
}
