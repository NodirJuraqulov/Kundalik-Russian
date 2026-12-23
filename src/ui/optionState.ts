export type OptionState = 'idle' | 'selected' | 'correct' | 'wrong' | 'dim'

export function optionState(i: number, picked: number | null, answer: number): OptionState {
  if (picked === null) return 'idle'
  if (i === answer) return 'correct'
  if (i === picked) return 'wrong'
  return 'dim'
}
