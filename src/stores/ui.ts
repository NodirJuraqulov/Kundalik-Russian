import { create } from 'zustand'

export interface Toast {
  id: number
  text: string
  tone: 'info' | 'success' | 'error'
  action?: { label: string; run: () => void }
}

export interface Celebration {
  id: number
  emoji: string
  title: string
  text: string
}

interface UiStore {
  toasts: Toast[]
  confetti: number
  celebrations: Celebration[]
  toast: (text: string, tone?: Toast['tone'], action?: Toast['action']) => void
  dismiss: (id: number) => void
  burst: () => void
  celebrate: (c: Omit<Celebration, 'id'>) => void
  shiftCelebration: () => void
}

let nextId = 1

export const useUi = create<UiStore>((set, get) => ({
  toasts: [],
  confetti: 0,
  celebrations: [],
  toast: (text, tone = 'info', action) => {
    const id = nextId++
    set({ toasts: [...get().toasts.slice(-2), { id, text, tone, action }] })
    setTimeout(() => get().dismiss(id), action ? 8000 : 3800)
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
  burst: () => set({ confetti: get().confetti + 1 }),
  celebrate: (c) => set({ celebrations: [...get().celebrations, { ...c, id: nextId++ }] }),
  shiftCelebration: () => set({ celebrations: get().celebrations.slice(1) }),
}))

export const toast = (text: string, tone?: Toast['tone'], action?: Toast['action']) => useUi.getState().toast(text, tone, action)
export const burstConfetti = () => useUi.getState().burst()
