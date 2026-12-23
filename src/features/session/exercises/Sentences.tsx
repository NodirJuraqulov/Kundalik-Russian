import { useState } from 'react'
import type { DialogueStep, RuUzStep, GapStep, OrderStep, UzRuStep } from '../../../core/session/types'
import { useHotkeys } from '../../../hooks/useHotkeys'
import { useSpeak } from '../../../hooks/useSpeak'
import { cue } from '../../../services/feedback'
import { AudioButton } from '../../../ui/AudioButton'
import { cn } from '../../../ui/cn'
import { ChipBuilder } from './ChipBuilder'
import { Ru, Instruction } from './parts'
import { OptionButton } from '../../../ui/Option'
import { optionState } from '../../../ui/optionState'
import type { ExerciseProps } from './types'

export function WordOrder({ step, submit, locked }: ExerciseProps<OrderStep>) {
  return (
    <div>
      <Instruction icon="🧱">Gapni yig‘ing</Instruction>
      <p className="mb-5 text-2xl font-extrabold leading-snug sm:text-[1.75rem]">{step.uz}</p>
      <ChipBuilder id={step.id} target={step.ru} uz={step.uz} extra={step.extra} submit={submit} locked={locked} onCorrectSay />
    </div>
  )
}

export function UzToRu({ step, submit, locked }: ExerciseProps<UzRuStep>) {
  return (
    <div>
      <Instruction icon="🇺🇿→🇷🇺">Ruschaga tarjima qiling</Instruction>
      <div className="mb-5 rounded-[20px] bg-surface-2 p-5">
        <p className="text-2xl font-extrabold leading-snug sm:text-[1.75rem]">{step.uz}</p>
      </div>
      <ChipBuilder id={step.id} target={step.ru} uz={step.uz} extra={step.extra} submit={submit} locked={locked} allowTyping onCorrectSay />
    </div>
  )
}

export function RuToUz({ step, submit, locked }: ExerciseProps<RuUzStep>) {
  const [picked, setPicked] = useState<number | null>(null)
  const { say } = useSpeak()
  const choose = (i: number) => {
    if (picked !== null || locked || i >= step.options.length) return
    setPicked(i)
    const ok = i === step.answer
    cue(ok ? 'correct' : 'wrong')
    submit({ correct: ok, feedback: { correct: ok, answer: step.ru, uz: step.options[step.answer], audio: step.ru } })
  }
  useHotkeys({ '1': () => choose(0), '2': () => choose(1), '3': () => choose(2), r: () => say(step.ru), s: () => say(step.ru, { slow: true }) }, !locked)
  return (
    <div>
      <Instruction icon="🇷🇺→🇺🇿">Ma’nosini tanlang</Instruction>
      <div className="mb-6 flex items-start gap-3 rounded-[20px] border border-line bg-surface p-5 shadow-sm">
        <AudioButton text={step.ru} withSlow />
        <p className="min-w-0 flex-1 pt-2 text-2xl font-extrabold leading-snug">
          <Ru>{step.ru}</Ru>
        </p>
      </div>
      <div className="grid gap-3" role="group" aria-label="Javob variantlari">
        {step.options.map((o, i) => (
          <OptionButton key={o} index={i} state={optionState(i, picked, step.answer)} onClick={() => choose(i)} disabled={picked !== null || locked}>
            {o}
          </OptionButton>
        ))}
      </div>
    </div>
  )
}

export function Gap({ step, submit, locked }: ExerciseProps<GapStep>) {
  const [picked, setPicked] = useState<number | null>(null)
  const answer = step.options.indexOf(step.answer)
  const choose = (i: number) => {
    if (picked !== null || locked || i >= step.options.length) return
    setPicked(i)
    const ok = i === answer
    cue(ok ? 'correct' : 'wrong')
    submit({ correct: ok, canSay: ok ? step.full : undefined, feedback: { correct: ok, answer: step.full, uz: step.uz, audio: step.full } })
  }
  useHotkeys({ '1': () => choose(0), '2': () => choose(1), '3': () => choose(2), '4': () => choose(3) }, !locked)
  const parts = step.text.split('____')
  const filled = picked !== null ? step.answer : null
  return (
    <div>
      <Instruction icon="✏️">Bo‘sh joyni to‘ldiring</Instruction>
      <p className="mb-2 text-2xl font-extrabold leading-relaxed sm:text-[1.75rem]" lang="ru">
        <Ru>{parts[0]}</Ru>
        <span className={cn('mx-1 inline-block min-w-24 rounded-[10px] border-b-4 px-2 text-center', filled ? 'border-leaf bg-leaf-soft text-leaf-ink' : 'border-ink-3 bg-surface-2 text-transparent')}>
          {filled ? <Ru>{filled}</Ru> : '____'}
        </span>
        <Ru>{parts[1]}</Ru>
      </p>
      <p className="mb-6 text-ink-2">{step.uz}</p>
      <div className="grid grid-cols-2 gap-3" role="group" aria-label="Javob variantlari">
        {step.options.map((o, i) => (
          <OptionButton key={o} index={i} state={optionState(i, picked, answer)} onClick={() => choose(i)} disabled={picked !== null || locked} lang="ru">
            {o}
          </OptionButton>
        ))}
      </div>
    </div>
  )
}

export function Dialogue({ step, submit, locked }: ExerciseProps<DialogueStep>) {
  const [picked, setPicked] = useState<number | null>(null)
  const choose = (i: number) => {
    if (picked !== null || locked || i >= step.options.length) return
    setPicked(i)
    const ok = i === step.answer
    cue(ok ? 'correct' : 'wrong')
    submit({ correct: ok, canSay: ok ? step.options[step.answer] : undefined, feedback: { correct: ok, answer: step.options[step.answer], audio: step.options[step.answer] } })
  }
  useHotkeys({ '1': () => choose(0), '2': () => choose(1), '3': () => choose(2) }, !locked)
  const speakers = Array.from(new Set(step.context.map((c) => c.speaker)))
  return (
    <div>
      <Instruction icon="💬">Suhbatni davom ettiring</Instruction>
      <ol className="mb-6 space-y-3">
        {step.context.map((l, i) => {
          const right = speakers.indexOf(l.speaker) % 2 === 1
          return (
            <li key={i} className={cn('flex flex-col', right ? 'items-end' : 'items-start')}>
              <span className="mb-1 px-2 text-xs font-bold text-ink-3">{l.speaker}</span>
              <div className={cn('flex max-w-[88%] items-start gap-2 rounded-[18px] px-4 py-3', right ? 'rounded-br-[6px] bg-sky-soft' : 'rounded-bl-[6px] bg-surface-2')}>
                <div className="min-w-0">
                  <p className="font-bold" lang="ru"><Ru>{l.ru}</Ru></p>
                  <p className="text-sm text-ink-2">{l.uz}</p>
                </div>
                <AudioButton text={l.ru} size="sm" alt={right} />
              </div>
            </li>
          )
        })}
        <li className="flex justify-center">
          <span className="rounded-full bg-surface-2 px-3 py-1 text-sm font-bold text-ink-3">Keyingi gap qaysi?</span>
        </li>
      </ol>
      <div className="grid gap-3" role="group" aria-label="Javob variantlari">
        {step.options.map((o, i) => (
          <OptionButton key={o} index={i} state={optionState(i, picked, step.answer)} onClick={() => choose(i)} disabled={picked !== null || locked} lang="ru">
            {o}
          </OptionButton>
        ))}
      </div>
    </div>
  )
}
