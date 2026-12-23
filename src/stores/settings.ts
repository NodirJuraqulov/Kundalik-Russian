import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { SpeechRate } from '../services/speech'

export type Theme = 'system' | 'light' | 'dark'
export type DailyGoal = 3 | 10 | 25

export type SpeakerGenderSetting = 'm' | 'f'

export interface Settings {
  theme: Theme
  sound: boolean
  haptics: boolean
  speechRate: SpeechRate
  voiceUri: string | null
  dailyGoal: DailyGoal
  reminder: boolean
  showShortcuts: boolean
  onboarded: boolean
  /** O'zi haqida gapirganda: Я был (m) yoki Я была (f). */
  gender: SpeakerGenderSetting
  stressMarks: boolean
  cyrKeyboard: boolean
}

interface SettingsStore extends Settings {
  set: (patch: Partial<Settings>) => void
  reset: () => void
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  sound: false,
  haptics: true,
  speechRate: 1,
  voiceUri: null,
  dailyGoal: 10,
  reminder: false,
  showShortcuts: true,
  onboarded: false,
  gender: 'm',
  stressMarks: true,
  cyrKeyboard: true,
}

export const useSettings = create<SettingsStore>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      set: (patch) => set(patch),
      reset: () => set(DEFAULT_SETTINGS),
    }),
    { name: 'kr-settings', version: 1 },
  ),
)

export function settingsSnapshot(): Settings {
  const s = useSettings.getState()
  return {
    theme: s.theme,
    sound: s.sound,
    haptics: s.haptics,
    speechRate: s.speechRate,
    voiceUri: s.voiceUri,
    dailyGoal: s.dailyGoal,
    reminder: s.reminder,
    showShortcuts: s.showShortcuts,
    onboarded: s.onboarded,
    gender: s.gender,
    stressMarks: s.stressMarks,
    cyrKeyboard: s.cyrKeyboard,
  }
}
