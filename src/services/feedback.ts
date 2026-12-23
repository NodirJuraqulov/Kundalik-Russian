/** Ovoz effektlari (WebAudio sintez, fayl yo'q) va haptika. Sozlamalarga bog'liq. */
let ctx: AudioContext | null = null
let soundOn = false
let hapticsOn = true

export function configureFeedback(opts: { sound: boolean; haptics: boolean }) {
  soundOn = opts.sound
  hapticsOn = opts.haptics
}

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return null
  ctx ??= new AC()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.08) {
  const a = audio()
  if (!a) return
  const o = a.createOscillator()
  const g = a.createGain()
  o.type = type
  o.frequency.value = freq
  const t = a.currentTime + start
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(gain, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(a.destination)
  o.start(t)
  o.stop(t + dur + 0.02)
}

export type Cue = 'correct' | 'wrong' | 'tap' | 'complete' | 'levelup' | 'flip'

export function cue(kind: Cue) {
  if (hapticsOn && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    const pattern: Record<Cue, number | number[]> = {
      correct: 18,
      wrong: [30, 40, 30],
      tap: 8,
      flip: 10,
      complete: [20, 60, 20, 60, 40],
      levelup: [30, 50, 30, 50, 60],
    }
    try {
      navigator.vibrate(pattern[kind])
    } catch {
      /* ba'zi brauzerlar ruxsat bermaydi */
    }
  }
  if (!soundOn) return
  switch (kind) {
    case 'correct':
      tone(660, 0, 0.12, 'sine')
      tone(990, 0.08, 0.18, 'sine')
      break
    case 'wrong':
      tone(220, 0, 0.18, 'triangle', 0.06)
      break
    case 'tap':
    case 'flip':
      tone(520, 0, 0.05, 'sine', 0.04)
      break
    case 'complete':
      ;[523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.22))
      break
    case 'levelup':
      ;[392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.07, 0.25, 'triangle', 0.07))
      break
  }
}
