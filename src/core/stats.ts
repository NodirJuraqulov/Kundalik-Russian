export interface ProgressStats {
  learnedWords: number
  masteredWords: number
  patternsPracticed: number
  sentences: number
  scenesDone: number
  bossesPassed: number
  spoken: number
  sessions: number
  streakBest: number
  totalDays: number
  lessonsDone: number
  challengesDone: number
  totalXp: number
}

export const EMPTY_STATS: ProgressStats = {
  learnedWords: 0,
  masteredWords: 0,
  patternsPracticed: 0,
  sentences: 0,
  scenesDone: 0,
  bossesPassed: 0,
  spoken: 0,
  sessions: 0,
  streakBest: 0,
  totalDays: 0,
  lessonsDone: 0,
  challengesDone: 0,
  totalXp: 0,
}
