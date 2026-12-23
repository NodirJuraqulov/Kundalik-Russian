import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Clapperboard, MessageSquareText, Play } from 'lucide-react'
import type { Lesson } from '../../content/types'
import { STAGES, TOPICS } from '../../content/meta'
import { cardStage } from '../../core/srs'
import { useContent } from '../../stores/content'
import { useDerived } from '../../stores/derived'
import { AudioButton } from '../../ui/AudioButton'
import { Button } from '../../ui/Button'
import { Pill } from '../../ui/Card'
import { cn } from '../../ui/cn'
import { useStart } from '../session/useStart'
import { STAGE_DOT } from './courseState'
import { Ru } from '../../ui/Ru'

export function LessonDetail({ lesson }: { lesson: Lesson }) {
  const d = useDerived()
  const words = useContent((s) => s.words)
  const patterns = useContent((s) => s.patterns)
  const scenes = useContent((s) => s.scenes)
  const { start, busy } = useStart()
  const pattern = patterns?.find((p) => p.id === lesson.patternId)
  const scene = lesson.sceneId ? scenes?.find((s) => s.id === lesson.sceneId) : undefined
  const done = d.lessonsDone.has(lesson.n)
  const topic = TOPICS[lesson.topic]
  const stage = STAGES[lesson.stage - 1]

  useEffect(() => {
    const c = useContent.getState()
    void c.ensureStages([lesson.stage])
    void c.ensurePatterns()
    if (lesson.sceneId) void c.ensureScenes()
  }, [lesson.stage, lesson.sceneId])

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="grid size-16 shrink-0 place-items-center rounded-[20px] bg-sun-soft text-4xl" aria-hidden>
          {lesson.emoji}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-ink-3">
            {lesson.n}-dars · {stage?.emoji} {stage?.title}
          </p>
          <h2 className="font-display text-2xl font-extrabold leading-tight">{lesson.title}</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            <Pill tone={topic.hue}>
              {topic.emoji} {topic.title}
            </Pill>
            {done && (
              <Pill tone="leaf">
                <CheckCircle2 className="size-3.5" aria-hidden /> Tugatilgan
              </Pill>
            )}
          </div>
        </div>
      </div>

      <Button size="lg" block disabled={!!busy} icon={<Play />} onClick={() => void start('lesson', { lessonN: lesson.n })} data-testid="start-lesson">
        {done ? 'Darsni takrorlash' : 'Darsni boshlash'}
      </Button>

      {pattern && (
        <Link to={`/patterns/${pattern.id}`} className="flex items-center gap-3 rounded-[18px] border border-line bg-surface p-4 transition-colors hover:bg-surface-2">
          <MessageSquareText className="size-6 shrink-0 text-plum" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-ink-3">{lesson.patternReview ? 'Andozani takrorlash' : 'Gap andozasi'}</p>
            <p className="truncate font-extrabold">{pattern.title}</p>
            <p className="truncate text-sm text-ink-2" lang="ru"><Ru>{pattern.formula}</Ru></p>
          </div>
        </Link>
      )}
      {scene && (
        <Link to={`/kino/${scene.id}`} className="flex items-center gap-3 rounded-[18px] border border-line bg-surface p-4 transition-colors hover:bg-surface-2">
          <Clapperboard className="size-6 shrink-0 text-berry" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-ink-3">Kino sahnasi</p>
            <p className="truncate font-extrabold">
              {scene.emoji} {scene.title}
            </p>
          </div>
        </Link>
      )}

      <section>
        <h3 className="mb-2 text-lg font-bold">So‘zlar ({lesson.wordIds.length})</h3>
        <ul className="divide-y divide-line overflow-hidden rounded-[18px] border border-line bg-surface">
          {lesson.wordIds.map((id) => {
            const w = words[id]
            const st = cardStage(d.cards[`w:${id}`])
            return (
              <li key={id} className="flex min-h-14 items-center gap-3 px-4 py-2">
                <span className={cn('size-2.5 shrink-0 rounded-full', STAGE_DOT[st])} aria-hidden />
                {w ? (
                  <>
                    <span className="text-xl" aria-hidden>{w.emoji}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold" lang="ru"><Ru>{w.ru}</Ru></p>
                      <p className="truncate text-sm text-ink-2">{w.uz}</p>
                    </div>
                    <AudioButton text={w.ru} size="sm" />
                  </>
                ) : (
                  <span className="h-5 flex-1 animate-pulse rounded bg-surface-2" />
                )}
              </li>
            )
          })}
        </ul>
        <p className="mt-2 flex flex-wrap gap-3 text-xs font-semibold text-ink-3">
          <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-surface-3" /> yangi</span>
          <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-sun" /> o‘rganilmoqda</span>
          <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-sky" /> tanish</span>
          <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-leaf" /> mustahkam</span>
        </p>
      </section>
    </div>
  )
}
