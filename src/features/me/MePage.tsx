import { useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Settings, Snowflake } from 'lucide-react'
import { badgeStatuses } from '../../core/badges'
import { addDays, weekStart } from '../../core/dates'
import { streakMessage } from '../../core/streak'
import { TOPICS } from '../../content/meta'
import { TOPIC_IDS } from '../../content/types'
import { useContent } from '../../stores/content'
import { useDerived } from '../../stores/derived'
import { AudioButton } from '../../ui/AudioButton'
import { Card, SectionTitle } from '../../ui/Card'
import { cn } from '../../ui/cn'
import { LinkButton } from '../../ui/LinkButton'
import { Page, PageHeader } from '../../ui/Page'
import { ProgressBar, Ring } from '../../ui/Progress'
import { WeeklyChart } from '../../ui/WeeklyChart'
import { topicMastery } from '../learn/courseState'
import { Ru } from '../../ui/Ru'

export default function MePage() {
  const d = useDerived()
  const patterns = useContent((s) => s.patterns)
  useEffect(() => {
    void useContent.getState().ensurePatterns()
  }, [])
  const badges = badgeStatuses(d.stats)
  const earned = badges.filter((b) => b.earned).length

  // "Endi ayta olasiz": o'z gaplari + mashq qilingan andozalardan misollar
  const canSay = useMemo(() => {
    const own = d.sentences.slice(0, 6).map((s) => s.text)
    const fromPatterns = (patterns ?? []).filter((p) => d.cards[`p:${p.id}`]).flatMap((p) => p.examples.slice(0, 1).map((e) => e.ru))
    return Array.from(new Set([...own, ...fromPatterns])).slice(0, 12)
  }, [d.sentences, d.cards, patterns])

  // So'nggi 5 hafta faollik xaritasi
  const weeks = useMemo(() => {
    const start = addDays(weekStart(d.todayKey), -28)
    return Array.from({ length: 5 }, (_, w) => Array.from({ length: 7 }, (_, i) => addDays(start, w * 7 + i)))
  }, [d.todayKey])
  const frozen = new Set(d.streak.frozenDays)

  return (
    <Page>
      <PageHeader
        title="Men"
        subtitle="Yutuqlaringiz — faqat oldinga."
        actions={
          <LinkButton to="/settings" variant="secondary" size="sm" icon={<Settings />}>
            Sozlamalar
          </LinkButton>
        }
      />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-6 2xl:grid-cols-3">
        <Card className="card-grain p-5 sm:p-6">
          <div className="flex items-center gap-4">
            <Ring value={d.level.progress} size={88} stroke={9} tone="sun" label={`${d.level.level}-daraja`}>
              <span className="font-display text-3xl font-extrabold">{d.level.level}</span>
            </Ring>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-ink-3">{d.level.level}-daraja</p>
              <p className="font-display text-2xl font-extrabold leading-tight">{d.level.title}</p>
              <p className="mt-1 text-sm text-ink-2">
                Keyingi: <b>{d.level.nextTitle}</b> · {d.level.needed - d.level.intoLevel} XP qoldi
              </p>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-2 text-center">
            <MiniStat value={d.stats.totalXp} label="Jami XP" />
            <MiniStat value={d.stats.learnedWords} label="So‘z" />
            <MiniStat value={`~${d.coverage}%`} label="Qamrov" />
            <MiniStat value={d.stats.sentences} label="O‘z gapi" />
            <MiniStat value={d.stats.scenesDone} label="Sahna" />
            <MiniStat value={d.stats.lessonsDone} label="Dars" />
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <SectionTitle>Streak</SectionTitle>
          <div className="flex items-end gap-6">
            <div>
              <p className="font-display text-5xl font-extrabold tabular">{d.streak.current}</p>
              <p className="text-sm font-bold text-ink-3">kun ketma-ket</p>
            </div>
            <div className="pb-1 text-sm text-ink-2">
              <p>Eng uzun: <b className="text-ink">{d.streak.best}</b> kun</p>
              <p className="flex items-center gap-1">
                <Snowflake className="size-4 text-sky" aria-hidden /> Muzlatish: <b className="text-ink">{d.streak.freezes}</b>/2
              </p>
            </div>
          </div>
          <p className="mt-3 text-sm text-ink-2">{streakMessage(d.streak)}</p>
          <p className="mt-1 text-xs text-ink-3">Har 7 kunlik streak uchun 1 ta muzlatish (ko‘pi bilan 2). U bir kun o‘tkazib yuborilganda streakni avtomatik saqlaydi.</p>
          <div className="mt-4 grid grid-cols-7 gap-1.5" role="img" aria-label="So‘nggi 5 haftadagi faollik">
            {weeks.flat().map((day) => {
              const xp = d.days[day]?.xp ?? 0
              const future = day > d.todayKey
              return (
                <span
                  key={day}
                  title={`${day}: ${xp} XP`}
                  className={cn(
                    'aspect-square rounded-[6px]',
                    future ? 'bg-transparent' : frozen.has(day) ? 'bg-sky-soft ring-1 ring-sky/40' : xp >= 60 ? 'bg-brand' : xp >= 20 ? 'bg-brand/65' : xp > 0 ? 'bg-brand/35' : 'bg-surface-3',
                    day === d.todayKey && 'ring-2 ring-ink',
                  )}
                />
              )
            })}
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <SectionTitle>Haftalik faollik</SectionTitle>
          <WeeklyChart days={d.days} today={d.todayKey} />
        </Card>

        <Card className="p-5 sm:p-6 lg:col-span-2 2xl:col-span-3">
          <SectionTitle action={<span className="text-sm font-bold text-ink-3">{earned}/{badges.length}</span>}>Nishonlar</SectionTitle>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-8 2xl:grid-cols-11">
            {badges.map((b) => (
              <li key={b.id} className={cn('flex flex-col items-center gap-1 rounded-[16px] p-2 text-center', b.earned ? 'bg-sun-soft' : 'bg-surface-2')} title={b.description}>
                <span className={cn('text-3xl', !b.earned && 'opacity-35 grayscale')} aria-hidden>{b.emoji}</span>
                <span className={cn('text-xs font-bold leading-tight', b.earned ? 'text-ink' : 'text-ink-3')}>{b.title}</span>
                {!b.earned && <ProgressBar value={b.progress} label={`${b.title}: ${b.value}/${b.goal}`} className="mt-1 h-1.5 w-full" tone="sun" />}
                <span className="sr-only">{b.earned ? 'Olingan' : `${b.value}/${b.goal}`} — {b.description}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-5 sm:p-6 lg:col-span-1 2xl:col-span-2">
          <SectionTitle>Mavzular bo‘yicha</SectionTitle>
          <ul className="grid grid-cols-4 gap-3 sm:grid-cols-5">
            {TOPIC_IDS.map((id) => {
              const t = TOPICS[id]
              const m = topicMastery(d, id)
              return (
                <li key={id}>
                  <Link to={`/learn/topic/${id}`} className="flex flex-col items-center gap-1 rounded-[14px] p-1 text-center hover:bg-surface-2">
                    <Ring value={m.value} size={52} stroke={5} tone={t.hue} label={`${t.title}: ${Math.round(m.value * 100)}%`}>
                      <span className="text-xl" aria-hidden>{t.emoji}</span>
                    </Ring>
                    <span className="line-clamp-2 text-[0.6875rem] font-bold leading-tight text-ink-2">{t.title}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </Card>

        <Card className="p-5 sm:p-6">
          <SectionTitle>Endi ayta olasiz</SectionTitle>
          {canSay.length === 0 ? (
            <p className="text-ink-2">Birinchi gap andozasini o‘rgangach, bu yerda siz erkin ayta oladigan gaplar paydo bo‘ladi.</p>
          ) : (
            <ul className="space-y-2">
              {canSay.map((t) => (
                <li key={t} className="flex items-center gap-2 rounded-[14px] bg-surface-2 px-3 py-2">
                  <p className="min-w-0 flex-1 font-semibold" lang="ru"><Ru>{t}</Ru></p>
                  <AudioButton text={t} size="sm" />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </Page>
  )
}

function MiniStat({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="rounded-[14px] bg-surface/80 px-2 py-3">
      <p className="font-display text-xl font-extrabold tabular">{value}</p>
      <p className="text-xs font-semibold text-ink-3">{label}</p>
    </div>
  )
}
