import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Flame, X } from 'lucide-react'
import { currentStep, progress } from '../../core/session/runner'
import { MODE_INFO, type SessionState } from '../../core/session/types'
import { useHotkeys } from '../../hooks/useHotkeys'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import { stopSpeaking } from '../../services/speech'
import { useSession } from '../../stores/session'
import { useSettings } from '../../stores/settings'
import { toast } from '../../stores/ui'
import { Button, IconButton } from '../../ui/Button'
import { Kbd } from '../../ui/Card'
import { ProgressBar } from '../../ui/Progress'
import { Sheet } from '../../ui/Sheet'
import { cn } from '../../ui/cn'
import { Splash } from '../../app/Splash'
import { applySubmission, finishSession, type FinishInfo } from './effects'
import type { Feedback, Submission } from './exercises/types'
import { FeedbackBar } from './FeedbackBar'
import { ensureSessionContent } from './launch'
import { SECTION_LABELS } from './sections'
import { StepView } from './StepView'
import { SessionSummary } from './SessionSummary'

const MAX_STEP_MS = 120_000

export default function SessionPage() {
  const active = useSession((s) => s.active)
  const summary = useSession((s) => s.summary)
  const loaded = useSession((s) => s.loaded)
  const [finish, setFinish] = useState<FinishInfo | null>(null)
  const [ready, setReady] = useState(false)
  const sessionId = active?.id

  useEffect(() => {
    if (!active) return
    let alive = true
    setReady(false)
    ensureSessionContent(active)
      .then(() => alive && setReady(true))
      .catch(() => alive && setReady(true))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId])

  if (!loaded) return <Splash />
  if (!active && summary) return <SessionSummary summary={summary} finish={finish} onFinishInfo={setFinish} />
  if (!active) return <Navigate to="/" replace />
  if (!ready) return <Splash />
  return <Player key={active.id} session={active} onFinished={setFinish} />
}

function Player({ session, onFinished }: { session: SessionState; onFinished: (f: FinishInfo) => void }) {
  const navigate = useNavigate()
  const step = currentStep(session)
  const [feedback, setFeedback] = useState<{ fb: Feedback; xp: number } | null>(null)
  const [locked, setLocked] = useState(false)
  const [confirmExit, setConfirmExit] = useState(false)
  const stepStart = useRef(Date.now())
  const desktop = useIsDesktop()
  const showKeys = useSettings((s) => s.showShortcuts)
  const main = useRef<HTMLDivElement>(null)

  useEffect(() => {
    stepStart.current = Date.now()
    setLocked(false)
    setFeedback(null)
    main.current?.scrollTo?.({ top: 0 })
    window.scrollTo({ top: 0 })
  }, [step?.id])

  const advance = useCallback(() => {
    stopSpeaking()
    const delta = Math.min(MAX_STEP_MS, Date.now() - stepStart.current)
    useSession.getState().next(delta)
    const after = useSession.getState()
    if (!after.active && after.summary) onFinished(finishSession(after.summary))
  }, [onFinished])

  const submit = useCallback(
    (sub: Submission) => {
      const s = useSession.getState().active
      const st = s ? currentStep(s) : undefined
      if (!s || !st || locked) return
      setLocked(true)
      const xp = applySubmission(st, sub, s)
      useSession.getState().answer({ stepId: st.id, correct: sub.correct, grade: sub.grade, xp })
      if (sub.canSay) useSession.getState().canSay(sub.canSay)
      if (sub.feedback === false || sub.feedback === undefined) advance()
      else setFeedback({ fb: sub.feedback, xp })
    },
    [advance, locked],
  )

  useHotkeys({ Enter: () => feedback && advance(), Escape: () => setConfirmExit(true) }, !!feedback || !confirmExit)

  if (!step) return null
  const info = MODE_INFO[session.mode]
  const pct = progress(session)
  const sections = Array.from(new Set(session.steps.map((s) => s.section)))
  const leave = () => {
    stopSpeaking()
    toast('Saqlandi — istalgan vaqtda shu joydan davom ettirasiz.', 'success')
    navigate('/')
  }

  return (
    <div className="min-h-dvh-full bg-bg lg:pr-[340px]">
      <header className="sticky top-0 z-20 border-b border-line/60 bg-bg/90 pt-safe backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-2xl items-center gap-3 px-3 sm:px-8">
          <IconButton label="Chiqish" onClick={() => setConfirmExit(true)}>
            <X />
          </IconButton>
          <ProgressBar value={pct} label="Sessiya jarayoni" className="h-3 flex-1" tone="sun" />
          <span className="flex min-w-16 items-center justify-end gap-1 font-extrabold tabular text-sun-ink" aria-label={`${session.xp} XP`}>
            <Flame className="size-5 text-sun" aria-hidden /> {session.xp}
          </span>
        </div>
      </header>

      <main ref={main} id="main" className={cn('mx-auto flex w-full max-w-2xl flex-col px-4 pt-4 sm:px-8 sm:pt-8', feedback ? 'pb-56' : 'pb-8')}>
        <p className="mb-2 text-sm font-bold text-ink-3 lg:hidden">
          {info.emoji} {SECTION_LABELS[step.section]}
          {session.bonus && <span className="ml-2 rounded-full bg-sun-soft px-2 py-0.5 text-sun-ink">2x XP</span>}
        </p>
        <div key={step.id} className="flex flex-1 animate-rise flex-col" data-step-kind={step.kind} data-testid="step">
          <StepView step={step} submit={submit} locked={locked} />
        </div>
      </main>

      {feedback && <FeedbackBar feedback={feedback.fb} xp={feedback.xp} onContinue={advance} />}

      {desktop && (
        <aside className="fixed inset-y-0 right-0 hidden w-[340px] flex-col gap-6 border-l border-line bg-surface p-6 lg:flex" aria-label="Sessiya haqida">
          <div>
            <p className="text-sm font-bold text-ink-3">
              {info.emoji} {info.title} · {info.minutes}
            </p>
            <h2 className="mt-1 text-xl font-extrabold leading-tight">{session.title}</h2>
            {session.bonus && <p className="mt-2 inline-block rounded-full bg-sun-soft px-3 py-1 text-sm font-bold text-sun-ink">🎁 Bonus: 2x XP</p>}
          </div>
          <ol className="space-y-2">
            {sections.map((sec) => {
              const all = session.steps.filter((s) => s.section === sec)
              const done = all.filter((s) => session.steps.indexOf(s) < session.index).length
              const current = step.section === sec
              return (
                <li key={sec} className={cn('rounded-[14px] px-3 py-2', current && 'bg-brand-soft')}>
                  <div className="flex items-center justify-between text-sm font-bold">
                    <span className={current ? 'text-brand-ink' : done === all.length ? 'text-leaf-ink' : 'text-ink-2'}>
                      {done === all.length ? '✓ ' : ''}
                      {SECTION_LABELS[sec]}
                    </span>
                    <span className="tabular text-ink-3">
                      {done}/{all.length}
                    </span>
                  </div>
                </li>
              )
            })}
          </ol>
          {showKeys && (
            <div className="mt-auto rounded-[16px] bg-surface-2 p-4 text-sm">
              <p className="mb-2 font-bold">Klaviatura</p>
              <ul className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5 text-ink-2">
                <li className="contents"><span><Kbd>Space</Kbd></span><span>kartani ochish / tinglash</span></li>
                <li className="contents"><span><Kbd>1</Kbd>–<Kbd>4</Kbd></span><span>baho yoki variant</span></li>
                <li className="contents"><span><Kbd>Enter</Kbd></span><span>tekshirish / davom etish</span></li>
                <li className="contents"><span><Kbd>R</Kbd></span><span>qayta tinglash</span></li>
                <li className="contents"><span><Kbd>S</Kbd></span><span>sekin tinglash</span></li>
                <li className="contents"><span><Kbd>Esc</Kbd></span><span>chiqish</span></li>
              </ul>
            </div>
          )}
        </aside>
      )}

      <Sheet
        open={confirmExit}
        onClose={() => setConfirmExit(false)}
        title="Tanaffus qilamizmi?"
        footer={
          <div className="grid gap-2">
            <Button block size="lg" onClick={() => setConfirmExit(false)}>
              Davom etish
            </Button>
            <Button block variant="secondary" onClick={leave}>
              Keyinroq davom ettiraman
            </Button>
            <Button
              block
              variant="ghost"
              onClick={() => {
                useSession.getState().discard()
                navigate('/')
              }}
            >
              Bu sessiyani yakunlash
            </Button>
          </div>
        }
      >
        <p className="text-ink-2">Hamma javoblaringiz saqlangan. Qaytganingizda aynan shu joydan davom etasiz.</p>
      </Sheet>
    </div>
  )
}
