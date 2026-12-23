import { useRef, useState } from 'react'
import { BookmarkPlus, Check } from 'lucide-react'
import type { PatternStep, ProduceStep, SceneStep } from '../../../core/session/types'
import { usesPattern, wordCount } from '../../../core/studio'
import { useContent } from '../../../stores/content'
import { cue } from '../../../services/feedback'
import { Button } from '../../../ui/Button'
import { Pill } from '../../../ui/Card'
import { cn } from '../../../ui/cn'
import { PatternView } from '../../patterns/PatternView'
import { ScenePlayer } from '../../kino/ScenePlayer'
import { ActionBar, Instruction } from './parts'
import type { ExerciseProps } from './types'
import { Ru } from '../../../ui/Ru'
import { useCyrInputMode } from '../../../hooks/useCyrInputMode'
import { CyrillicKeyboard } from '../../../ui/CyrillicKeyboard'
import { useRu } from '../../../hooks/useRu'

export function PatternIntro({ step, submit, locked }: ExerciseProps<PatternStep>) {
  const p = useContent((s) => s.patterns?.find((x) => x.id === step.patternId))
  if (!p) return null
  return (
    <div>
      <Instruction icon="🧱">{step.review ? 'Andozani takrorlaymiz' : 'Yangi gap andozasi'}</Instruction>
      <h2 className="mb-5 text-[1.75rem] font-extrabold leading-tight sm:text-[2rem]">{p.title}</h2>
      <PatternView pattern={p} compact showPrompts={false} />
      <ActionBar>
        <Button block size="lg" disabled={locked} onClick={() => submit({ correct: null, feedback: false })}>
          Tushundim, mashq qilamiz
        </Button>
      </ActionBar>
    </div>
  )
}

/** O'z gapini tuzish: andoza asosida, o'zi haqida. */
export function Produce({ step, submit, locked }: ExerciseProps<ProduceStep>) {
  const p = useContent((s) => s.patterns?.find((x) => x.id === step.patternId))
  const [text, setText] = useState('')
  const [save, setSave] = useState(true)
  const [warn, setWarn] = useState<string | null>(null)
  const [prompt, setPrompt] = useState(0)
  const area = useRef<HTMLTextAreaElement>(null)
  const inputMode = useCyrInputMode()
  const ru = useRu()
  if (!p) return null

  const check = (force = false) => {
    if (locked) return
    const t = text.trim()
    if (wordCount(t) < 3) {
      setWarn('Kamida 3 ta so‘zdan iborat gap yozing.')
      return
    }
    const ok = usesPattern(t, p)
    if (!ok && !force) {
      setWarn(`Gapda “${ru(p.formula)}” andozasi ko‘rinmayapti. Yana bir qarang yoki shundayligicha saqlang.`)
      return
    }
    cue('correct')
    submit({
      correct: null,
      canSay: t,
      patternGrade: ok ? 3 : 1,
      save: save ? { text: t, patternId: p.id } : undefined,
      feedback: {
        correct: ok ? true : null,
        answer: t,
        note: ok ? (save ? 'Ajoyib! Gapingiz “Mening gaplarim”ga saqlandi.' : 'Ajoyib! O‘z gapingizni tuzdingiz.') : 'Yaxshi urinish. Keyinroq andozaga moslab tahrirlashingiz mumkin.',
        audio: t,
      },
    })
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        check()
      }}
    >
      <Instruction icon="✍️">O‘z gapingizni tuzing</Instruction>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Pill tone="brand" className="font-display text-[0.9375rem]">
          <span lang="ru"><Ru>{p.formula}</Ru></span>
        </Pill>
      </div>
      <button
        type="button"
        onClick={() => setPrompt((i) => (i + 1) % step.prompts.length)}
        className="mb-4 w-full rounded-[18px] bg-plum-soft p-4 text-left text-plum-ink"
        aria-label="Boshqa savol"
      >
        <span className="block text-xs font-extrabold uppercase tracking-[0.08em] opacity-80">Savol · bosib almashtiring</span>
        <span className="mt-1 block text-lg font-bold">{step.prompts[prompt]}</span>
      </button>
      <label htmlFor="produce" className="sr-only">Ruscha gapingiz</label>
      <textarea
        id="produce"
        ref={area}
        inputMode={inputMode}
        lang="ru"
        rows={3}
        value={text}
        disabled={locked}
        onChange={(e) => {
          setText(e.target.value)
          setWarn(null)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            check()
          }
        }}
        placeholder={p.examples[0] ? ru(p.examples[0].ru) : undefined}
        autoCapitalize="sentences"
        className="w-full resize-none rounded-[18px] border-2 border-line-strong bg-surface p-4 text-xl font-bold outline-none placeholder:font-semibold placeholder:text-ink-3 focus:border-sky"
      />
      {!locked && (
        <div className="mt-3">
          <CyrillicKeyboard
            fieldRef={area}
            value={text}
            onChange={(v) => {
              setText(v)
              setWarn(null)
            }}
            sentence
          />
        </div>
      )}
      {warn && (
        <div className="mt-3 rounded-[14px] bg-sun-soft p-3 text-sm font-semibold text-sun-ink" role="alert">
          {warn}
          {usesPattern(text, p) || wordCount(text) < 3 ? null : (
            <button type="button" className="ml-2 underline" onClick={() => check(true)}>
              Shundayligicha davom etish
            </button>
          )}
        </div>
      )}
      <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 font-semibold text-ink-2">
        <input type="checkbox" checked={save} onChange={(e) => setSave(e.target.checked)} className="size-5 accent-[var(--brand)]" />
        <BookmarkPlus className="size-5" aria-hidden /> “Mening gaplarim”ga saqlash
      </label>
      <ActionBar>
        <div className="grid grid-cols-[auto_1fr] gap-2">
          <Button variant="ghost" size="lg" disabled={locked} onClick={() => submit({ correct: null, feedback: false })}>
            Keyinroq
          </Button>
          <Button type="submit" size="lg" disabled={locked || !text.trim()} icon={<Check />}>
            Tayyor
          </Button>
        </div>
      </ActionBar>
    </form>
  )
}

export function SceneExercise({ step, submit, locked }: ExerciseProps<SceneStep>) {
  const scene = useContent((s) => s.scenes?.find((x) => x.id === step.sceneId))
  if (!scene) return null
  return (
    <div>
      <Instruction icon="🎬">Kino sahnasi</Instruction>
      <div className="mb-4 flex items-center gap-3">
        <span className="text-4xl" aria-hidden>{scene.emoji}</span>
        <div>
          <h2 className="text-2xl font-extrabold">{scene.title}</h2>
          <p className="text-ink-3">{scene.place}</p>
        </div>
      </div>
      <div className={cn(locked && 'pointer-events-none opacity-60')}>
        <ScenePlayer scene={scene} embedded onComplete={(score, total) => submit({ correct: null, scene: { score, total }, feedback: false })} />
      </div>
    </div>
  )
}
