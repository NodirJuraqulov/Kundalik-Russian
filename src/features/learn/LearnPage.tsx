import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Check, ChevronRight } from 'lucide-react'
import { STAGES, TOPICS } from '../../content/meta'
import { TOPIC_IDS, type StageId } from '../../content/types'
import { useIsTabletUp } from '../../hooks/useMediaQuery'
import { course } from '../../stores/content'
import { useDerived } from '../../stores/derived'
import { Card } from '../../ui/Card'
import { cn } from '../../ui/cn'
import { Page, PageHeader } from '../../ui/Page'
import { Ring } from '../../ui/Progress'
import { Segmented } from '../../ui/Switch'
import { Sheet } from '../../ui/Sheet'
import { lessonStates, topicMastery, type LessonState } from './courseState'
import { LessonDetail } from './LessonDetail'

type View = 'lessons' | 'topics'

export default function LearnPage() {
  const d = useDerived()
  const params = useParams()
  const navigate = useNavigate()
  const wide = useIsTabletUp()
  const states = useMemo(() => lessonStates(d), [d])
  const current = states.find((s) => s.status === 'current') ?? states[0]
  const selectedN = params.n ? Number(params.n) : undefined
  const selected = selectedN ? course.lessons.find((l) => l.n === selectedN) : undefined
  const [view, setView] = useState<View>('lessons')
  const [stage, setStage] = useState<StageId>(() => (selected?.stage ?? current?.lesson.stage ?? 1) as StageId)

  useEffect(() => {
    if (selected) setStage(selected.stage)
  }, [selected])

  // Planshet/desktopda: tanlanmagan bo'lsa — joriy darsni o'ng panelda ko'rsatamiz
  const detail = selected ?? (wide ? current?.lesson : undefined)
  const doneCount = d.lessonsDone.size
  const stageInfo = STAGES[stage - 1]
  const list = states.filter((s) => s.lesson.stage === stage)

  return (
    <Page>
      <PageHeader title="O‘rganish" subtitle={`100 ta darsdan ${doneCount} tasi tugatilgan. Istalgan darsni ochishingiz mumkin — tartib faqat tavsiya.`} />
      <div className="mb-5 max-w-md">
        <Segmented
          label="Ko‘rinish"
          value={view}
          onChange={setView}
          options={[
            { value: 'lessons', label: 'Darslar' },
            { value: 'topics', label: 'Mavzular' },
          ]}
        />
      </div>

      {view === 'topics' ? (
        <TopicGrid />
      ) : (
        <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-8">
          <div className="min-w-0">
            <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="tablist" aria-label="Bosqichlar">
              {STAGES.map((s) => {
                const total = s.to - s.from + 1
                const done = states.filter((x) => x.lesson.stage === s.id && x.status === 'done').length
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={stage === s.id}
                    onClick={() => setStage(s.id)}
                    className={cn(
                      'flex min-h-12 shrink-0 items-center gap-2 rounded-full border-2 px-4 text-[0.9375rem] font-bold transition-colors',
                      stage === s.id ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line bg-surface text-ink-2 hover:bg-surface-2',
                    )}
                  >
                    <span aria-hidden>{s.emoji}</span> {s.title}
                    <span className="text-xs tabular opacity-70">
                      {done}/{total}
                    </span>
                  </button>
                )
              })}
            </div>
            {stageInfo && <p className="mb-4 text-ink-2">{stageInfo.subtitle}</p>}
            <ol className="space-y-2" aria-label={`${stageInfo?.title} bosqichi darslari`}>
              {list.map((s) => (
                <LessonRow key={s.lesson.n} state={s} active={detail?.n === s.lesson.n} onOpen={() => navigate(`/learn/lesson/${s.lesson.n}`, { replace: !!selected })} />
              ))}
            </ol>
          </div>
          {wide && detail && (
            <aside className="hidden min-w-0 sm:block" aria-label="Dars tafsilotlari">
              <Card className="sticky top-6 max-h-[calc(100dvh-3rem)] overflow-y-auto p-5 lg:p-6">
                <LessonDetail key={detail.n} lesson={detail} />
              </Card>
            </aside>
          )}
        </div>
      )}

      {!wide && (
        <Sheet open={!!selected} onClose={() => navigate('/learn', { replace: true })} title={selected ? `${selected.n}-dars` : ''} size="lg">
          {selected && <LessonDetail lesson={selected} />}
        </Sheet>
      )}
    </Page>
  )
}

function LessonRow({ state, active, onOpen }: { state: LessonState; active: boolean; onOpen: () => void }) {
  const { lesson, status, seen } = state
  const topic = TOPICS[lesson.topic]
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        aria-current={active ? 'true' : undefined}
        data-testid={`lesson-${lesson.n}`}
        className={cn(
          'flex w-full items-center gap-3 rounded-[18px] border-2 bg-surface p-3 text-left transition-all hover:bg-surface-2',
          active ? 'border-brand' : status === 'current' ? 'border-brand/40' : 'border-transparent shadow-sm',
        )}
      >
        <Ring value={status === 'done' ? 1 : seen} size={48} stroke={5} tone={status === 'done' ? 'leaf' : 'brand'}>
          {status === 'done' ? <Check className="size-5 text-leaf" aria-hidden /> : <span className="text-xl" aria-hidden>{lesson.emoji}</span>}
        </Ring>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-ink-3">
            {lesson.n}-dars · {topic.emoji} {topic.title}
          </p>
          <p className="line-clamp-2 font-extrabold leading-snug">{lesson.title}</p>
        </div>
        {status === 'current' && <span className="shrink-0 rounded-full bg-brand px-2.5 py-1 text-xs font-extrabold text-on-brand">Navbatdagi</span>}
        <ChevronRight className="size-5 shrink-0 text-ink-3" aria-hidden />
        <span className="sr-only">{status === 'done' ? 'Tugatilgan' : status === 'current' ? 'Navbatdagi dars' : seen > 0 ? 'Boshlangan' : 'Ochiq'}</span>
      </button>
    </li>
  )
}

function TopicGrid() {
  const d = useDerived()
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
      {TOPIC_IDS.map((id) => {
        const t = TOPICS[id]
        const m = topicMastery(d, id)
        const boss = d.bosses[id]
        return (
          <li key={id}>
            <Link to={`/learn/topic/${id}`} className="flex h-full flex-col items-center gap-2 rounded-[22px] border border-line bg-surface p-4 text-center shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
              <Ring value={m.value} size={72} stroke={7} tone={t.hue} label={`${t.title}: ${Math.round(m.value * 100)}% o‘zlashtirildi`}>
                <span className="text-3xl" aria-hidden>{t.emoji}</span>
              </Ring>
              <span className="font-extrabold leading-tight">{t.title}</span>
              <span className="text-sm text-ink-3">
                {m.learned}/{m.total} so‘z {boss?.passed && '· 👑'}
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
