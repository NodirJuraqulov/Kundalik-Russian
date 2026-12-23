import type { SessionState, Step } from '../../core/session/types'
import { BOSS_PASS } from '../../core/session/build'
import { XP } from '../../core/xp'
import { cue } from '../../services/feedback'
import {
  addActivity,
  completeBoss,
  completeLesson,
  completeScene,
  getCard,
  gradeWord,
  knowWord,
  nudgeWord,
  practicePattern,
  saveSentence,
} from '../../stores/progress'
import { burstConfetti } from '../../stores/ui'
import type { Submission } from './exercises/types'

/** Qadam natijasini progressga yozadi va olingan XP'ni qaytaradi. Sof domen qoidalari core/ da; bu — yon ta'sirlar. */
export function applySubmission(step: Step, sub: Submission, session: SessionState): number {
  let xp = 0
  const right = sub.correct === true
  switch (step.kind) {
    case 'flashcard': {
      const isNew = !getCard(`w:${step.wordId}`)
      if (sub.known) knowWord(step.wordId)
      else gradeWord(step.wordId, sub.grade ?? 2)
      xp = isNew ? XP.newWord : right ? XP.reviewCorrect : XP.reviewWrong
      break
    }
    case 'mc':
    case 'listening':
    case 'type':
      nudgeWord(step.wordId, right)
      xp = right ? XP.exerciseCorrect : XP.exerciseTry
      break
    case 'gap':
    case 'order':
    case 'uz-en':
      if (step.wordId) nudgeWord(step.wordId, right)
      xp = right ? XP.exerciseCorrect : XP.exerciseTry
      break
    case 'en-uz':
    case 'dialogue':
      xp = right ? XP.exerciseCorrect : XP.exerciseTry
      break
    case 'match':
      xp = XP.exerciseCorrect + step.wordIds.length
      break
    case 'pattern':
      if (!getCard(`p:${step.patternId}`)) practicePattern(step.patternId, 2)
      xp = 2
      break
    case 'produce':
      if (sub.canSay) {
        practicePattern(step.patternId, sub.patternGrade ?? 2)
        xp = XP.ownSentence
      }
      break
    case 'speak':
      if (sub.spoken) {
        addActivity({ spoken: 1 })
        xp = XP.spoken
      }
      break
    case 'scene':
      if (sub.scene) {
        completeScene(step.sceneId, sub.scene.score, sub.scene.total)
        xp = XP.sceneDone + sub.scene.score * 2
      }
      break
  }
  if (sub.save) saveSentence({ text: sub.save.text, patternId: sub.save.patternId })
  xp += sub.extraXp ?? 0
  if (session.bonus) xp *= XP.bonusMultiplier
  addActivity({ xp, answered: sub.correct === null ? 0 : 1, correct: right ? 1 : 0 })
  return xp
}

export interface FinishInfo {
  bonusXp: number
  bossPassed?: boolean
  bossScore?: number
  bossTotal?: number
}

export function bossScore(s: SessionState): { score: number; total: number } {
  const total = s.steps.filter((st) => !st.id.endsWith('~r')).length
  const firstTry = s.results.filter((r) => !r.stepId.endsWith('~r'))
  return { score: firstTry.filter((r) => r.correct).length, total }
}

/** Sessiya tugaganda: kunlik statistika, dars/boss natijasi, tabrik. */
export function finishSession(s: SessionState): FinishInfo {
  let bonusXp = XP.sessionDone * (s.bonus ? XP.bonusMultiplier : 1)
  const info: FinishInfo = { bonusXp }
  if (s.mode === 'lesson' && s.target) completeLesson(Number(s.target))
  if (s.mode === 'boss' && s.target) {
    const { score, total } = bossScore(s)
    const passed = total > 0 && score / total >= BOSS_PASS
    completeBoss(s.target, score, total, passed)
    if (passed) bonusXp += XP.bossPassed
    Object.assign(info, { bossPassed: passed, bossScore: score, bossTotal: total })
  }
  info.bonusXp = bonusXp
  addActivity({ sessions: 1, xp: bonusXp, ms: s.activeMs })
  cue('complete')
  burstConfetti()
  return info
}
