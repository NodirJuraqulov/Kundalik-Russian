import { create } from 'zustand'
import { addCanSay, advance, recordResult, restoreSession } from '../core/session/runner'
import type { SessionState, StepResult } from '../core/session/types'
import { delLocal, getLocal, LOCAL, setLocal } from '../data/db'

interface SessionStore {
  active: SessionState | null
  /** Oxirgi tugagan sessiya — xulosa ekrani uchun. */
  summary: SessionState | null
  loaded: boolean
  load: () => Promise<void>
  start: (s: SessionState) => void
  answer: (r: StepResult) => void
  next: (activeDeltaMs: number) => void
  canSay: (text: string) => void
  discard: () => void
  clearSummary: () => void
}

let saveTimer: ReturnType<typeof setTimeout> | null = null
function persist(s: SessionState | null) {
  if (saveTimer) clearTimeout(saveTimer)
  // Darhol yozamiz (chiqib ketilsa ham yo'qolmasin), lekin bir kadrda bir marta
  saveTimer = setTimeout(() => {
    if (s && !s.finished) void setLocal(LOCAL.activeSession, s)
    else void delLocal(LOCAL.activeSession)
  }, 0)
}

export const useSession = create<SessionStore>((set, get) => ({
  active: null,
  summary: null,
  loaded: false,
  load: async () => {
    if (get().loaded) return
    const raw = await getLocal<unknown>(LOCAL.activeSession).catch(() => undefined)
    const restored = restoreSession(raw)
    set({ active: restored, loaded: true })
    if (!restored && raw) void delLocal(LOCAL.activeSession)
  },
  start: (s) => {
    set({ active: s, summary: null })
    persist(s)
  },
  answer: (r) => {
    const s = get().active
    if (!s) return
    const next = recordResult(s, r, Date.now())
    set({ active: next })
    persist(next)
  },
  next: (delta) => {
    const s = get().active
    if (!s) return
    const next = advance(s, Date.now(), delta)
    if (next.finished) {
      set({ active: null, summary: next })
      persist(null)
    } else {
      set({ active: next })
      persist(next)
    }
  },
  canSay: (text) => {
    const s = get().active
    if (!s) return
    const next = addCanSay(s, text)
    set({ active: next })
    persist(next)
  },
  discard: () => {
    set({ active: null })
    persist(null)
  },
  clearSummary: () => set({ summary: null }),
}))
