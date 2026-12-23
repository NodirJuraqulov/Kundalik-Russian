import { useEffect, useRef, useState } from 'react'
import { Lightbulb } from 'lucide-react'
import type { TypeStep } from '../../../core/session/types'
import { checkTyped, plainRu } from '../../../core/text'
import { cue } from '../../../services/feedback'
import { useSettings } from '../../../stores/settings'
import { Button } from '../../../ui/Button'
import { useCyrInputMode } from '../../../hooks/useCyrInputMode'
import { CyrillicKeyboard } from '../../../ui/CyrillicKeyboard'
import { cn } from '../../../ui/cn'
import { grammarLabel } from '../../learn/grammar-label'
import { ActionBar, Instruction } from './parts'
import type { ExerciseProps } from './types'
import { useWord } from './useWord'

export function TypeAnswer({ step, submit, locked }: ExerciseProps<TypeStep>) {
  const w = useWord(step.wordId)
  const [value, setValue] = useState('')
  const [hint, setHint] = useState(0)
  const [verdict, setVerdict] = useState<'correct' | 'almost' | 'wrong' | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const inputMode = useCyrInputMode()
  const gender = useSettings((s) => s.gender)

  useEffect(() => {
    input.current?.focus({ preventScroll: true })
  }, [step.id])

  if (!w) return null
  const plain = plainRu(w.ru, gender)
  const pairs = w.pair?.split(/\s*\/\s*/) ?? []
  const check = () => {
    if (locked || verdict || !value.trim()) return
    const own = checkTyped(value, [w.ru, ...(w.accept ?? [])])
    // Aspekt jufti ham o'zbekchada bir xil tarjima qilinadi — xato deb hisoblanmaydi
    const isPair = own === 'wrong' && pairs.length > 0 && checkTyped(value, pairs) === 'correct'
    const v = isPair ? 'correct' : own
    setVerdict(v)
    const ok = v !== 'wrong'
    cue(ok ? 'correct' : 'wrong')
    submit({
      correct: ok,
      feedback: { correct: ok, almost: v === 'almost', answer: w.ru, uz: w.uz, audio: w.ru, note: isPair ? 'Siz aspekt juftini yozdingiz — ma’nosi to‘g‘ri. Bu yerda kerakli shakl yuqorida.' : v === 'almost' ? 'Deyarli! Kichik imlo xatosi bor.' : undefined },
    })
  }
  const hintText = plain.slice(0, hint)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        check()
      }}
    >
      <Instruction icon="⌨️">Ruscha yozing</Instruction>
      <div className="mb-4 flex items-center gap-4 sm:mb-6">
        <span className="text-5xl" aria-hidden>{w.emoji}</span>
        <div className="min-w-0">
          <h2 className="text-3xl font-extrabold sm:text-4xl">{w.uz}</h2>
          <p className="mt-1 text-sm font-semibold text-ink-3">{grammarLabel(w)}</p>
          <p className="mt-1 text-ink-3">{w.exampleUz}</p>
        </div>
      </div>
      <label htmlFor="type-answer" className="sr-only">Ruscha javob</label>
      <input
        id="type-answer"
        ref={input}
        lang="ru"
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        inputMode={inputMode}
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
        <span>{plain.split(' ').length > 1 ? `${plain.split(' ').length} ta so‘z` : `${plain.length} ta harf`}</span>
        <button
          type="button"
          disabled={locked || hint >= plain.length - 1}
          onClick={() => setHint((h) => Math.min(plain.length - 1, h + 1))}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 font-bold text-sun-ink hover:bg-sun-soft disabled:opacity-40"
        >
          <Lightbulb className="size-4" aria-hidden /> Yordam
        </button>
      </div>
      <ActionBar>
        {!locked && (
          <div className="mb-3">
            <CyrillicKeyboard fieldRef={input} value={value} onChange={setValue} />
          </div>
        )}
        <Button type="submit" block size="lg" disabled={locked || !value.trim()}>
          Tekshirish
        </Button>
      </ActionBar>
    </form>
  )
}
