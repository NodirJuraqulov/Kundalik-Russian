import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Flame, Play, Snowflake, Sparkles } from 'lucide-react'
import { challengeForWeek, challengeProgress } from '../../core/challenge'
import { MODE_INFO, type SessionMode } from '../../core/session/types'
import { streakMessage } from '../../core/streak'
import { progress } from '../../core/session/runner'
import { TOPICS } from '../../content/meta'
import { useDerived } from '../../stores/derived'
import { useSession } from '../../stores/session'
import { useSettings, type DailyGoal, type SpeakerGenderSetting } from '../../stores/settings'
import { AudioButton } from '../../ui/AudioButton'
import { Button } from '../../ui/Button'
import { Card, Pill, SectionTitle } from '../../ui/Card'
import { cn } from '../../ui/cn'
import { Page } from '../../ui/Page'
import { ProgressBar, Ring } from '../../ui/Progress'
import { Segmented } from '../../ui/Switch'
import { Sheet } from '../../ui/Sheet'
import { WeeklyChart } from '../../ui/WeeklyChart'
import { currentLessonState } from '../learn/courseState'
import { suggestedMode } from '../session/launch'
import { useStart } from '../session/useStart'
import { useDailyContent } from './useDailyContent'
import { Ru } from '../../ui/Ru'

const GREETING = (h: number) => (h < 5 ? 'Xayrli tun' : h < 11 ? 'Xayrli tong' : h < 17 ? 'Xayrli kun' : 'Xayrli kech')

const MODES: Array<{ mode: Extract<SessionMode, 'tezkor' | 'tanaffus' | 'uyda'>; text: string; tone: string }> = [
  { mode: 'tezkor', text: 'Navbatdagi takrorlash va kichik o‘yin', tone: 'bg-sky-soft text-sky-ink' },
  { mode: 'tanaffus', text: 'Takrorlash, 5 yangi so‘z, gap andozasi', tone: 'bg-leaf-soft text-leaf-ink' },
  { mode: 'uyda', text: 'To‘liq dars: gapirish, kino sahnasi, dialog', tone: 'bg-plum-soft text-plum-ink' },
]

export default function TodayPage() {
  const d = useDerived()
  const navigate = useNavigate()
  const active = useSession((s) => s.active)
  const goal = useSettings((s) => s.dailyGoal)
  const onboarded = useSettings((s) => s.onboarded)
  const { start, busy } = useStart()
  const daily = useDailyContent()
  const [suggested] = useState(() => suggestedMode())
  const lesson = currentLessonState(d)
  const minutesToday = Math.round(d.today.ms / 60000)
  const goalPct = Math.min(1, d.today.ms / (goal * 60000))
  const challenge = challengeForWeek(d.todayKey)
  const chValue = challengeProgress(challenge, d.days, d.todayKey)
  const h = new Date().getHours()

  return (
    <Page>
      <header className="mb-6 flex items-start justify-between gap-4 sm:mb-8">
        <div>
          <p className="text-sm font-bold text-ink-3 sm:text-base">{GREETING(h)} 👋</p>
          <h1 className="mt-1 text-[2rem] font-extrabold leading-tight sm:text-[2.5rem]">Bugun nima qilamiz?</h1>
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8 2xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-5">
          {active && (
            <Card className="flex items-center gap-4 border-brand/30 bg-brand-soft/60 p-4 sm:p-5">
              <Ring value={progress(active)} size={56} tone="brand">
                <span className="text-xl" aria-hidden>{MODE_INFO[active.mode].emoji}</span>
              </Ring>
              <div className="min-w-0 flex-1">
                <p className="font-extrabold">Tugallanmagan mashg‘ulot</p>
                <p className="truncate text-sm text-ink-2">{active.title} · {Math.round(progress(active) * 100)}%</p>
              </div>
              <Button onClick={() => navigate('/session')} icon={<Play />}>
                Davom
              </Button>
            </Card>
          )}

          <section aria-labelledby="modes-title">
            <h2 id="modes-title" className="sr-only">Mashg‘ulot turini tanlang</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {MODES.map(({ mode, text, tone }) => {
                const info = MODE_INFO[mode]
                const rec = mode === suggested
                return (
                  <button
                    key={mode}
                    type="button"
                    data-testid={`mode-${mode}`}
                    disabled={!!busy}
                    onClick={() => void start(mode)}
                    className={cn(
                      'group relative flex items-center gap-4 rounded-[22px] border-2 bg-surface p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 sm:flex-col sm:items-start sm:p-5',
                      rec ? 'border-brand shadow-[0_4px_0_0_var(--brand-edge)]' : 'border-line',
                    )}
                  >
                    {rec && <span className="absolute -top-3 right-4 rounded-full bg-sun px-2.5 py-0.5 text-xs font-extrabold text-[#2a1400]">Hozir uchun</span>}
                    <span className={cn('grid size-14 shrink-0 place-items-center rounded-[16px] text-3xl', tone)} aria-hidden>
                      {info.emoji}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-baseline gap-x-2">
                        <span className="font-display text-xl font-extrabold">{info.title}</span>
                        <span className="whitespace-nowrap text-sm font-bold text-ink-3">{info.minutes}</span>
                      </span>
                      <span className="mt-0.5 block text-[0.9375rem] leading-snug text-ink-2">{text}</span>
                    </span>
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-surface-2 text-ink-2 transition-colors group-hover:bg-brand group-hover:text-on-brand sm:hidden" aria-hidden>
                      {busy === mode ? '…' : <ArrowRight className="size-5" />}
                    </span>
                  </button>
                )
              })}
            </div>
          </section>

          <Card className="flex items-center gap-4 p-4 sm:p-5">
            <span className="grid size-14 shrink-0 place-items-center rounded-[16px] bg-sun-soft text-3xl" aria-hidden>
              {lesson.lesson.emoji}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-ink-3">Navbatdagi dars · {lesson.lesson.n}/100</p>
              <p className="line-clamp-2 font-display text-lg font-extrabold leading-snug">{lesson.lesson.title}</p>
              <p className="truncate text-sm text-ink-2">{TOPICS[lesson.lesson.topic].title}</p>
            </div>
            <Button variant="soft" disabled={!!busy} onClick={() => void start('lesson', { lessonN: lesson.lesson.n })}>
              Boshlash
            </Button>
          </Card>

          {daily.phrase && (
            <Card className="card-grain overflow-hidden p-5 sm:p-6">
              <div className="mb-3 flex items-center justify-between">
                <Pill tone="brand"><Sparkles className="size-3.5" aria-hidden /> Kun iborasi</Pill>
                <AudioButton text={daily.phrase.ru} withSlow size="sm" />
              </div>
              <p className="font-display text-[1.75rem] font-extrabold leading-tight sm:text-[2rem]" lang="ru"><Ru>{daily.phrase.ru}</Ru></p>
              <p className="mt-1 text-lg font-bold text-brand-ink">{daily.phrase.uz}</p>
              <div className="mt-4 rounded-[16px] bg-surface/80 p-4">
                <p className="font-semibold" lang="ru"><Ru>{daily.phrase.example}</Ru></p>
                <p className="text-ink-2">{daily.phrase.exampleUz}</p>
              </div>
            </Card>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            {daily.word && (
              <Card className="p-5">
                <SectionTitle action={<AudioButton text={daily.word.ru} size="sm" />}>Kun so‘zi</SectionTitle>
                <div className="flex items-center gap-3">
                  <span className="text-4xl" aria-hidden>{daily.word.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xl font-extrabold [overflow-wrap:anywhere]" lang="ru"><Ru>{daily.word.ru}</Ru></p>
                    <p className="text-ink-2">{daily.word.uz}</p>
                  </div>
                </div>
                <p className="mt-3 text-[0.9375rem] font-semibold" lang="ru"><Ru>{daily.word.exampleRu}</Ru></p>
                <p className="text-sm text-ink-2">{daily.word.exampleUz}</p>
              </Card>
            )}
            {daily.fact && (
              <Card className="p-5">
                <SectionTitle>Bilasizmi?</SectionTitle>
                <p className="text-3xl" aria-hidden>{daily.fact.emoji}</p>
                <p className="mt-2 leading-relaxed text-ink">{daily.fact.text}</p>
              </Card>
            )}
          </div>
        </div>

        <aside className="flex min-w-0 flex-col gap-5" aria-label="Bugungi natijalar">
          <Card className="p-5">
            <div className="flex items-center gap-4">
              <Ring value={goalPct} size={84} stroke={9} tone={goalPct >= 1 ? 'leaf' : 'brand'} label={`Kunlik maqsad: ${minutesToday} / ${goal} daqiqa`}>
                <span className="text-center leading-none">
                  <span className="block font-display text-xl font-extrabold tabular">{minutesToday}</span>
                  <span className="text-[0.6875rem] font-bold text-ink-3">/{goal} daq</span>
                </span>
              </Ring>
              <div className="min-w-0 flex-1">
                <p className="font-extrabold">{goalPct >= 1 ? 'Bugungi maqsad bajarildi! 🎉' : 'Kunlik maqsad'}</p>
                <p className="text-sm text-ink-2">
                  Bugun: <b className="text-ink">{d.today.xp} XP</b> · {d.today.newWords} yangi · {d.today.reviews} takror
                </p>
              </div>
            </div>
            <div className="mt-4 flex items-start gap-3 rounded-[16px] bg-surface-2 p-3">
              <Flame className={cn('mt-0.5 size-6 shrink-0', d.streak.status === 'done-today' ? 'text-sun' : 'text-ink-3')} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="font-extrabold">{d.streak.current} kunlik streak</p>
                <p className="text-sm text-ink-2">{streakMessage(d.streak)}</p>
              </div>
              {d.streak.freezes > 0 && (
                <span className="flex items-center gap-1 rounded-full bg-sky-soft px-2 py-1 text-sm font-bold text-sky-ink" title="Muzlatish: bir kun o‘tkazib yuborsangiz streak saqlanadi">
                  <Snowflake className="size-4" aria-hidden /> {d.streak.freezes}
                </span>
              )}
            </div>
          </Card>

          <Card className="p-5">
            <SectionTitle>Haftalik vazifa</SectionTitle>
            <div className="flex items-center gap-3">
              <span className="text-3xl" aria-hidden>{challenge.emoji}</span>
              <p className="flex-1 font-bold leading-snug">{challenge.title}</p>
            </div>
            <ProgressBar className="mt-4" value={chValue / challenge.goal} label="Haftalik vazifa jarayoni" tone={chValue >= challenge.goal ? 'leaf' : 'sun'} />
            <p className="mt-2 text-sm font-semibold text-ink-3">
              {Math.min(chValue, challenge.goal)} / {challenge.goal} {chValue >= challenge.goal && '· bajarildi ✓'}
            </p>
          </Card>

          <Card className="p-5">
            <SectionTitle action={<Link to="/me" className="-my-2 inline-flex min-h-11 items-center px-1 text-sm font-bold text-brand-ink hover:underline">Batafsil</Link>}>Bu hafta</SectionTitle>
            <WeeklyChart days={d.days} today={d.todayKey} />
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-ink-3">Kundalik nutqni tushunish</p>
                <p className="font-display text-3xl font-extrabold tabular">~{d.coverage}%</p>
              </div>
              <Ring value={d.coverage / 100} size={64} tone="leaf">
                <span className="text-lg" aria-hidden>🗣️</span>
              </Ring>
            </div>
            <p className="mt-2 text-sm text-ink-2">O‘rganilgan {d.stats.learnedWords} so‘z oddiy suhbatdagi so‘zlarning taxminan shuncha qismini qoplaydi. Bu — taxminan: rus tilida so‘z shakllari ko‘p.</p>
          </Card>
        </aside>
      </div>

      <Onboarding open={!onboarded} />
    </Page>
  )
}

function Onboarding({ open }: { open: boolean }) {
  const set = useSettings((s) => s.set)
  const [goal, setGoal] = useState<DailyGoal>(10)
  const [gender, setGender] = useState<SpeakerGenderSetting>('m')
  const finish = () => set({ onboarded: true, dailyGoal: goal, gender })
  return (
    <Sheet
      open={open}
      onClose={finish}
      title="Xush kelibsiz!"
      footer={
        <Button block size="lg" onClick={finish}>
          Boshladik
        </Button>
      }
    >
      <div className="space-y-4">
        <p className="text-ink-2">
          Ruschani tushunasiz, lekin gapirishga so‘z topilmaydimi? Bu ilova <b className="text-ink">kundalik hayot</b> uchun: eng kerakli 1000 so‘z, tayyor gap andozalari, ovoz chiqarib gapirish va filmlardagi kabi suhbatlar.
        </p>
        <ul className="space-y-2 text-[0.9375rem]">
          <li>⚡ <b>Tezkor</b> — 3–5 daqiqa, navbatda yoki choy ustida</li>
          <li>☕ <b>Tanaffus</b> — 10–15 daqiqa, yangi so‘zlar va gaplar</li>
          <li>🛋️ <b>Uyda</b> — 25–30 daqiqa, gapirish va kino sahnasi</li>
        </ul>
        <div>
          <p className="mb-2 font-bold">O‘zingiz haqingizda gapirganda: «Я был» yoki «Я была»?</p>
          <Segmented<SpeakerGenderSetting>
            label="Я был yoki Я была"
            value={gender}
            onChange={setGender}
            options={[
              { value: 'm', label: 'Я был' },
              { value: 'f', label: 'Я была' },
            ]}
          />
        </div>
        <div>
          <p className="mb-2 font-bold">Kuniga qancha vaqt ajratasiz?</p>
          <Segmented
            label="Kunlik maqsad"
            value={goal}
            onChange={setGoal}
            options={[
              { value: 3, label: '3 daq' },
              { value: 10, label: '10 daq' },
              { value: 25, label: '25 daq' },
            ]}
          />
          <p className="mt-2 text-sm text-ink-3">Istalgan vaqtda sozlamalarda o‘zgartirasiz. Hech qanday jazo yo‘q — faqat rag‘bat.</p>
        </div>
      </div>
    </Sheet>
  )
}
