import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Zap } from 'lucide-react'
import { useContent } from '../../stores/content'
import { useDerived } from '../../stores/derived'
import { Card, Pill } from '../../ui/Card'
import { cn } from '../../ui/cn'
import { Page, PageHeader } from '../../ui/Page'
import { ProgressBar } from '../../ui/Progress'
import { Segmented } from '../../ui/Switch'
import { RouteFallback } from '../../app/Splash'

type Filter = 'all' | 'new' | 'done'
const LEVEL = ['', 'Oson', 'O‘rtacha', 'Qiyinroq', 'Tez nutq']

export default function KinoPage() {
  const scenes = useContent((s) => s.scenes)
  const d = useDerived()
  const [filter, setFilter] = useState<Filter>('all')
  useEffect(() => {
    void useContent.getState().ensureScenes()
  }, [])
  const reducedTotal = useMemo(() => new Set(scenes?.flatMap((s) => s.reduced.map((r) => r.form.toLowerCase())) ?? []).size, [scenes])
  if (!scenes) return <RouteFallback />
  const done = scenes.filter((s) => d.scenes[s.id]).length
  const reducedSeen = new Set(scenes.filter((s) => d.scenes[s.id]).flatMap((s) => s.reduced.map((r) => r.form.toLowerCase()))).size
  const shown = scenes.filter((s) => (filter === 'all' ? true : filter === 'done' ? !!d.scenes[s.id] : !d.scenes[s.id]))
  const next = scenes.find((s) => !d.scenes[s.id])

  return (
    <Page>
      <PageHeader title="Kino" subtitle="Filmlardagi kabi tabiiy suhbatlar: tinglang, iboralarni o‘rganing va tez nutqni tushunishni mashq qiling." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="p-5">
          <p className="text-sm font-bold text-ink-3">Ko‘rilgan sahnalar</p>
          <p className="font-display text-3xl font-extrabold tabular">
            {done}
            <span className="text-lg text-ink-3">/{scenes.length}</span>
          </p>
          <ProgressBar className="mt-3" value={done / scenes.length} label="Sahnalar jarayoni" />
        </Card>
        <Card className="p-5">
          <p className="flex items-center gap-1.5 text-sm font-bold text-ink-3">
            <Zap className="size-4 text-sun" aria-hidden /> Tez nutq shakllari
          </p>
          <p className="font-display text-3xl font-extrabold tabular">
            {reducedSeen}
            <span className="text-lg text-ink-3">/{reducedTotal}</span>
          </p>
          <p className="mt-1 text-sm text-ink-2">gonna, wanna, gotta, lemme…</p>
        </Card>
        {next && (
          <Link to={`/kino/${next.id}`} className="flex items-center gap-4 rounded-[20px] bg-cta p-5 text-cta-ink shadow-md transition-transform hover:-translate-y-0.5 sm:col-span-2 lg:col-span-1">
            <span className="text-5xl" aria-hidden>{next.emoji}</span>
            <span className="min-w-0">
              <span className="block text-sm font-bold opacity-90">Navbatdagi sahna</span>
              <span className="block truncate font-display text-xl font-extrabold">{next.title}</span>
              <span className="block text-sm opacity-90">▶ Tomosha qilish</span>
            </span>
          </Link>
        )}
      </div>
      <div className="mb-4 max-w-md">
        <Segmented
          label="Filtr"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'Hammasi' },
            { value: 'new', label: 'Ko‘rilmagan' },
            { value: 'done', label: 'Ko‘rilgan' },
          ]}
        />
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {shown.map((s) => {
          const r = d.scenes[s.id]
          return (
            <li key={s.id}>
              <Link
                to={`/kino/${s.id}`}
                data-testid={`scene-${s.id}`}
                className={cn('flex h-full items-start gap-3 rounded-[20px] border bg-surface p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md', r ? 'border-leaf/30' : 'border-line')}
              >
                <span className="grid size-14 shrink-0 place-items-center rounded-[16px] bg-surface-2 text-3xl" aria-hidden>
                  {s.emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-extrabold leading-tight">{s.title}</span>
                  <span className="mt-0.5 block truncate text-sm text-ink-3">{s.place}</span>
                  <span className="mt-2 flex flex-wrap gap-1.5">
                    <Pill tone={s.level >= 3 ? 'plum' : 'sky'}>{LEVEL[s.level]}</Pill>
                    {r && (
                      <Pill tone="leaf">
                        <CheckCircle2 className="size-3.5" aria-hidden /> {r.best}/{r.total}
                      </Pill>
                    )}
                  </span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </Page>
  )
}
