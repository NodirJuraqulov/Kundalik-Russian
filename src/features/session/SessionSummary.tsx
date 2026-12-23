import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Clock, Gift, Repeat, Target, Trophy, Zap } from 'lucide-react'
import { hashString } from '../../core/rng'
import { accuracy } from '../../core/session/runner'
import { MODE_INFO, type SessionMode, type SessionState } from '../../core/session/types'
import { useDerived } from '../../stores/derived'
import { useSession } from '../../stores/session'
import { toast } from '../../stores/ui'
import { AudioButton } from '../../ui/AudioButton'
import { Button } from '../../ui/Button'
import { Card } from '../../ui/Card'
import { ProgressBar } from '../../ui/Progress'
import type { FinishInfo } from './effects'
import { launchSession } from './launch'
import { Ru } from '../../ui/Ru'

function minutes(ms: number): string {
  const m = Math.max(1, Math.round(ms / 60000))
  return `${m} daq`
}

export function SessionSummary({ summary, finish }: { summary: SessionState; finish: FinishInfo | null; onFinishInfo: (f: FinishInfo | null) => void }) {
  const navigate = useNavigate()
  const d = useDerived()
  const [busy, setBusy] = useState(false)
  const acc = Math.round(accuracy(summary) * 100)
  const totalXp = summary.xp + (finish?.bonusXp ?? 0)
  const answered = new Set(summary.results.map((r) => r.stepId))
  const newWords = summary.steps.filter((s) => s.kind === 'flashcard' && s.fresh && answered.has(s.id)).length
  const reviewed = summary.steps.filter((s) => s.kind === 'flashcard' && !s.fresh && answered.has(s.id)).length
  const surprise = summary.mode !== 'bonus' && summary.mode !== 'boss' && hashString(summary.id) % 4 === 0
  const boss = summary.mode === 'boss'

  const again = async (mode: SessionMode, bonus = false) => {
    setBusy(true)
    try {
      const sameMode = mode === 'tezkor' || mode === 'tanaffus' || mode === 'uyda'
      await launchSession(sameMode && !bonus ? mode : 'bonus', { bonus })
    } catch {
      toast('Raund tayyorlab bo‘lmadi. Yana urinib ko‘ring.', 'error')
      setBusy(false)
    }
  }
  const home = () => {
    useSession.getState().clearSummary()
    navigate('/')
  }

  const emoji = boss ? (finish?.bossPassed ? '🏆' : '💪') : acc >= 90 ? '🌟' : acc >= 70 ? '🎉' : '👏'
  const title = boss ? (finish?.bossPassed ? 'Boss yengildi!' : 'Yaxshi urinish!') : acc >= 90 ? 'Ajoyib!' : acc >= 70 ? 'Barakalla!' : 'Zo‘r mehnat!'
  const subtitle = boss
    ? finish?.bossPassed
      ? `${finish.bossScore}/${finish.bossTotal} — mavzu toji sizniki.`
      : `${finish?.bossScore ?? 0}/${finish?.bossTotal ?? 0}. O‘tish uchun 80% kerak — so‘zlar takrorlashda mustahkamlanadi, keyin yana urinib ko‘ring.`
    : 'Har bir mashg‘ulot xotirangizni mustahkamlaydi.'

  return (
    <div className="min-h-dvh-full bg-bg bg-dots pt-safe">
      <main id="main" className="mx-auto w-full max-w-3xl px-4 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-8 sm:px-8 sm:pt-14">
        <div className="text-center">
          <div className="mx-auto grid size-28 animate-pop place-items-center rounded-full bg-sun-soft text-6xl shadow-md" aria-hidden>
            {emoji}
          </div>
          <h1 className="mt-5 text-4xl font-extrabold sm:text-5xl">{title}</h1>
          <p className="mx-auto mt-2 max-w-md text-[1.0625rem] text-ink-2">{subtitle}</p>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat icon={<Zap />} tone="text-sun" label="XP" value={`+${totalXp}`} />
          <Stat icon={<Target />} tone="text-leaf" label="Aniqlik" value={`${acc}%`} />
          <Stat icon={<Clock />} tone="text-sky" label="Vaqt" value={minutes(summary.activeMs)} />
          <Stat icon={<Trophy />} tone="text-brand" label={newWords ? 'Yangi so‘z' : 'Takrorlandi'} value={String(newWords || reviewed)} />
        </div>

        <Card className="mt-4 p-5">
          <div className="mb-2 flex items-center justify-between text-sm font-bold">
            <span>
              {d.level.level}-daraja · {d.level.title}
            </span>
            <span className="tabular text-ink-3">
              {d.level.intoLevel}/{d.level.needed} XP
            </span>
          </div>
          <ProgressBar value={d.level.progress} label="Daraja jarayoni" tone="sun" />
          <p className="mt-3 text-sm text-ink-2">
            🔥 Streak: <b className="text-ink">{d.streak.current} kun</b>
            {d.streak.freezes > 0 && <> · ❄️ {d.streak.freezes} ta muzlatish bor</>}
          </p>
        </Card>

        {summary.canSay.length > 0 && (
          <section className="mt-6">
            <h2 className="mb-3 text-xl font-extrabold">Endi siz shularni ayta olasiz</h2>
            <ul className="space-y-2">
              {summary.canSay.slice(-6).map((t) => (
                <li key={t} className="flex items-center gap-3 rounded-[16px] border border-line bg-surface px-4 py-3">
                  <span aria-hidden>💬</span>
                  <p className="min-w-0 flex-1 font-bold" lang="ru"><Ru>{t}</Ru></p>
                  <AudioButton text={t} size="sm" />
                </li>
              ))}
            </ul>
          </section>
        )}

        {surprise && (
          <div className="mt-6 flex flex-col items-center gap-3 rounded-[24px] border-2 border-dashed border-sun bg-sun-soft p-5 text-center sm:flex-row sm:text-left">
            <Gift className="size-10 shrink-0 text-sun-ink" aria-hidden />
            <div className="flex-1">
              <p className="font-display text-lg font-extrabold text-sun-ink">Kutilmagan sovg‘a!</p>
              <p className="text-ink-2">2 daqiqalik bonus raund — har bir to‘g‘ri javob uchun ikki baravar XP.</p>
            </div>
            <Button variant="primary" disabled={busy} onClick={() => void again('bonus', true)}>
              Bonusni olish
            </Button>
          </div>
        )}

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <Button size="lg" variant="secondary" icon={<Repeat />} disabled={busy} onClick={() => void again(summary.mode)}>
            Yana bir raund {summary.mode === 'tezkor' || summary.mode === 'tanaffus' || summary.mode === 'uyda' ? `(${MODE_INFO[summary.mode].title})` : ''}
          </Button>
          <Button size="lg" onClick={home}>
            Bosh sahifaga
          </Button>
        </div>
      </main>
    </div>
  )
}

function Stat({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: string; tone: string }) {
  return (
    <Card className="flex flex-col items-center gap-1 p-4 text-center">
      <span className={`[&>svg]:size-6 ${tone}`} aria-hidden>
        {icon}
      </span>
      <span className="font-display text-2xl font-extrabold tabular">{value}</span>
      <span className="text-sm font-semibold text-ink-3">{label}</span>
    </Card>
  )
}
