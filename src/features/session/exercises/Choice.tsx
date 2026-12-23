import { useEffect, useState } from 'react'
import { Volume2 } from 'lucide-react'
import type { ChoiceStep, ListeningStep } from '../../../core/session/types'
import { useHotkeys } from '../../../hooks/useHotkeys'
import { useRu } from '../../../hooks/useRu'
import { useSpeak } from '../../../hooks/useSpeak'
import { cue } from '../../../services/feedback'
import { AudioButton } from '../../../ui/AudioButton'
import { Ru, Instruction } from './parts'
import { OptionButton } from '../../../ui/Option'
import { optionState } from '../../../ui/optionState'
import type { ExerciseProps } from './types'
import { useWord, useWords } from './useWord'

/** Ko'p tanlovli savol: ruscha → o'zbekcha yoki aksincha. */
export function MultipleChoice({ step, submit, locked }: ExerciseProps<ChoiceStep>) {
  const w = useWord(step.wordId)
  const options = useWords(step.options)
  const [picked, setPicked] = useState<number | null>(null)
  const answer = step.options.indexOf(step.wordId)
  const ruToUz = step.dir === 'ru-uz'
  const { say } = useSpeak()
  const ru = useRu()

  const choose = (i: number) => {
    if (picked !== null || locked || !w || i >= options.length) return
    setPicked(i)
    const ok = i === answer
    cue(ok ? 'correct' : 'wrong')
    submit({ correct: ok, feedback: { correct: ok, answer: w.ru, uz: w.uz, audio: w.exampleRu, note: ok ? undefined : `${ru(w.exampleRu)} — ${w.exampleUz}` } })
  }
  useHotkeys({ '1': () => choose(0), '2': () => choose(1), '3': () => choose(2), '4': () => choose(3), r: () => w && say(w.ru) }, !locked)

  if (!w) return null
  return (
    <div>
      <Instruction icon="🎯">{ruToUz ? 'Tarjimasini tanlang' : 'Ruschasini tanlang'}</Instruction>
      <div className="mb-6 flex items-center gap-4 sm:mb-8">
        <span className="text-5xl" aria-hidden>{w.emoji}</span>
        <h2 className="min-w-0 flex-1 text-3xl font-extrabold sm:text-4xl">{ruToUz ? <Ru>{w.ru}</Ru> : w.uz}</h2>
        {ruToUz && <AudioButton text={w.ru} />}
      </div>
      <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label="Javob variantlari">
        {options.map((o, i) => (
          <OptionButton key={o.id} index={i} state={optionState(i, picked, answer)} onClick={() => choose(i)} disabled={picked !== null || locked} lang={ruToUz ? undefined : 'ru'}>
            {ruToUz ? o.uz : o.ru}
          </OptionButton>
        ))}
      </div>
    </div>
  )
}

/** Tinglab tushunish: so'zni eshitib, ma'nosini tanlash. */
export function Listening({ step, submit, locked }: ExerciseProps<ListeningStep>) {
  const w = useWord(step.wordId)
  const options = useWords(step.options)
  const [picked, setPicked] = useState<number | null>(null)
  const answer = step.options.indexOf(step.wordId)
  const { say, speakingText } = useSpeak()

  useEffect(() => {
    if (!w) return
    const t = setTimeout(() => say(w.ru), 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step.id])

  const choose = (i: number) => {
    if (picked !== null || locked || !w || i >= options.length) return
    setPicked(i)
    const ok = i === answer
    cue(ok ? 'correct' : 'wrong')
    submit({ correct: ok, feedback: { correct: ok, answer: w.ru, uz: w.uz, audio: w.ru } })
  }
  useHotkeys(
    { '1': () => choose(0), '2': () => choose(1), '3': () => choose(2), '4': () => choose(3), r: () => w && say(w.ru), s: () => w && say(w.ru, { slow: true }), Space: () => w && say(w.ru) },
    !locked,
  )
  if (!w) return null
  return (
    <div>
      <Instruction icon="🎧">Tinglang va ma’nosini tanlang</Instruction>
      <div className="mb-8 flex flex-col items-center gap-4">
        <button
          type="button"
          onClick={() => say(w.ru)}
          aria-label="Yana tinglash"
          className={`grid size-28 place-items-center rounded-full bg-sky text-white shadow-lg transition-transform active:scale-95 dark:text-[#0d1b2c] ${speakingText ? 'ring-8 ring-sky/25' : ''}`}
        >
          <Volume2 className="size-12" aria-hidden />
        </button>
        <button type="button" className="min-h-11 rounded-full px-4 text-sm font-bold text-ink-2 hover:bg-surface-2" onClick={() => say(w.ru, { slow: true })}>
          🐢 Sekinroq
        </button>
        {picked !== null && (
          <p className="animate-rise text-2xl font-extrabold">
            <Ru>{w.ru}</Ru>
          </p>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label="Javob variantlari">
        {options.map((o, i) => (
          <OptionButton key={o.id} index={i} state={optionState(i, picked, answer)} onClick={() => choose(i)} disabled={picked !== null || locked}>
            {o.emoji} {o.uz}
          </OptionButton>
        ))}
      </div>
    </div>
  )
}
