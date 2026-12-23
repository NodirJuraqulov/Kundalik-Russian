import { useEffect, useRef, useState } from 'react'
import { Eye, EyeOff, Pause, Play, Snail, Zap } from 'lucide-react'
import type { Scene } from '../../content/types'
import { stripStress } from '../../core/text'
import { speakerName } from '../../core/session/build'
import { useHotkeys } from '../../hooks/useHotkeys'
import { useRu } from '../../hooks/useRu'
import { useSpeak, useVoiceStatus } from '../../hooks/useSpeak'
import { cue } from '../../services/feedback'
import { speakSequence, stopSpeaking } from '../../services/speech'
import { useSettings } from '../../stores/settings'
import { toast } from '../../stores/ui'
import { AudioButton, NO_VOICE_MESSAGE } from '../../ui/AudioButton'
import { Button } from '../../ui/Button'
import { cn } from '../../ui/cn'
import { Segmented } from '../../ui/Switch'
import { OptionButton } from '../../ui/Option'
import { optionState } from '../../ui/optionState'
import { highlightPhrases } from './highlight'
import { Ru } from '../../ui/Ru'

type Phase = 'watch' | 'learn' | 'quiz' | 'done'

/** Kino sahnasi: tomosha (TTS) → iboralar va tez nutq → savollar → natija. */
export function ScenePlayer({ scene, onComplete, embedded = false }: { scene: Scene; onComplete: (score: number, total: number) => void; embedded?: boolean }) {
  const [phase, setPhase] = useState<Phase>('watch')
  const [showUz, setShowUz] = useState(false)
  const [playing, setPlaying] = useState<number | null>(null)
  const [slow, setSlow] = useState(false)
  const [q, setQ] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const voiceUri = useSettings((s) => s.voiceUri)
  const voice = useVoiceStatus()
  const { say } = useSpeak()
  const ru = useRu()
  const cancel = useRef<(() => void) | null>(null)
  const phrases = scene.phrases.map((p) => p.ru)
  const voiceOf = (id: string) => scene.speakers.find((s) => s.id === id)?.voice === 'b'

  useEffect(() => () => cancel.current?.(), [])

  const playAll = () => {
    if (voice === 'unsupported' || voice === 'no-voice') {
      toast(NO_VOICE_MESSAGE, 'error')
      return
    }
    if (playing !== null) {
      cancel.current?.()
      stopSpeaking()
      setPlaying(null)
      return
    }
    cancel.current = speakSequence(
      scene.lines.map((l) => ({ text: l.ru, alt: voiceOf(l.speaker) })),
      { rate: slow ? 0.7 : 1, voiceUri, onLine: (i) => setPlaying(i), onEnd: () => setPlaying(null) },
    )
  }
  const playLine = (i: number) => {
    const l = scene.lines[i]
    if (!l) return
    cancel.current?.()
    setPlaying(i)
    say(l.ru, { slow, alt: voiceOf(l.speaker) })
    setTimeout(() => setPlaying((p) => (p === i ? null : p)), 2500)
  }

  const question = scene.quiz[q]
  const choose = (i: number) => {
    if (!question || picked !== null) return
    setPicked(i)
    const ok = i === question.answer
    if (ok) setScore((s) => s + 1)
    cue(ok ? 'correct' : 'wrong')
  }
  const nextQ = () => {
    if (q + 1 < scene.quiz.length) {
      setQ(q + 1)
      setPicked(null)
    } else {
      setPhase('done')
      cue('complete')
    }
  }

  useHotkeys(
    {
      Space: () => phase === 'watch' && playAll(),
      s: () => setSlow((v) => !v),
      '1': () => phase === 'quiz' && choose(0),
      '2': () => phase === 'quiz' && choose(1),
      '3': () => phase === 'quiz' && choose(2),
      Enter: () => {
        if (phase === 'watch') setPhase('learn')
        else if (phase === 'learn') setPhase('quiz')
        else if (phase === 'quiz' && picked !== null) nextQ()
        else if (phase === 'done') onComplete(score, scene.quiz.length)
      },
    },
    true,
  )

  const speakers = scene.speakers.map((s) => s.id)
  const steps: Array<{ id: Phase; label: string }> = [
    { id: 'watch', label: 'Tomosha' },
    { id: 'learn', label: 'Iboralar' },
    { id: 'quiz', label: 'Savollar' },
  ]
  const phaseIndex = phase === 'done' ? 3 : steps.findIndex((s) => s.id === phase)

  return (
    <div className="flex flex-col gap-5">
      <ol className="flex items-center gap-2" aria-label="Sahna bosqichlari">
        {steps.map((s, i) => (
          <li key={s.id} className="flex flex-1 items-center gap-2">
            <span className={cn('h-1.5 flex-1 rounded-full', i <= phaseIndex ? 'bg-sun' : 'bg-surface-3')} />
            <span className={cn('text-xs font-bold', i === phaseIndex ? 'text-brand-ink' : 'text-ink-3')} aria-current={i === phaseIndex ? 'step' : undefined}>
              {s.label}
            </span>
          </li>
        ))}
      </ol>

      {phase === 'watch' && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={playAll} icon={playing !== null ? <Pause /> : <Play />}>
              {playing !== null ? 'To‘xtatish' : 'Butun sahnani tinglash'}
            </Button>
            <div className="w-44">
              <Segmented
                label="Tezlik"
                value={slow ? 'slow' : 'normal'}
                onChange={(v) => setSlow(v === 'slow')}
                options={[
                  { value: 'normal', label: '1x' },
                  { value: 'slow', label: '0.7x' },
                ]}
              />
            </div>
            <Button variant="ghost" size="sm" onClick={() => setShowUz((v) => !v)} icon={showUz ? <EyeOff /> : <Eye />}>
              {showUz ? 'Tarjimani yashirish' : 'Tarjima'}
            </Button>
          </div>
          <ol className="space-y-3 rounded-[24px] bg-bg-deep/60 p-3 sm:p-5" aria-label="Sahna matni">
            {scene.lines.map((l, i) => {
              const right = speakers.indexOf(l.speaker) % 2 === 1
              const active = playing === i
              return (
                <li key={i} className={cn('flex flex-col', right ? 'items-end' : 'items-start')}>
                  <span className="mb-1 px-2 text-xs font-bold text-ink-3">{speakerName(scene, l.speaker)}</span>
                  <button
                    type="button"
                    onClick={() => playLine(i)}
                    aria-label={`Tinglash: ${stripStress(l.ru)}`}
                    className={cn(
                      'max-w-[90%] rounded-[18px] px-4 py-3 text-left transition-all sm:max-w-[80%]',
                      right ? 'rounded-br-[6px] bg-sky-soft' : 'rounded-bl-[6px] bg-surface shadow-sm',
                      active && 'ring-4 ring-brand/30',
                    )}
                  >
                    <span className="block text-[1.0625rem] font-semibold leading-snug" lang="ru">{highlightPhrases(ru(l.ru), phrases)}</span>
                    {showUz && <span className="mt-1 block text-sm text-ink-2">{l.uz}</span>}
                  </button>
                </li>
              )
            })}
          </ol>
          <Button size="lg" block={!embedded} onClick={() => setPhase('learn')}>
            Iboralarni ko‘rish
          </Button>
        </>
      )}

      {phase === 'learn' && (
        <>
          <section>
            <h3 className="mb-3 text-lg font-bold">Muhim iboralar</h3>
            <ul className="grid gap-2 sm:grid-cols-2">
              {scene.phrases.map((p) => (
                <li key={p.ru} className="flex items-center gap-3 rounded-[16px] border border-line bg-surface p-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-extrabold" lang="ru"><Ru>{p.ru}</Ru></p>
                    <p className="text-sm text-ink-2">{p.uz}</p>
                  </div>
                  <AudioButton text={p.ru} size="sm" withSlow />
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h3 className="mb-1 flex items-center gap-2 text-lg font-bold">
              <Zap className="size-5 text-sun" aria-hidden /> Tez nutq
            </h3>
            <p className="mb-3 text-sm text-ink-2">Filmlarda so‘zlar qo‘shilib, qisqarib aytiladi. Yozuvda esa to‘liq shakl ishlatiladi.</p>
            <ul className="space-y-2">
              {scene.reduced.map((r) => (
                <li key={r.form} className="rounded-[16px] bg-sun-soft/70 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-[8px] bg-surface px-2 py-0.5 font-display text-lg font-extrabold" lang="ru"><Ru>{r.form}</Ru></span>
                    <span className="text-ink-3" aria-hidden>=</span>
                    <span className="font-bold" lang="ru"><Ru>{r.full}</Ru></span>
                    <span className="ml-auto flex gap-1">
                      <AudioButton text={r.example} size="sm" label={`Tinglash: ${r.example}`} />
                      <button type="button" onClick={() => say(r.example, { slow: true })} aria-label="Sekin tinglash" className="grid size-11 place-items-center rounded-full bg-surface text-ink-2">
                        <Snail className="size-5" aria-hidden />
                      </button>
                    </span>
                  </div>
                  <p className="mt-2 font-semibold" lang="ru">“<Ru>{r.example}</Ru>”</p>
                  <p className="text-sm text-ink-2">{r.uz}</p>
                </li>
              ))}
            </ul>
          </section>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" size="lg" onClick={() => setPhase('watch')}>
              Yana tinglash
            </Button>
            <Button size="lg" onClick={() => setPhase('quiz')}>
              Savollarga o‘tish
            </Button>
          </div>
        </>
      )}

      {phase === 'quiz' && question && (
        <div className="animate-rise">
          <p className="mb-1 text-sm font-bold text-ink-3">
            Savol {q + 1} / {scene.quiz.length}
          </p>
          <h3 className="mb-4 text-xl font-extrabold sm:text-2xl">{question.q}</h3>
          <div className="grid gap-3" role="group" aria-label="Javob variantlari">
            {question.options.map((o, i) => (
              <OptionButton key={o} index={i} state={optionState(i, picked, question.answer)} onClick={() => choose(i)} disabled={picked !== null}>
                {o}
              </OptionButton>
            ))}
          </div>
          {picked !== null && (
            <Button className="mt-5" block size="lg" variant={picked === question.answer ? 'success' : 'primary'} onClick={nextQ}>
              {q + 1 < scene.quiz.length ? 'Keyingi savol' : 'Natijani ko‘rish'}
            </Button>
          )}
        </div>
      )}

      {phase === 'done' && (
        <div className="animate-pop rounded-[24px] bg-surface p-6 text-center shadow-md">
          <div className="text-6xl" aria-hidden>{score === scene.quiz.length ? '🏆' : score > 0 ? '🎬' : '🍿'}</div>
          <h3 className="mt-3 text-2xl font-extrabold">Sahna tugadi!</h3>
          <p className="mt-1 text-ink-2">
            {score} / {scene.quiz.length} to‘g‘ri javob. {score === scene.quiz.length ? 'Ajoyib tushundingiz!' : 'Iboralar takrorlashda yana chiqadi.'}
          </p>
          <Button className="mt-5" size="lg" variant="success" block onClick={() => onComplete(score, scene.quiz.length)}>
            {embedded ? 'Davom etish' : 'Saqlash va chiqish'}
          </Button>
        </div>
      )}
    </div>
  )
}
