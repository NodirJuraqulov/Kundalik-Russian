import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { SpeechRate } from '../services/speech'

export type Theme = 'system' | 'light' | 'dark'
export type DailyGoal = 3 | 10 | 25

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
}

export const useSettings = create<SettingsStore>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      set: (patch) => set(patch),
      reset: () => set(DEFAULT_SETTINGS),
    }),
    { name: 'ki-settings', version: 1 },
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
  }
}
