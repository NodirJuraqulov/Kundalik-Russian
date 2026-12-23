import type { SupabaseClient, Session } from '@supabase/supabase-js'
import { kindOfKey, type Item } from '../../core/items'
import { isSyncConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from './config'
import { planSync } from './plan'

let clientPromise: Promise<SupabaseClient> | null = null

export function getClient(): Promise<SupabaseClient> {
  if (!isSyncConfigured) return Promise.reject(new Error('Sync sozlanmagan'))
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
      }),
    )
  }
  return clientPromise
}

export async function currentSession(): Promise<Session | null> {
  const c = await getClient()
  const { data } = await c.auth.getSession()
  return data.session
}

/** Supabase xato kodlarini foydalanuvchiga tushunarli o'zbekcha matnga aylantiradi. */
function authError(e: { code?: string; message: string; status?: number }): Error {
  const map: Record<string, string> = {
    invalid_credentials: 'Email yoki parol noto‘g‘ri.',
    user_already_exists: 'Bu email bilan hisob allaqachon bor — “Kirish”ni tanlang.',
    email_exists: 'Bu email bilan hisob allaqachon bor — “Kirish”ni tanlang.',
    weak_password: 'Parol juda oddiy: kamida 8 belgi bo‘lsin.',
    email_address_invalid: 'Email manzili noto‘g‘ri.',
    over_email_send_rate_limit: 'Juda ko‘p xat so‘raldi. Birozdan keyin urinib ko‘ring.',
    over_request_rate_limit: 'Juda ko‘p urinish. Birozdan keyin qayta urinib ko‘ring.',
    same_password: 'Yangi parol eskisidan farq qilishi kerak.',
  }
  return new Error((e.code && map[e.code]) || 'Ulanib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.')
}

/**
 * Kirish email + parol bilan: xat yoki havola shart emas, shuning uchun telefonga o'rnatilgan
 * PWA ichida ham ishlaydi (iPhone'da PWA va Safari xotirasi alohida).
 */
export async function signInWithPassword(email: string, password: string): Promise<void> {
  const c = await getClient()
  const { error } = await c.auth.signInWithPassword({ email, password })
  if (error) throw authError(error)
}

export async function signUpWithPassword(email: string, password: string): Promise<void> {
  const c = await getClient()
  const { data, error } = await c.auth.signUp({ email, password })
  if (error) throw authError(error)
  // Mavjud email uchun Supabase xato o'rniga identitisiz foydalanuvchi qaytaradi
  if (data.user && data.user.identities?.length === 0) throw authError({ code: 'user_already_exists', message: '' })
  if (!data.session) throw new Error('Hisob yaratildi, lekin kirib bo‘lmadi. “Kirish” orqali urinib ko‘ring.')
}

/** Parolni tiklash xati. Havola ochilgach PASSWORD_RECOVERY hodisasi keladi va yangi parol so'raladi. */
export async function sendPasswordReset(email: string): Promise<void> {
  const c = await getClient()
  const { error } = await c.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/settings` })
  if (error) throw authError(error)
}

export async function updatePassword(password: string): Promise<void> {
  const c = await getClient()
  const { error } = await c.auth.updateUser({ password })
  if (error) throw authError(error)
}

export async function signOut(): Promise<void> {
  const c = await getClient()
  await c.auth.signOut()
}

interface Row {
  key: string
  kind: string
  data: unknown
  updated_at: number
  deleted: boolean
  server_updated: string
}

export interface SyncMeta {
  /** Oxirgi tortib olingan server vaqti (ISO). */
  pulledServerTime: string | null
  /** Oxirgi muvaffaqiyatli yuborishdagi lokal vaqt. */
  pushedAt: number
  lastSyncAt: number | null
}

export const EMPTY_SYNC_META: SyncMeta = { pulledServerTime: null, pushedAt: 0, lastSyncAt: null }

const PAGE = 1000

export async function runSync(local: readonly Item[], meta: SyncMeta): Promise<{ toLocal: Item[]; pushed: number; meta: SyncMeta }> {
  const c = await getClient()
  const session = await currentSession()
  if (!session) throw new Error('Avval tizimga kiring')
  const userId = session.user.id

  // 1) Pull
  const remote: Item[] = []
  let maxServer = meta.pulledServerTime
  for (let from = 0; ; from += PAGE) {
    let q = c.from('progress_items').select('key,kind,data,updated_at,deleted,server_updated').order('server_updated', { ascending: true }).range(from, from + PAGE - 1)
    if (meta.pulledServerTime) q = q.gt('server_updated', meta.pulledServerTime)
    const { data, error } = await q
    if (error) throw error
    const rows = (data ?? []) as Row[]
    for (const r of rows) {
      remote.push({ key: r.key, kind: kindOfKey(r.key), data: r.data, updatedAt: Number(r.updated_at), ...(r.deleted ? { deleted: true } : {}) })
      if (!maxServer || r.server_updated > maxServer) maxServer = r.server_updated
    }
    if (rows.length < PAGE) break
  }

  // 2) Merge
  const startedAt = Date.now()
  const { toLocal, toRemote } = planSync(local, remote, meta.pushedAt)

  // 3) Push
  for (let i = 0; i < toRemote.length; i += 500) {
    const chunk = toRemote.slice(i, i + 500).map((it) => ({
      user_id: userId,
      key: it.key,
      kind: it.kind,
      data: it.data,
      updated_at: it.updatedAt,
      deleted: !!it.deleted,
    }))
    const { error } = await c.from('progress_items').upsert(chunk, { onConflict: 'user_id,key' })
    if (error) throw error
  }

  return {
    toLocal,
    pushed: toRemote.length,
    meta: { pulledServerTime: maxServer, pushedAt: startedAt, lastSyncAt: Date.now() },
  }
}
