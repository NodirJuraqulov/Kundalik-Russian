import { create } from 'zustand'
import { getLocal, LOCAL, setLocal } from '../data/db'
import { isSyncConfigured } from '../data/sync/config'
import type { SyncMeta } from '../data/sync/supabase'
import { useProgress } from './progress'

type Status = 'off' | 'signed-out' | 'idle' | 'syncing' | 'error'

interface SyncStore {
  status: Status
  email: string | null
  lastSyncAt: number | null
  error: string | null
  init: () => Promise<void>
  syncNow: () => Promise<void>
  /** Parolni tiklash havolasi orqali kirildi — yangi parol so'raladi. */
  recovery: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string) => Promise<void>
  resetPassword: (email: string) => Promise<void>
  setNewPassword: (password: string) => Promise<void>
  signOut: () => Promise<void>
}

const loadSync = () => import('../data/sync/supabase')

/** Ixtiyoriy Supabase sinxronizatsiyasi. Sozlanmagan bo'lsa — butunlay o'chiq, kod ham yuklanmaydi. */
export const useSync = create<SyncStore>((set, get) => ({
  status: isSyncConfigured ? 'signed-out' : 'off',
  email: null,
  lastSyncAt: null,
  error: null,
  recovery: false,
  init: async () => {
    if (!isSyncConfigured) return
    try {
      const m = await loadSync()
      const session = await m.currentSession()
      const meta = await getLocal<SyncMeta>(LOCAL.syncMeta)
      set({ email: session?.user.email ?? null, status: session ? 'idle' : 'signed-out', lastSyncAt: meta?.lastSyncAt ?? null })
      const client = await m.getClient()
      client.auth.onAuthStateChange((event, s) => {
        if (event === 'PASSWORD_RECOVERY') set({ recovery: true })
        const wasSignedOut = get().status === 'signed-out'
        set({ email: s?.user.email ?? null, status: s ? (get().status === 'syncing' ? 'syncing' : 'idle') : 'signed-out' })
        // Endigina kirildi — darhol birinchi sinxronlash (Supabase callback'i ichida emas, keyingi tikda)
        if (s && wasSignedOut) setTimeout(() => void get().syncNow(), 0)
      })
      if (session) await get().syncNow()
    } catch (e) {
      set({ status: 'error', error: e instanceof Error ? e.message : String(e) })
    }
  },
  syncNow: async () => {
    const st = get().status
    if (!isSyncConfigured || st === 'syncing' || st === 'signed-out' || st === 'off' || !navigator.onLine) return
    set({ status: 'syncing', error: null })
    try {
      const m = await loadSync()
      const meta = (await getLocal<SyncMeta>(LOCAL.syncMeta)) ?? m.EMPTY_SYNC_META
      const local = Object.values(useProgress.getState().items)
      const res = await m.runSync(local, meta)
      if (res.toLocal.length) await useProgress.getState().mergeIn(res.toLocal)
      await setLocal(LOCAL.syncMeta, res.meta)
      set({ status: 'idle', lastSyncAt: res.meta.lastSyncAt })
    } catch (e) {
      set({ status: 'error', error: e instanceof Error ? e.message : String(e) })
    }
  },
  signIn: async (email, password) => {
    const m = await loadSync()
    await m.signInWithPassword(email, password)
  },
  signUp: async (email, password) => {
    const m = await loadSync()
    await m.signUpWithPassword(email, password)
  },
  resetPassword: async (email) => {
    const m = await loadSync()
    await m.sendPasswordReset(email)
  },
  setNewPassword: async (password) => {
    const m = await loadSync()
    await m.updatePassword(password)
    set({ recovery: false })
  },
  signOut: async () => {
    const m = await loadSync()
    await m.signOut()
    await setLocal(LOCAL.syncMeta, m.EMPTY_SYNC_META)
    set({ status: 'signed-out', email: null, lastSyncAt: null, recovery: false })
  },
}))
