import { useEffect } from 'react'
import { daySeed } from '../../core/dates'
import type { DailyPhrase, Fact, Word } from '../../content/types'
import { course, stagesForKeys, useContent } from '../../stores/content'
import { useDerived } from '../../stores/derived'

/** Kun iborasi, kun so'zi, qiziqarli fakt — kun bo'yicha barqaror tanlanadi. */
export function useDailyContent(): { phrase?: DailyPhrase; fact?: Fact; word?: Word } {
  const d = useDerived()
  const facts = useContent((s) => s.facts)
  const phrases = useContent((s) => s.phrases)
  const words = useContent((s) => s.words)

  useEffect(() => {
    void useContent.getState().ensureExtras()
    const cur = course.lessons.find((l) => !d.lessonsDone.has(l.n))?.n ?? 1
    void useContent.getState().ensureStages(stagesForKeys(d.learnedWordIds, cur).slice(0, 2))
  }, [d.learnedWordIds, d.lessonsDone])

  const seed = daySeed(d.todayKey)
  const phrase = phrases?.length ? phrases[seed % phrases.length] : undefined
  const fact = facts?.length ? facts[(seed * 7 + 3) % facts.length] : undefined
  // Kun so'zi: o'rganilganlardan biri (takrorlash uchun), bo'lmasa — birinchi bosqichdan
  const pool = d.learnedWordIds.length >= 10 ? d.learnedWordIds : Object.keys(words).filter((id) => course.wordStage[id] === 1)
  const sorted = [...pool].sort()
  const wid = sorted.length ? sorted[(seed * 13) % sorted.length] : undefined
  return { phrase, fact, word: wid ? words[wid] : undefined }
}
