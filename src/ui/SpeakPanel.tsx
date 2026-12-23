import { useEffect, useRef, useState } from 'react'
import { Check, Mic, Play, RotateCcw, Square } from 'lucide-react'
import { speechSimilarity } from '../core/text'
import { listen, recognitionErrorText, type ListenHandle } from '../services/recognition'
import { playBlob, recorderSupported, startRecording, type RecordingHandle } from '../services/recorder'
import { cue } from '../services/feedback'
import { Button } from './Button'
import { cn } from './cn'

import { detectSpeakMode, type SpeakMode } from '../services/speakMode'

export interface SpeakOutcome {
  /** 0..1 yoki null (o'zi baholagan). */
  score: number | null
  ok: boolean
  heard?: string
}

/**
 * Ovoz chiqarib aytish: SpeechRecognition → (xato/yo'q bo'lsa) MediaRecorder → o'z-o'zini baholash.
 * iOS Safari va Firefox'da ham ishlaydi — imkoniyat bo'lmasa yumshoq pasayadi.
 */
export function SpeakPanel({ target, onDone, onRecorded, compact = false }: { target: string; onDone: (o: SpeakOutcome) => void; onRecorded?: (b: Blob) => void; compact?: boolean }) {
  const [mode, setMode] = useState<SpeakMode>(() => detectSpeakMode())
  const [state, setState] = useState<'idle' | 'listening' | 'recording' | 'result' | 'recorded'>('idle')
  const [heard, setHeard] = useState('')
  const [score, setScore] = useState<number | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [tries, setTries] = useState(0)
  const handle = useRef<ListenHandle | null>(null)
  const rec = useRef<RecordingHandle | null>(null)
  const blob = useRef<Blob | null>(null)

  useEffect(
    () => () => {
      handle.current?.stop()
      rec.current?.cancel()
    },
    [],
  )

  const startListening = () => {
    setMessage(null)
    setHeard('')
    setScore(null)
    const h = listen({
      onInterim: (t) => setHeard(t),
      onResult: (t) => {
        setHeard(t)
        const s = speechSimilarity(t, target)
        setScore(s)
        setTries((n) => n + 1)
        setState('result')
        cue(s >= 0.7 ? 'correct' : 'tap')
      },
      onError: (code) => {
        setState('idle')
        setMessage(recognitionErrorText(code))
        if (code !== 'no-speech') setMode(recorderSupported() ? 'record' : 'self')
      },
    })
    if (!h) {
      setMode(recorderSupported() ? 'record' : 'self')
      return
    }
    handle.current = h
    setState('listening')
  }

  const startRec = async () => {
    setMessage(null)
    try {
      rec.current = await startRecording(12000)
      setState('recording')
    } catch {
      setMessage('Mikrofonga ruxsat yo‘q. Ovoz chiqarib ayting va o‘zingiz baholang.')
      setMode('self')
    }
  }
  const stopRec = async () => {
    const r = rec.current
    if (!r) return
    const b = await r.stop()
    rec.current = null
    blob.current = b
    onRecorded?.(b)
    setState('recorded')
    playBlob(b)
  }

  const verdict = score === null ? null : score >= 0.7 ? 'great' : score >= 0.45 ? 'close' : 'again'
  return (
    <div className={cn('flex flex-col items-center gap-4', compact ? 'py-2' : 'py-4')}>
      {mode === 'recognize' && (
        <>
          <MicButton active={state === 'listening'} onClick={() => (state === 'listening' ? handle.current?.stop() : startListening())} label={state === 'listening' ? 'To‘xtatish' : 'Gapirish'} />
          <p className="min-h-6 text-center font-semibold text-ink-2" aria-live="polite">
            {state === 'listening' ? (heard ? <span lang="ru">“{heard}”</span> : 'Tinglayapman… gapiring') : state === 'result' ? <span lang="ru">Eshitildi: “{heard}”</span> : 'Mikrofonni bosing va gapni ayting'}
          </p>
          {verdict && (
            <div className={cn('w-full animate-rise rounded-[16px] p-4 text-center font-bold', verdict === 'great' ? 'bg-leaf-soft text-leaf-ink' : verdict === 'close' ? 'bg-sun-soft text-sun-ink' : 'bg-berry-soft text-berry-ink')}>
              {verdict === 'great' ? 'Zo‘r talaffuz! 🎉' : verdict === 'close' ? 'Yaxshi! Yana biroz aniqroq aytsa bo‘ladi.' : 'Hali emas — sekinroq, aniq ayting.'}
            </div>
          )}
          {state === 'result' && (
            <div className="grid w-full grid-cols-2 gap-2">
              <Button variant="secondary" onClick={startListening} icon={<RotateCcw />}>
                Yana
              </Button>
              <Button variant={verdict === 'great' ? 'success' : 'primary'} onClick={() => onDone({ score, ok: (score ?? 0) >= 0.45, heard })} disabled={verdict === 'again' && tries < 2}>
                Davom etish
              </Button>
            </div>
          )}
        </>
      )}
      {mode === 'record' && (
        <>
          <MicButton active={state === 'recording'} onClick={() => (state === 'recording' ? void stopRec() : void startRec())} label={state === 'recording' ? 'To‘xtatish' : 'Yozib olish'} stopIcon />
          <p className="text-center font-semibold text-ink-2" aria-live="polite">
            {state === 'recording' ? 'Yozib olinyapti… gapni ayting va to‘xtating' : state === 'recorded' ? 'O‘zingizni tinglang va namuna bilan solishtiring' : 'Gapni yozib oling, keyin o‘zingizni tinglang'}
          </p>
          {state === 'recorded' && (
            <div className="grid w-full gap-2 sm:grid-cols-3">
              <Button variant="soft" onClick={() => blob.current && playBlob(blob.current)} icon={<Play />}>
                Ovozim
              </Button>
              <Button variant="secondary" onClick={() => void startRec()} icon={<RotateCcw />}>
                Yana
              </Button>
              <Button variant="success" onClick={() => onDone({ score: null, ok: true })} icon={<Check />}>
                Yaxshi chiqdi
              </Button>
            </div>
          )}
        </>
      )}
      {mode === 'self' && (
        <>
          <div className="grid size-20 place-items-center rounded-full bg-plum-soft text-4xl" aria-hidden>
            🗣️
          </div>
          <p className="max-w-sm text-center font-semibold text-ink-2">Gapni 2 marta ovoz chiqarib ayting: avval sekin, keyin odatdagi tezlikda.</p>
          <Button variant="success" size="lg" onClick={() => onDone({ score: null, ok: true })} icon={<Check />}>
            Aytdim
          </Button>
        </>
      )}
      {message && <p className="text-center text-sm font-semibold text-berry-ink" role="alert">{message}</p>}
    </div>
  )
}

function MicButton({ active, onClick, label, stopIcon }: { active: boolean; onClick: () => void; label: string; stopIcon?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        'relative grid size-24 place-items-center rounded-full shadow-lg transition-transform active:scale-95',
        active ? 'bg-berry text-white' : 'bg-cta text-cta-ink',
      )}
    >
      {active && <span className="absolute inset-0 animate-ping rounded-full bg-berry/40 motion-reduce:hidden" aria-hidden />}
      {active && stopIcon ? <Square className="relative size-9" aria-hidden /> : <Mic className="relative size-10" aria-hidden />}
    </button>
  )
}
