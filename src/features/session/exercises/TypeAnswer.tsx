import { useEffect, useRef, useState } from 'react'
import { Lightbulb } from 'lucide-react'
import type { TypeStep } from '../../../core/session/types'
import { checkTyped } from '../../../core/text'
import { cue } from '../../../services/feedback'
import { Button } from '../../../ui/Button'
import { cn } from '../../../ui/cn'
import { ActionBar, Instruction } from './parts'
import type { ExerciseProps } from './types'
import { useWord } from './useWord'

export function TypeAnswer({ step, submit, locked }: ExerciseProps<TypeStep>) {
  const w = useWord(step.wordId)
  const [value, setValue] = useState('')
  const [hint, setHint] = useState(0)
  const [verdict, setVerdict] = useState<'correct' | 'almost' | 'wrong' | null>(null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    input.current?.focus({ preventScroll: true })
  }, [step.id])

  if (!w) return null
  const check = () => {
    if (locked || verdict || !value.trim()) return
    const v = checkTyped(value, [w.en])
    setVerdict(v)
    const ok = v !== 'wrong'
    cue(ok ? 'correct' : 'wrong')
    submit({
      correct: ok,
      feedback: { correct: ok, almost: v === 'almost', answer: w.en, uz: w.uz, audio: w.en, note: v === 'almost' ? 'Deyarli! Kichik imlo xatosi bor.' : undefined },
    })
  }
  const hintText = w.en.slice(0, hint)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        check()
      }}
    >
      <Instruction icon="⌨️">Inglizcha yozing</Instruction>
      <div className="mb-6 flex items-center gap-4">
        <span className="text-5xl" aria-hidden>{w.emoji}</span>
        <div className="min-w-0">
          <h2 className="text-3xl font-extrabold sm:text-4xl">{w.uz}</h2>
          <p className="mt-1 text-ink-3">{w.exampleUz}</p>
        </div>
      </div>
      <label htmlFor="type-answer" className="sr-only">Inglizcha javob</label>
      <input
        id="type-answer"
        ref={input}
        lang="en"
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="done"
        value={value}
        disabled={locked}
        onChange={(e) => setValue(e.target.value)}
        placeholder={hint ? `${hintText}…` : 'Javobingiz…'}
        className={cn(
          'min-h-16 w-full rounded-[18px] border-2 bg-surface px-5 text-[1.375rem] font-bold outline-none transition-colors placeholder:font-semibold placeholder:text-ink-3 focus:border-sky',
          verdict === null && 'border-line-strong',
          verdict === 'correct' && 'border-leaf bg-leaf-soft',
          verdict === 'almost' && 'border-sun bg-sun-soft',
          verdict === 'wrong' && 'animate-shake border-berry bg-berry-soft',
        )}
      />
      <div className="mt-3 flex items-center justify-between text-sm text-ink-3">
        <span>{w.en.split(' ').length > 1 ? `${w.en.split(' ').length} ta so‘z` : `${w.en.length} ta harf`}</span>
        <button
          type="button"
          disabled={locked || hint >= w.en.length - 1}
          onClick={() => setHint((h) => Math.min(w.en.length - 1, h + 1))}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 font-bold text-sun-ink hover:bg-sun-soft disabled:opacity-40"
        >
          <Lightbulb className="size-4" aria-hidden /> Yordam
        </button>
      </div>
      <ActionBar>
        <Button type="submit" block size="lg" disabled={locked || !value.trim()}>
          Tekshirish
        </Button>
      </ActionBar>
    </form>
  )
}
