/** SpeechRecognition (Chrome, Edge, Safari 14.1+ qisman). Firefox'da yo'q — fallback ishlatiladi. */
interface RecognitionResultLike {
  0: { transcript: string; confidence: number }
  isFinal: boolean
  length: number
}
interface RecognitionEventLike {
  results: ArrayLike<RecognitionResultLike>
}
interface RecognitionLike {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  continuous: boolean
  onresult: ((e: RecognitionEventLike) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type RecognitionCtor = new () => RecognitionLike

function ctor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export function recognitionSupported(): boolean {
  return ctor() !== null
}

export interface ListenHandle {
  stop(): void
}

export interface ListenCallbacks {
  onInterim?: (text: string) => void
  onResult: (text: string) => void
  onError: (code: string) => void
  onEnd?: () => void
}

export function listen(cb: ListenCallbacks): ListenHandle | null {
  const C = ctor()
  if (!C) return null
  const r = new C()
  r.lang = 'ru-RU'
  r.interimResults = true
  r.maxAlternatives = 1
  r.continuous = false
  let final = ''
  let gotResult = false
  r.onresult = (e) => {
    let interim = ''
    for (let i = 0; i < e.results.length; i++) {
      const res = e.results[i] as RecognitionResultLike
      if (res.isFinal) final += res[0].transcript
      else interim += res[0].transcript
    }
    if (interim) cb.onInterim?.(interim)
  }
  r.onerror = (e) => {
    gotResult = true
    cb.onError(e.error)
  }
  r.onend = () => {
    if (!gotResult) {
      if (final.trim()) cb.onResult(final.trim())
      else cb.onError('no-speech')
    }
    cb.onEnd?.()
  }
  try {
    r.start()
  } catch {
    return null
  }
  return { stop: () => r.stop() }
}

export function recognitionErrorText(code: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Mikrofonga ruxsat berilmadi. O‘zingiz yozib, o‘zingiz baholashingiz mumkin.'
    case 'no-speech':
      return 'Ovoz eshitilmadi. Yana bir bor urinib ko‘ring.'
    case 'network':
      return 'Nutqni tanish uchun internet kerak. Yozib olish rejimidan foydalaning.'
    case 'audio-capture':
      return 'Mikrofon topilmadi.'
    default:
      return 'Nutqni tanib bo‘lmadi. O‘zingiz baholang.'
  }
}
