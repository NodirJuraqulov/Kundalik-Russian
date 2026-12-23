import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronRight, PenLine, Search } from 'lucide-react'
import type { Pattern } from '../../content/types'
import { cardStage } from '../../core/srs'
import { normalize } from '../../core/text'
import { useIsTabletUp } from '../../hooks/useMediaQuery'
import { useContent } from '../../stores/content'
import { useDerived } from '../../stores/derived'
import { LinkButton } from '../../ui/LinkButton'
import { Card } from '../../ui/Card'
import { cn } from '../../ui/cn'
import { EmptyState, Page, PageHeader } from '../../ui/Page'
import { RouteFallback } from '../../app/Splash'
import { GaplarNav } from './GaplarNav'
import { PatternView } from './PatternView'
import { Ru } from '../../ui/Ru'

const LEVEL_TITLES = ['', 'Birinchi qadamlar', 'Kundalik gaplar', 'Erkin suhbat', 'Ona tilidagidek']

export default function PatternsPage() {
  const patterns = useContent((s) => s.patterns)
  const { id } = useParams()
  const wide = useIsTabletUp()
  useEffect(() => {
    void useContent.getState().ensurePatterns()
  }, [])
  if (!patterns) return <RouteFallback />
  const selected = id ? patterns.find((p) => p.id === id) : undefined
  // Telefonda: tanlangan andoza alohida sahifa sifatida
  if (!wide && selected) return <PatternDetailPage pattern={selected} />
  return <PatternsList patterns={patterns} selected={selected ?? (wide ? patterns[0] : undefined)} wide={wide} />
}

function PatternsList({ patterns, selected, wide }: { patterns: Pattern[]; selected?: Pattern; wide: boolean }) {
  const d = useDerived()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const filtered = useMemo(() => {
    const n = normalize(q)
    if (!n) return patterns
    return patterns.filter((p) => normalize(`${p.title} ${p.formula} ${p.examples.map((e) => e.ru).join(' ')}`).includes(n))
  }, [patterns, q])
  const levels = [1, 2, 3, 4].map((lv) => ({ lv, items: filtered.filter((p) => p.level === lv) })).filter((g) => g.items.length)
  const practiced = patterns.filter((p) => d.cards[`p:${p.id}`]).length

  return (
    <Page>
      <PageHeader title="Gaplar" subtitle={`${patterns.length} ta tayyor gap andozasi — ${practiced} tasini mashq qildingiz. Har biri bilan o‘zingiz haqingizda gap tuzing.`} />
      <GaplarNav />
      <div className="grid gap-6 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-8">
        <div className="min-w-0">
          <label className="relative mb-4 block">
            <span className="sr-only">Andoza qidirish</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-3" aria-hidden />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Qidirish: “want”, “can you”…"
              className="min-h-12 w-full rounded-[14px] border-2 border-line bg-surface pl-12 pr-4 font-semibold outline-none focus:border-sky"
            />
          </label>
          {levels.length === 0 && <EmptyState emoji="🔍" title="Topilmadi" text="Boshqa so‘z bilan qidirib ko‘ring." />}
          {levels.map((g) => (
            <section key={g.lv} className="mb-6">
              <h2 className="mb-2 text-sm font-extrabold uppercase tracking-[0.08em] text-ink-3">{LEVEL_TITLES[g.lv]}</h2>
              <ul className="space-y-2">
                {g.items.map((p) => {
                  const st = cardStage(d.cards[`p:${p.id}`])
                  const active = wide && selected?.id === p.id
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => navigate(`/patterns/${p.id}`, { replace: wide })}
                        aria-current={active ? 'true' : undefined}
                        className={cn('flex w-full items-center gap-3 rounded-[16px] border-2 bg-surface px-4 py-3 text-left transition-colors hover:bg-surface-2', active ? 'border-brand' : 'border-transparent shadow-sm')}
                      >
                        <span className={cn('grid size-9 shrink-0 place-items-center rounded-full text-sm font-extrabold tabular', st === 'new' ? 'bg-surface-2 text-ink-3' : 'bg-leaf-soft text-leaf-ink')}>
                          {st === 'new' ? p.order : '✓'}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-extrabold">{p.title}</span>
                          <span className="block truncate text-sm text-ink-2" lang="ru"><Ru>{p.formula}</Ru></span>
                        </span>
                        <ChevronRight className="size-5 shrink-0 text-ink-3" aria-hidden />
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>
        {wide && selected && (
          <aside className="hidden min-w-0 sm:block" aria-label="Andoza tafsilotlari">
            <Card className="sticky top-6 max-h-[calc(100dvh-3rem)] overflow-y-auto p-5 lg:p-7">
              <PatternHeader pattern={selected} />
              <PatternView pattern={selected} />
            </Card>
          </aside>
        )}
      </div>
    </Page>
  )
}

function PatternHeader({ pattern }: { pattern: Pattern }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm font-bold text-ink-3">{pattern.order}-andoza</p>
        <h2 className="font-display text-2xl font-extrabold leading-tight sm:text-[1.75rem]">{pattern.title}</h2>
      </div>
      <LinkButton to={`/studio?p=${pattern.id}`} size="sm" variant="soft" icon={<PenLine />}>
        Gap tuzish
      </LinkButton>
    </div>
  )
}

function PatternDetailPage({ pattern }: { pattern: Pattern }) {
  return (
    <Page width="reading">
      <PageHeader back="/patterns" eyebrow={`${pattern.order}-andoza`} title={pattern.title} />
      <PatternView pattern={pattern} />
      <div className="sticky bottom-[calc(5rem+env(safe-area-inset-bottom))] mt-6">
        <LinkButton to={`/studio?p=${pattern.id}`} block size="lg" icon={<PenLine />}>
          Studiyada gap tuzish
        </LinkButton>
      </div>
    </Page>
  )
}
