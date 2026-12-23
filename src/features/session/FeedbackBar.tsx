import { useEffect, useRef } from 'react'
import { ArrowRight, CheckCircle2, CircleAlert, Sparkles } from 'lucide-react'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import { useSettings } from '../../stores/settings'
import { AudioButton } from '../../ui/AudioButton'
import { Button } from '../../ui/Button'
import { Kbd } from '../../ui/Card'
import { cn } from '../../ui/cn'
import type { Feedback } from './exercises/types'
import { Ru } from '../../ui/Ru'

export function FeedbackBar({ feedback, xp, onContinue }: { feedback: Feedback; xp: number; onContinue: () => void }) {
  const btn = useRef<HTMLButtonElement>(null)
  const desktop = useIsDesktop()
  const showKeys = useSettings((s) => s.showShortcuts) && desktop
  useEffect(() => {
    btn.current?.focus({ preventScroll: true })
  }, [])
  const tone = feedback.correct === true ? (feedback.almost ? 'sun' : 'leaf') : feedback.correct === false ? 'berry' : 'sky'
  const title = feedback.correct === true ? (feedback.almost ? 'Deyarli to‘g‘ri!' : 'To‘g‘ri!') : feedback.correct === false ? 'To‘g‘ri javob:' : 'Yaxshi!'
  return (
    <div
      role="status"
      aria-live="assertive"
      className={cn(
        'fixed inset-x-0 bottom-0 z-30 animate-sheet border-t-2 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 lg:right-[340px]',
        tone === 'leaf' && 'border-leaf/40 bg-leaf-soft',
        tone === 'sun' && 'border-sun/50 bg-sun-soft',
        tone === 'berry' && 'border-berry/40 bg-berry-soft',
        tone === 'sky' && 'border-sky/40 bg-sky-soft',
      )}
    >
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 px-4 sm:flex-row sm:items-center sm:px-8">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span className={cn('mt-0.5 shrink-0 [&>svg]:size-7', `text-${tone}-ink`)} aria-hidden>
            {feedback.correct === true ? <CheckCircle2 /> : feedback.correct === false ? <CircleAlert /> : <Sparkles />}
          </span>
          <div className="min-w-0 flex-1">
            <p className={cn('font-display text-xl font-extrabold', `text-${tone}-ink`)}>
              {title} {xp > 0 && <span className="ml-1 text-base font-bold opacity-80">+{xp} XP</span>}
            </p>
            {feedback.answer && (
              <p className="mt-0.5 text-[1.0625rem] font-bold text-ink" lang="ru"><Ru>{feedback.answer}</Ru></p>
            )}
            {feedback.uz && <p className="text-ink-2">{feedback.uz}</p>}
            {feedback.note && <p className="mt-1 text-sm text-ink-2">{feedback.note}</p>}
          </div>
          {feedback.audio && <AudioButton text={feedback.audio} size="sm" />}
        </div>
        <Button
          ref={btn}
          size="lg"
          variant={tone === 'berry' ? 'primary' : 'success'}
          className="shrink-0 sm:min-w-44"
          onClick={onContinue}
          trailing={<ArrowRight />}
        >
          Davom etish {showKeys && <Kbd>Enter</Kbd>}
        </Button>
      </div>
    </div>
  )
}
