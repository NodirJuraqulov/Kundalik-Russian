import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { Crown, Sparkles, Swords } from 'lucide-react'
import { TOPICS } from '../../content/meta'
import { TOPIC_IDS, type TopicId } from '../../content/types'
import { BOSS_PASS } from '../../core/session/build'
import { stripStress } from '../../core/text'
import { cardStage, isLearned, type CardStage } from '../../core/srs'
import { useRu } from '../../hooks/useRu'
import { course, useContent } from '../../stores/content'
import { useDerived } from '../../stores/derived'
import { knowWord } from '../../stores/progress'
import { toast } from '../../stores/ui'
import { AudioButton } from '../../ui/AudioButton'
import { Button } from '../../ui/Button'
import { Card } from '../../ui/Card'
import { cn } from '../../ui/cn'
import { Page, PageHeader } from '../../ui/Page'
import { Ring } from '../../ui/Progress'
import { Segmented } from '../../ui/Switch'
import { useStart } from '../session/useStart'
import { STAGE_DOT, topicMastery } from './courseState'
import { Ru } from '../../ui/Ru'

const BOSS_MIN = 10
type Filter = 'all' | CardStage

export default function TopicPage() {
  const { topic } = useParams()
  if (!topic || !(TOPIC_IDS as readonly string[]).includes(topic)) return <Navigate to="/learn" replace />
  return <TopicView topic={topic as TopicId} />
}

function TopicView({ topic }: { topic: TopicId }) {
  const d = useDerived()
  const words = useContent((s) => s.words)
  const { start, busy } = useStart()
  const ru = useRu()
  const [filter, setFilter] = useState<Filter>('all')
  const t = TOPICS[topic]
  const m = topicMastery(d, topic)
  const ids = course.topicWords[topic] ?? []
  const learned = ids.filter((id) => isLearned(d.cards[`w:${id}`])).length
  const boss = d.bosses[topic]

  useEffect(() => {
    void useContent.getState().ensureAllWords()
  }, [])

  const shown = ids.filter((id) => filter === 'all' || cardStage(d.cards[`w:${id}`]) === filter)

  return (
    <Page width="narrow">
      <PageHeader back="/learn" eyebrow="Mavzu" title={`${t.emoji} ${t.title}`} subtitle={`${m.total} ta so‘z · ${m.learned} tasi o‘rganilgan`} />
      <div className="grid gap-4 sm:grid-cols-[auto_1fr]">
        <Card className="flex items-center justify-center p-5">
          <Ring value={m.value} size={120} stroke={11} tone={t.hue} label={`O‘zlashtirish ${Math.round(m.value * 100)}%`}>
            <span className="text-center">
              <span className="block font-display text-3xl font-extrabold tabular">{Math.round(m.value * 100)}%</span>
              <span className="text-xs font-bold text-ink-3">o‘zlashtirildi</span>
            </span>
          </Ring>
        </Card>
        <Card className="flex flex-col justify-center gap-3 p-5">
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-[14px] bg-plum-soft text-plum-ink">{boss?.passed ? <Crown aria-hidden /> : <Swords aria-hidden />}</span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg font-extrabold">Boss quiz</p>
              <p className="text-sm text-ink-2">
                12 ta aralash savol, o‘tish uchun {Math.round(BOSS_PASS * 100)}%.
                {boss && ` Eng yaxshi natija: ${boss.best}/${boss.total}.`}
              </p>
            </div>
          </div>
          {learned >= BOSS_MIN ? (
            <Button variant={boss?.passed ? 'secondary' : 'primary'} disabled={!!busy} onClick={() => void start('boss', { topic })} icon={<Swords />}>
              {boss?.passed ? 'Yana sinab ko‘rish' : 'Bossga qarshi chiqish'}
            </Button>
          ) : (
            <p className="rounded-[14px] bg-surface-2 p-3 text-sm font-semibold text-ink-2">
              Boss ochilishi uchun bu mavzudan kamida {BOSS_MIN} ta so‘z o‘rganing ({learned}/{BOSS_MIN}).
            </p>
          )}
        </Card>
      </div>

      <div className="mb-3 mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold">So‘zlar</h2>
        <div className="w-full sm:w-auto sm:min-w-[26rem]">
          <Segmented
            label="Filtr"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'Hammasi' },
              { value: 'new', label: 'Yangi' },
              { value: 'learning', label: 'O‘rganilmoqda' },
              { value: 'mastered', label: 'Mustahkam' },
            ]}
          />
        </div>
      </div>
      <ul className="divide-y divide-line overflow-hidden rounded-[20px] border border-line bg-surface">
        {shown.length === 0 && <li className="p-6 text-center text-ink-3">Bu filtrda so‘z yo‘q.</li>}
        {shown.map((id) => {
          const w = words[id]
          const card = d.cards[`w:${id}`]
          const st = cardStage(card)
          return (
            <li key={id} className="flex min-h-16 items-center gap-3 px-4 py-2">
              <span className={cn('size-2.5 shrink-0 rounded-full', STAGE_DOT[st])} aria-hidden />
              {w ? (
                <>
                  <span className="text-2xl" aria-hidden>{w.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold" lang="ru"><Ru>{w.ru}</Ru></p>
                    <p className="truncate text-sm text-ink-2">{w.uz}</p>
                  </div>
                  {!card && (
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Sparkles />}
                      onClick={() => {
                        knowWord(id)
                        toast(`“${stripStress(ru(w.ru))}” — bilasiz! 3 hafta ichida bir marta tekshiramiz.`, 'success')
                      }}
                    >
                      <span className="hidden sm:inline">Bilaman</span>
                      <span className="sr-only sm:hidden">Bilaman: {stripStress(ru(w.ru))}</span>
                    </Button>
                  )}
                  <AudioButton text={w.ru} size="sm" />
                </>
              ) : (
                <span className="h-5 flex-1 animate-pulse rounded bg-surface-2" />
              )}
            </li>
          )
        })}
      </ul>
    </Page>
  )
}
