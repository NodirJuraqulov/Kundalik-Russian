import { recognitionSupported } from './recognition'
import { recorderSupported } from './recorder'

/** Gapirish mashqi rejimi: nutqni tanish → yozib olish → o'zi baholash. */
export type SpeakMode = 'recognize' | 'record' | 'self'

export function detectSpeakMode(): SpeakMode {
  if (recognitionSupported()) return 'recognize'
  if (recorderSupported()) return 'record'
  return 'self'
}
