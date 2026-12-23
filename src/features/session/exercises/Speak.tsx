import type { SpeakStep } from '../../../core/session/types'
import { useHotkeys } from '../../../hooks/useHotkeys'
import { useSpeak } from '../../../hooks/useSpeak'
import { AudioButton } from '../../../ui/AudioButton'
import { SpeakPanel } from '../../../ui/SpeakPanel'
import { En, Instruction } from './parts'
import type { ExerciseProps } from './types'

export function Speak({ step, submit, locked }: ExerciseProps<SpeakStep>) {
  const { say } = useSpeak()
  useHotkeys({ r: () => say(step.en), s: () => say(step.en, { slow: true }) }, !locked)
  return (
    <div>
      <Instruction icon="🎙️">Ovoz chiqarib ayting</Instruction>
      <div className="mb-2 flex items-start gap-3 rounded-[20px] border border-line bg-surface p-5 shadow-sm">
        <AudioButton text={step.en} withSlow />
        <div className="min-w-0 flex-1 pt-1">
          <p className="text-2xl font-extrabold leading-snug">
            <En>{step.en}</En>
          </p>
          <p className="mt-1 text-ink-2">{step.uz}</p>
        </div>
      </div>
      <SpeakPanel key={step.id} target={step.en} onDone={(o) => !locked && submit({ correct: null, spoken: true, canSay: step.en, feedback: false, extraXp: o.score !== null && o.score >= 0.7 ? 2 : 0 })} />
      <div className="text-center">
        <button type="button" disabled={locked} onClick={() => submit({ correct: null, feedback: false })} className="min-h-11 rounded-full px-4 text-sm font-bold text-ink-3 hover:bg-surface-2">
          Hozir gapira olmayman — o‘tkazib yuborish
        </button>
      </div>
    </div>
  )
}
