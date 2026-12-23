import { SESSION_VERSION, type SessionState, type Step, type StepResult } from './types'

/** Xato javob berilgan so'z-qadamlari sessiya oxiriga yaqin yana bir marta qaytadi. */
const REQUEUE_KINDS = new Set<Step['kind']>(['mc', 'listening', 'type', 'gap', 'order', 'uz-en'])
const REQUEUE_GAP = 3

export function currentStep(s: SessionState): Step | undefined {
  return s.steps[s.index]
}

export function progress(s: SessionState): number {
  if (!s.steps.length) return 1
  return Math.min(1, s.index / s.steps.length)
}

function baseId(id: string): string {
  return id.replace(/~r$/, '')
}

export function recordResult(s: SessionState, result: StepResult, now: number): SessionState {
  const step = s.steps[s.index]
  if (!step || step.id !== result.stepId) return s
  const already = s.results.some((r) => r.stepId === result.stepId)
  if (already) return s
  const next: SessionState = {
    ...s,
    results: [...s.results, result],
    xp: s.xp + result.xp,
    updatedAt: now,
  }
  const original = baseId(step.id)
  if (result.correct === false && REQUEUE_KINDS.has(step.kind) && !s.requeued.includes(original) && !step.id.endsWith('~r')) {
    const copy = { ...step, id: `${original}~r` } as Step
    const at = Math.min(next.steps.length, s.index + 1 + REQUEUE_GAP)
    const steps = next.steps.slice()
    steps.splice(at, 0, copy)
    next.steps = steps
    next.requeued = [...s.requeued, original]
  }
  return next
}

export function advance(s: SessionState, now: number, activeDeltaMs = 0): SessionState {
  const index = Math.min(s.steps.length, s.index + 1)
  return { ...s, index, finished: index >= s.steps.length, updatedAt: now, activeMs: s.activeMs + activeDeltaMs }
}

export function addCanSay(s: SessionState, text: string): SessionState {
  const t = text.trim()
  if (!t || s.canSay.includes(t)) return s
  return { ...s, canSay: [...s.canSay, t] }
}

export function accuracy(s: SessionState): number {
  const graded = s.results.filter((r) => r.correct !== null)
  if (!graded.length) return 1
  return graded.filter((r) => r.correct).length / graded.length
}

/** Saqlangan sessiyani tiklash: shakli to'g'ri va tugallanmagan bo'lsa. */
export function restoreSession(raw: unknown, validStep: (s: Step) => boolean = () => true): SessionState | null {
  if (!raw || typeof raw !== 'object') return null
  const s = raw as Partial<SessionState>
  if (s.v !== SESSION_VERSION) return null
  if (!Array.isArray(s.steps) || typeof s.index !== 'number' || !Array.isArray(s.results)) return null
  if (s.finished || s.index >= s.steps.length) return null
  if (!s.steps.every((st) => st && typeof st === 'object' && typeof st.id === 'string' && validStep(st))) return null
  return s as SessionState
}

export function serializeSession(s: SessionState): string {
  return JSON.stringify(s)
}
