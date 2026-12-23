import { useEffect, useRef, useState } from 'react'
import { Eye, Sparkles } from 'lucide-react'
import type { FlashcardStep } from '../../../core/session/types'
import type { Grade } from '../../../core/srs'
import { useHotkeys } from '../../../hooks/useHotkeys'
import { useSpeak } from '../../../hooks/useSpeak'
import { useIsDesktop } from '../../../hooks/useMediaQuery'
import { cue } from '../../../services/feedback'
import { AudioButton } from '../../../ui/AudioButton'
import { Button } from '../../../ui/Button'
import { Kbd, Pill } from '../../../ui/Card'
import { cn } from '../../../ui/cn'
import { TOPICS } from '../../../content/meta'
import { useSettings } from '../../../stores/settings'
import { ActionBar, En, Instruction } from './parts'
import type { ExerciseProps } from './types'
import { useWord } from './useWord'
import type { Word } from '../../../content/types'

const GRADES: Array<{ g: Grade; label: string; hint: string; cls: string }> = [
  { g: 0, label: 'Bilmadim', hint: 'tez orada yana', cls: 'border-berry/40 bg-berry-soft text-berry-ink hover:border-berry' },
  { g: 1, label: 'Qiyin', hint: 'ertaga', cls: 'border-sun/50 bg-sun-soft text-sun-ink hover:border-sun' },
  { g: 2, label: 'Bildim', hint: '3 kundan keyin', cls: 'border-leaf/40 bg-leaf-soft text-leaf-ink hover:border-leaf' },
  { g: 3, label: 'Oson', hint: '1 haftadan keyin', cls: 'border-sky/40 bg-sky-soft text-sky-ink hover:border-sky' },
]

const POS_UZ: Record<string, string> = {
  noun: 'ot', verb: 'fe’l', adjective: 'sifat', adverb: 'ravish', phrase: 'ibora', 'phrasal verb': 'phrasal fe’l', pronoun: 'olmosh',
  preposition: 'predlog', conjunction: 'bog‘lovchi', interjection: 'undov', number: 'son', determiner: 'aniqlovchi', 'question word': 'so‘roq so‘z',
}

export function Flashcard(props: ExerciseProps<FlashcardStep>) {
  const w = useWord(props.step.wordId)
  return w ? <FlashcardCard key={props.step.id} {...props} w={w} /> : null
}

function FlashcardCard({ step, submit, locked, w }: ExerciseProps<FlashcardStep> & { w: Word }) {
  const [flipped, setFlipped] = useState(false)
  const { say } = useSpeak()
  const desktop = useIsDesktop()
  const showKeys = useSettings((s) => s.showShortcuts) && desktop
  const touch = useRef<{ x: number; y: number } | null>(null)
  const [drag, setDrag] = useState(0)

  useEffect(() => {
    const t = setTimeout(() => say(w.en), 250)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const flip = () => {
    if (flipped) return
    setFlipped(true)
    cue('flip')
  }
  const grade = (g: Grade) => {
    if (locked) return
    cue(g >= 2 ? 'correct' : 'tap')
    submit({ correct: g >= 2, grade: g, feedback: false })
  }
  const known = () => {
    if (locked) return
    cue('correct')
    submit({ correct: true, known: true, feedback: false })
  }

  useHotkeys(
    {
      Space: () => (flipped ? say(w.en) : flip()),
      Enter: () => (flipped ? grade(2) : flip()),
      '1': () => flipped && grade(0),
      '2': () => flipped && grade(1),
      '3': () => flipped && grade(2),
      '4': () => flipped && grade(3),
      k: () => step.fresh && !flipped && known(),
      r: () => say(w.en),
      s: () => say(w.en, { slow: true }),
    },
    !locked,
  )

  // Telefonda: ochilgandan keyin o'ngga surish — "Bildim", chapga — "Bilmadim"
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0]
    if (t) touch.current = { x: t.clientX, y: t.clientY }
  }
  const onTouchMove = (e: React.TouchEvent) => {
    const t = e.touches[0]
    if (!touch.current || !t || !flipped) return
    const dx = t.clientX - touch.current.x
    if (Math.abs(dx) > Math.abs(t.clientY - touch.current.y)) setDrag(dx)
  }
  const onTouchEnd = () => {
    if (flipped && Math.abs(drag) > 90) grade(drag > 0 ? 2 : 0)
    else if (!flipped && Math.abs(drag) < 8) flip()
    setDrag(0)
    touch.current = null
  }

  const topic = TOPICS[w.topic]
  return (
    <div className="flex flex-1 flex-col">
      <Instruction icon={step.fresh ? '✨' : '🔁'}>{step.fresh ? 'Yangi so‘z' : 'Eslay olasizmi?'}</Instruction>
      <div
        role="button"
        tabIndex={0}
        aria-label={flipped ? `${w.en} — ${w.uz}` : `${w.en}. Tarjimani ko‘rish uchun bosing`}
        onClick={flip}
        onKeyDown={(e) => e.key === 'Enter' && flip()}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        style={drag ? { transform: `translateX(${drag}px) rotate(${drag / 30}deg)` } : undefined}
        className={cn(
          'relative flex min-h-[18rem] flex-1 cursor-pointer select-none flex-col items-center justify-center rounded-[28px] border border-line bg-surface p-6 text-center shadow-md sm:min-h-[20rem] sm:p-10',
          !drag && 'transition-transform duration-200',
          drag > 60 && 'ring-4 ring-leaf/30',
          drag < -60 && 'ring-4 ring-berry/30',
        )}
      >
        <div className="absolute left-4 top-4 flex gap-2">
          <Pill tone={topic.hue}>{topic.emoji} {topic.title}</Pill>
        </div>
        <div className="absolute right-3 top-3">
          <AudioButton text={w.en} size="sm" withSlow={flipped} />
        </div>
        <div className="mb-3 text-6xl sm:text-7xl" aria-hidden>
          {w.emoji}
        </div>
        <h2 className="font-display text-[2.25rem] font-extrabold leading-tight sm:text-5xl">
          <En>{w.en}</En>
        </h2>
        <p className="mt-1 text-sm font-semibold text-ink-3">{POS_UZ[w.partOfSpeech] ?? w.partOfSpeech}</p>
        {flipped ? (
          <div className="mt-5 w-full max-w-md animate-rise space-y-3">
            <p className="text-2xl font-extrabold text-brand-ink">{w.uz}</p>
            <div className="rounded-[16px] bg-surface-2 p-4 text-left">
              <div className="flex items-start gap-2">
                <p className="flex-1 font-bold">
                  <En>{w.exampleEn}</En>
                </p>
                <AudioButton text={w.exampleEn} size="sm" label="Misolni tinglash" />
              </div>
              <p className="mt-1 text-ink-2">{w.exampleUz}</p>
            </div>
            {w.note && <p className="text-left text-sm text-ink-2">💡 {w.note}</p>}
          </div>
        ) : (
          <p className="mt-6 flex items-center gap-2 text-sm font-bold text-ink-3">
            <Eye className="size-4" aria-hidden /> Tarjimani ko‘rish uchun bosing {showKeys && <Kbd>Space</Kbd>}
          </p>
        )}
      </div>
      <ActionBar>
        {flipped ? (
          <div className="grid grid-cols-4 gap-2">
            {GRADES.map((x, i) => (
              <button
                key={x.g}
                type="button"
                onClick={() => grade(x.g)}
                disabled={locked}
                className={cn('flex min-h-16 flex-col items-center justify-center rounded-[16px] border-2 px-1 py-2 font-extrabold transition-transform active:scale-95', x.cls)}
              >
                <span className="text-[0.9375rem] sm:text-base">{x.label}</span>
                <span className="text-[0.6875rem] font-semibold opacity-80 sm:text-xs">{showKeys ? <Kbd>{i + 1}</Kbd> : x.hint}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className={cn('grid gap-2', step.fresh ? 'grid-cols-[1fr_1.4fr]' : 'grid-cols-1')}>
            {step.fresh && (
              <Button variant="secondary" size="lg" onClick={known} icon={<Sparkles />} disabled={locked}>
                Bilaman {showKeys && <Kbd>K</Kbd>}
              </Button>
            )}
            <Button size="lg" onClick={flip} disabled={locked}>
              Ko‘rsatish {showKeys && <Kbd>Space</Kbd>}
            </Button>
          </div>
        )}
      </ActionBar>
    </div>
  )
}

