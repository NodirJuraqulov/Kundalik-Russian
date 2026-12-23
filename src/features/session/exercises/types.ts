import type { Grade } from '../../../core/srs'
import type { Step } from '../../../core/session/types'

export interface Feedback {
  correct: boolean | null
  /** To'g'ri javob (inglizcha). */
  answer?: string
  /** Tarjimasi yoki izoh. */
  uz?: string
  note?: string
  /** Bosilganda o'qiladigan matn. */
  audio?: string
  /** "Deyarli to'g'ri" — imlo xatosi. */
  almost?: boolean
}

export interface Submission {
  correct: boolean | null
  grade?: Grade
  /** "Buni bilaman" — tezkor yo'l. */
  known?: boolean
  /** false — darhol keyingi qadamga o'tadi. */
  feedback?: Feedback | false
  canSay?: string
  spoken?: boolean
  /** Bonus XP (masalan, o'z gapi uchun). */
  extraXp?: number
  /** "Mening gaplarim"ga saqlash. */
  save?: { text: string; patternId?: string }
  /** Andoza kartasiga baho (produce). */
  patternGrade?: Grade
  /** Sahna natijasi. */
  scene?: { score: number; total: number }
}

export interface ExerciseProps<S extends Step = Step> {
  step: S
  submit: (s: Submission) => void
  /** Javob berilgan — boshqa bosish qabul qilinmaydi. */
  locked: boolean
}
