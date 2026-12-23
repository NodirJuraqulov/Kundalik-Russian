/**
 * Talaffuz: Web Speech API speechSynthesis. Eng yaxshi en-US ovozni tanlaydi
 * (Siri/Enhanced/Premium/Google/Natural ovozlarga ustunlik), bo'lmasa istalgan en-* ovoz.
 */
export type SpeechRate = 0.7 | 1

export interface VoiceInfo {
  uri: string
  name: string
  lang: string
  score: number
}

const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null

export function ttsSupported(): boolean {
  return !!synth && typeof SpeechSynthesisUtterance !== 'undefined'
}

function scoreVoice(v: SpeechSynthesisVoice): number {
  let s = 0
  const lang = v.lang.replace('_', '-').toLowerCase()
  if (lang === 'en-us') s += 50
  else if (lang.startsWith('en-gb') || lang.startsWith('en-au') || lang.startsWith('en-ca')) s += 30
  else if (lang.startsWith('en')) s += 15
  else return -1
  const n = v.name.toLowerCase()
  if (/(premium|enhanced|natural|neural)/.test(n)) s += 25
  if (/siri/.test(n)) s += 20
  if (/google/.test(n)) s += 15
  if (/(samantha|ava|allison|susan|zoe|evan|nathan|joelle|noelle|alex)/.test(n)) s += 10
  if (/(compact|eloquence|bad news|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|albert|fred|junior|kathy|ralph)/.test(n)) s -= 40
  if (v.localService) s += 3
  return s
}

let cachedVoices: SpeechSynthesisVoice[] = []

function loadVoices(): SpeechSynthesisVoice[] {
  if (!synth) return []
  const list = synth.getVoices()
  if (list.length) cachedVoices = list
  return cachedVoices
}

export function waitForVoices(timeoutMs = 1500): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    if (!synth) return resolve([])
    const now = loadVoices()
    if (now.length) return resolve(now)
    const done = () => resolve(loadVoices())
    synth.addEventListener?.('voiceschanged', done, { once: true })
    setTimeout(done, timeoutMs)
  })
}

export function englishVoices(): VoiceInfo[] {
  return loadVoices()
    .map((v) => ({ uri: v.voiceURI, name: v.name, lang: v.lang, score: scoreVoice(v) }))
    .filter((v) => v.score >= 0)
    .sort((a, b) => b.score - a.score)
}

function chooseVoice(preferredUri?: string | null, alt = false): SpeechSynthesisVoice | undefined {
  const voices = loadVoices()
  if (preferredUri && !alt) {
    const v = voices.find((x) => x.voiceURI === preferredUri)
    if (v) return v
  }
  const ranked = voices.filter((v) => scoreVoice(v) >= 0).sort((a, b) => scoreVoice(b) - scoreVoice(a))
  if (alt) {
    // Ikkinchi personaj uchun boshqa ovoz (kino sahnalari)
    const main = preferredUri ? ranked.find((x) => x.voiceURI === preferredUri) ?? ranked[0] : ranked[0]
    return ranked.find((v) => v !== main && v.lang.toLowerCase().startsWith('en-us')) ?? ranked.find((v) => v !== main) ?? main
  }
  return ranked[0]
}

export function hasEnglishVoice(): boolean {
  return englishVoices().length > 0
}

export interface SpeakOptions {
  rate?: number
  voiceUri?: string | null
  alt?: boolean
  onEnd?: () => void
}

let speaking = 0

export function speak(text: string, opts: SpeakOptions = {}): boolean {
  if (!synth) return false
  try {
    synth.cancel()
    const u = new SpeechSynthesisUtterance(text)
    const v = chooseVoice(opts.voiceUri, opts.alt)
    if (v) {
      u.voice = v
      u.lang = v.lang
    } else {
      u.lang = 'en-US'
    }
    // Brauzerlarda 1.0 biroz tez eshitiladi; "normal" = 0.95, "sekin" = 0.7
    u.rate = (opts.rate ?? 1) >= 1 ? 0.95 : 0.7
    u.pitch = opts.alt ? 1.05 : 1
    const id = ++speaking
    u.onend = () => {
      if (id === speaking) opts.onEnd?.()
    }
    u.onerror = () => {
      if (id === speaking) opts.onEnd?.()
    }
    synth.speak(u)
    return true
  } catch {
    return false
  }
}

export function stopSpeaking(): void {
  speaking++
  synth?.cancel()
}

/** Bir nechta qatorni ketma-ket o'qish (sahna). */
export function speakSequence(lines: Array<{ text: string; alt?: boolean }>, opts: SpeakOptions & { onLine?: (i: number) => void } = {}): () => void {
  let cancelled = false
  const run = (i: number) => {
    if (cancelled || i >= lines.length) {
      if (!cancelled) opts.onEnd?.()
      return
    }
    opts.onLine?.(i)
    const line = lines[i] as { text: string; alt?: boolean }
    const ok = speak(line.text, { ...opts, alt: line.alt, onEnd: () => setTimeout(() => run(i + 1), 250) })
    if (!ok) opts.onEnd?.()
  }
  run(0)
  return () => {
    cancelled = true
    stopSpeaking()
  }
}
