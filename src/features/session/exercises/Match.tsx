import { useMemo, useState } from 'react'
import type { MatchStep } from '../../../core/session/types'
import { createRng, hashString, shuffle } from '../../../core/rng'
import { useSpeak } from '../../../hooks/useSpeak'
import { cue } from '../../../services/feedback'
import { cn } from '../../../ui/cn'
import { Instruction, Ru } from './parts'
import type { ExerciseProps } from './types'
import { useWords } from './useWord'

/** Juftlarni topish: chapda ruscha, o'ngda o'zbekcha. */
export function Match({ step, submit, locked }: ExerciseProps<MatchStep>) {
  const words = useWords(step.wordIds)
  const right = useMemo(() => shuffle(step.wordIds, createRng(hashString(step.id))), [step.id, step.wordIds])
  const [selL, setSelL] = useState<string | null>(null)
  const [selR, setSelR] = useState<string | null>(null)
  const [done, setDone] = useState<string[]>([])
  const [wrong, setWrong] = useState<string[]>([])
  const [mistakes, setMistakes] = useState(0)
  const { say } = useSpeak()
  const byId = Object.fromEntries(words.map((w) => [w.id, w]))

  const tryPair = (l: string | null, r: string | null) => {
    if (!l || !r) return
    if (l === r) {
      cue('correct')
      const next = [...done, l]
      setDone(next)
      setSelL(null)
      setSelR(null)
      if (next.length === words.length) {
        setTimeout(() => submit({ correct: mistakes === 0, feedback: false }), 450)
      }
    } else {
      cue('wrong')
      setMistakes((m) => m + 1)
      setWrong([l, r])
      setTimeout(() => {
        setWrong([])
        setSelL(null)
        setSelR(null)
      }, 550)
    }
  }

  const tile = (id: string, side: 'l' | 'r') => {
    const w = byId[id]
    if (!w) return null
    const isDone = done.includes(id)
    const sel = side === 'l' ? selL === id : selR === id
    const bad = wrong.length > 0 && (side === 'l' ? wrong[0] === id : wrong[1] === id)
    return (
      <button
        key={`${side}-${id}`}
        data-pair={id}
        data-side={side}
        type="button"
        disabled={isDone || locked}
        lang={side === 'l' ? 'ru' : undefined}
        aria-pressed={sel}
        onClick={() => {
          if (side === 'l') {
            say(w.ru)
            setSelL(id)
            tryPair(id, selR)
          } else {
            setSelR(id)
            tryPair(selL, id)
          }
        }}
        className={cn(
          'min-h-14 w-full rounded-[16px] border-2 px-3 py-2 text-[1.0625rem] font-bold transition-all duration-150',
          !isDone && !sel && !bad && 'border-line-strong bg-surface shadow-[0_2px_0_0_var(--line-strong)] hover:bg-surface-2',
          sel && !bad && 'border-sky bg-sky-soft text-sky-ink',
          bad && 'animate-shake border-berry bg-berry-soft text-berry-ink',
          isDone && 'scale-[0.97] border-leaf/40 bg-leaf-soft text-leaf-ink opacity-60',
        )}
      >
        {side === 'l' ? <Ru>{w.ru}</Ru> : w.uz}
      </button>
    )
  }

  return (
    <div>
      <Instruction icon="🧩">Juftini toping</Instruction>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-3">{step.wordIds.map((id) => tile(id, 'l'))}</div>
        <div className="flex flex-col gap-3">{right.map((id) => tile(id, 'r'))}</div>
      </div>
      <p className="mt-4 text-center text-sm font-semibold text-ink-3" aria-live="polite">
        {done.length} / {words.length} juft topildi
      </p>
    </div>
  )
}
