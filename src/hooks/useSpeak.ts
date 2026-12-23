import { useCallback, useEffect, useState } from 'react'
import { hasRussianVoice, speak, stopSpeaking, ttsSupported, waitForVoices } from '../services/speech'
import { useSettings } from '../stores/settings'

/** Talaffuz: sozlamalardagi tezlik va ovoz bilan. slow=true — 0.7x. */
export function useSpeak() {
  const rate = useSettings((s) => s.speechRate)
  const voiceUri = useSettings((s) => s.voiceUri)
  const gender = useSettings((s) => s.gender)
  const [speakingText, setSpeakingText] = useState<string | null>(null)

  const say = useCallback(
    (text: string, opts: { slow?: boolean; alt?: boolean } = {}) => {
      setSpeakingText(text)
      const ok = speak(text, { rate: opts.slow ? 0.7 : rate, voiceUri, gender, alt: opts.alt, onEnd: () => setSpeakingText(null) })
      if (!ok) setSpeakingText(null)
      return ok
    },
    [rate, voiceUri, gender],
  )

  useEffect(() => () => stopSpeaking(), [])
  return { say, speakingText, stop: stopSpeaking }
}

export type VoiceStatus = 'checking' | 'ok' | 'no-voice' | 'unsupported'

export function useVoiceStatus(): VoiceStatus {
  const [status, setStatus] = useState<VoiceStatus>(() => (ttsSupported() ? 'checking' : 'unsupported'))
  useEffect(() => {
    if (!ttsSupported()) return
    let alive = true
    void waitForVoices().then(() => alive && setStatus(hasRussianVoice() ? 'ok' : 'no-voice'))
    return () => {
      alive = false
    }
  }, [])
  return status
}
