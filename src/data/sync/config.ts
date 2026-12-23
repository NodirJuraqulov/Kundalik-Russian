export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? ''
export const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? ''

/** Sync faqat ikkala o'zgaruvchi ham berilganda yoqiladi. */
export const isSyncConfigured = SUPABASE_URL.length > 0 && SUPABASE_ANON_KEY.length > 0
