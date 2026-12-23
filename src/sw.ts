/// <reference lib="webworker" />
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: Array<{ url: string; revision: string | null }> }

// Barcha ilova fayllari (JS, CSS, shriftlar, kontent JSON) oldindan keshlanadi — 100% offline.
precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html')))

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') void self.skipWaiting()
})

// Birinchi o'rnatishda ochiq sahifani darhol nazoratga olamiz — qayta yuklamasdan offline ishlaydi.
// Yangilanishlar baribir "Yangilash" tugmasi (SKIP_WAITING) bosilgandagina faollashadi.
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

// ---- Yumshoq eslatma (Periodic Background Sync, faqat o'rnatilgan PWA va ruxsat bo'lsa) ----
function readLastActiveDay(): Promise<string | null> {
  return new Promise((resolve) => {
    const req = indexedDB.open('kundalik-ingliz')
    req.onerror = () => resolve(null)
    req.onsuccess = () => {
      try {
        const db = req.result
        const tx = db.transaction('local', 'readonly')
        const get = tx.objectStore('local').get('lastActiveDay')
        get.onsuccess = () => resolve((get.result as string | undefined) ?? null)
        get.onerror = () => resolve(null)
      } catch {
        resolve(null)
      }
    }
  })
}

function todayKey(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const MESSAGES = [
  'Bitta qisqa raund? 3 daqiqa ham yetadi ☕',
  'Bugungi kun iborasi sizni kutyapti 💬',
  'Yangi kino sahnasi tayyor 🎬',
  'Bir nechta so‘zni yangilab olamizmi? 🌱',
]

self.addEventListener('periodicsync', (event: Event) => {
  const e = event as Event & { tag: string; waitUntil: (p: Promise<unknown>) => void }
  if (e.tag !== 'ki-daily-reminder') return
  e.waitUntil(
    (async () => {
      const h = new Date().getHours()
      if (h < 9 || h > 21) return
      const last = await readLastActiveDay()
      if (last === todayKey()) return
      const body = MESSAGES[new Date().getDate() % MESSAGES.length] as string
      await self.registration.showNotification('Kundalik Ingliz', { body, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', tag: 'ki-daily' })
    })(),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    (async () => {
      const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const client = all[0]
      if (client) return (client as WindowClient).focus()
      return self.clients.openWindow('/')
    })(),
  )
})
