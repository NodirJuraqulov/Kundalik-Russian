import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { SessionMode } from '../../core/session/types'
import { useSession } from '../../stores/session'
import { toast } from '../../stores/ui'
import { launchSession, type LaunchOptions } from './launch'

/** Sessiyani boshlash tugmalari uchun: yuklash holati, xatolar va yo'naltirish. */
export function useStart() {
  const navigate = useNavigate()
  const [busy, setBusy] = useState<string | null>(null)
  const start = async (mode: SessionMode, opts: LaunchOptions = {}) => {
    if (busy) return
    const active = useSession.getState().active
    if (active && mode !== 'boss' && mode !== 'lesson' && active.mode === mode) {
      navigate('/session')
      return
    }
    setBusy(mode + (opts.lessonN ?? '') + (opts.topic ?? ''))
    try {
      const s = await launchSession(mode, opts)
      if (!s.steps.length) {
        useSession.getState().discard()
        toast('Hozircha bu yerda mashq qiladigan narsa yo‘q — avval yangi so‘zlarni o‘rganing.', 'info')
        return
      }
      navigate('/session')
    } catch {
      toast('Mashg‘ulotni tayyorlab bo‘lmadi. Sahifani yangilab ko‘ring.', 'error')
    } finally {
      setBusy(null)
    }
  }
  return { start, busy }
}
