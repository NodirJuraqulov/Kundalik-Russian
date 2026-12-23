import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { BookmarkPlus, CheckCircle2, CircleAlert, Mic, Shuffle } from 'lucide-react'
import type { Pattern, Word } from '../../content/types'
import { createRng, shuffle } from '../../core/rng'
import { capitalize, fillTemplate, previewTemplate, slotForm, slotLabel, slotMatches, usesPattern, wordCount } from '../../core/studio'
import { normalize } from '../../core/text'
import { XP } from '../../core/xp'
import { useRu } from '../../hooks/useRu'
import { useContent } from '../../stores/content'
import { useDerived } from '../../stores/derived'
import { addActivity, practicePattern, saveSentence } from '../../stores/progress'
import { toast } from '../../stores/ui'
import { cue } from '../../services/feedback'
import { AudioButton } from '../../ui/AudioButton'
import { Button } from '../../ui/Button'
import { Card } from '../../ui/Card'
import { useCyrInputMode } from '../../hooks/useCyrInputMode'
import { CyrillicKeyboard } from '../../ui/CyrillicKeyboard'
import { cn } from '../../ui/cn'
import { Page, PageHeader } from '../../ui/Page'
import { Sheet } from '../../ui/Sheet'
import { SpeakPanel } from '../../ui/SpeakPanel'
import { RouteFallback } from '../../app/Splash'
import { GaplarNav } from './GaplarNav'
import { Ru } from '../../ui/Ru'

/** "…" bo'yicha bo'laklash: foydalanuvchi to'ldiradigan joylar. */
function splitTemplate(t: string): string[] {
  return t.split('…')
}

function assemble(parts: string[], tails: string[]): string {
  let s = ''
  parts.forEach((p, i) => {
    s += p
    if (i < parts.length - 1) s += tails[i] ?? ''
  })
  return s
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,!?])/g, '$1')
    .replace(/([.!?])\1+/g, '$1')
    .trim()
}

export default function StudioPage() {
  const patterns = useContent((s) => s.patterns)
  useEffect(() => {
    const c = useContent.getState()
    void c.ensurePatterns()
    void c.ensureStages([1, 2])
  }, [])
  if (!patterns) return <RouteFallback />
  return <Studio patterns={patterns} />
}

function Studio({ patterns }: { patterns: Pattern[] }) {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const d = useDerived()
  const words = useContent((s) => s.words)
  const pattern = patterns.find((p) => p.id === params.get('p')) ?? patterns.find((p) => !d.cards[`p:${p.id}`]) ?? (patterns[0] as Pattern)
  const [templateIdx, setTemplateIdx] = useState(0)
  const [word, setWord] = useState<Word | null>(null)
  const [tails, setTails] = useState<string[]>([])
  const [uz, setUz] = useState('')
  const [wordQuery, setWordQuery] = useState('')
  const [speakOpen, setSpeakOpen] = useState(false)
  const [savedText, setSavedText] = useState<string | null>(null)
  /** Klaviatura qaysi bo'sh joyga yozadi. */
  const [tailIdx, setTailIdx] = useState(0)
  const tailRef = useRef<HTMLInputElement | null>(null)
  const inputMode = useCyrInputMode()
  const ru = useRu()
  const setTail = (i: number, v: string) => {
    setTails((prev) => {
      const next = [...prev]
      next[i] = v
      return next
    })
    setSavedText(null)
  }

  const templates = [pattern.studio.template, ...pattern.studio.alternatives]
  const template = templates[templateIdx % templates.length] as string
  const slot = pattern.studio.slot
  const hasSlot = slot !== 'none' && template.includes('{x')

  useEffect(() => {
    setTemplateIdx(0)
    setWord(null)
    setTails([])
    setTailIdx(0)
    setUz('')
    setSavedText(null)
  }, [pattern.id])

  const candidates = useMemo(() => {
    if (slot === 'none') return []
    const all = Object.values(words).filter((w) => slotMatches(pattern.studio, w) && !w.ru.includes('/'))
    const learned = new Set(d.learnedWordIds)
    const q = normalize(wordQuery)
    const list = all.filter((w) => !q || normalize(`${w.ru} ${w.uz}`).includes(q))
    return [...list.filter((w) => learned.has(w.id)), ...list.filter((w) => !learned.has(w.id))].slice(0, 40)
  }, [words, slot, pattern.studio, d.learnedWordIds, wordQuery])

  const filled = hasSlot ? (word ? fillTemplate(template, word) : previewTemplate(template)) : template
  const parts = splitTemplate(ru(filled))
  const sentence = capitalize(assemble(parts, tails))
  const ready = (!hasSlot || !!word) && wordCount(sentence) >= 3 && !sentence.includes('___')
  const ok = ready && usesPattern(sentence, pattern)

  const randomWord = () => {
    const pool = candidates.length ? candidates : []
    const pick = shuffle(pool, createRng(Date.now()))[0]
    if (pick) setWord(pick)
  }

  const save = () => {
    if (!ready) return
    saveSentence({ text: sentence, uz: uz.trim() || undefined, patternId: pattern.id })
    practicePattern(pattern.id, ok ? 3 : 2)
    addActivity({ xp: XP.ownSentence })
    cue('correct')
    setSavedText(sentence)
    toast('“Mening gaplarim”ga saqlandi.', 'success', { label: 'Ko‘rish', run: () => navigate('/notebook') })
  }

  return (
    <Page>
      <PageHeader title="Gap studiyasi" subtitle="Andoza tanlang, so‘z qo‘ying, oxirini o‘zingiz yozing — va o‘z gapingizni ovoz chiqarib ayting." />
      <GaplarNav />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-8">
        <div className="flex min-w-0 flex-col gap-5">
          <Card className="p-5">
            <label htmlFor="pattern-select" className="mb-2 block text-sm font-bold text-ink-3">
              1. Andoza
            </label>
            <select
              id="pattern-select"
              value={pattern.id}
              onChange={(e) => setParams({ p: e.target.value }, { replace: true })}
              className="min-h-12 w-full rounded-[14px] border-2 border-line bg-surface px-3 font-bold outline-none focus:border-sky"
            >
              {patterns.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.order}. {p.title}
                </option>
              ))}
            </select>
            <p className="mt-2 font-display text-lg font-extrabold text-brand-ink" lang="ru"><Ru>{pattern.formula}</Ru></p>
            <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Shablon">
              {templates.map((t, i) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={i === templateIdx % templates.length}
                  onClick={() => {
                    setTemplateIdx(i)
                    setTails([])
                  }}
                  lang="ru"
                  className={cn(
                    'min-h-11 rounded-full border-2 px-3 text-sm font-bold transition-colors',
                    i === templateIdx % templates.length ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line bg-surface text-ink-2 hover:bg-surface-2',
                  )}
                >
                  <Ru>{previewTemplate(t)}</Ru>
                </button>
              ))}
            </div>
          </Card>

          {hasSlot && (
            <Card className="p-5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-ink-3">2. So‘z tanlang ({slotLabel(pattern.studio, template)})</p>
                <Button size="sm" variant="ghost" icon={<Shuffle />} onClick={randomWord}>
                  Tasodifiy
                </Button>
              </div>
              <input
                type="search"
                value={wordQuery}
                onChange={(e) => setWordQuery(e.target.value)}
                placeholder="So‘z qidirish…"
                aria-label="So‘z qidirish"
                className="mb-3 min-h-11 w-full rounded-[12px] border-2 border-line bg-surface px-3 font-semibold outline-none focus:border-sky"
              />
              <div className="flex max-h-48 flex-wrap gap-2 overflow-y-auto" role="radiogroup" aria-label="So‘zlar">
                {candidates.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    role="radio"
                    aria-checked={word?.id === w.id}
                    onClick={() => setWord(w)}
                    className={cn(
                      'min-h-11 rounded-[12px] border-2 px-3 text-[0.9375rem] font-bold transition-colors',
                      word?.id === w.id ? 'border-sky bg-sky-soft text-sky-ink' : 'border-line bg-surface hover:bg-surface-2',
                    )}
                    title={w.uz}
                  >
                    <span lang="ru"><Ru>{slotForm(template, w)}</Ru></span> <span className="font-semibold text-ink-3">· {w.uz}</span>
                  </button>
                ))}
                {candidates.length === 0 && <p className="text-sm text-ink-3">So‘z topilmadi.</p>}
              </div>
            </Card>
          )}

          <Card className="p-5">
            <p className="mb-3 text-sm font-bold text-ink-3">{hasSlot ? '3' : '2'}. Gapni yakunlang</p>
            <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-2 text-xl font-extrabold leading-relaxed sm:text-2xl" lang="ru">
              {parts.map((p, i) => (
                <Fragment key={i}>
                  {p.trim() && <span>{i === 0 ? capitalize(p.trim()) : p.trim()}</span>}
                  {i < parts.length - 1 && (
                    <input
                      value={tails[i] ?? ''}
                      ref={(el) => {
                        if (i === tailIdx) tailRef.current = el
                      }}
                      onFocus={(e) => {
                        tailRef.current = e.currentTarget
                        setTailIdx(i)
                      }}
                      inputMode={inputMode}
                      onChange={(e) => setTail(i, e.target.value)}
                      aria-label={`${i + 1}-bo‘sh joy`}
                      placeholder="…"
                      autoCapitalize="none"
                      spellCheck={false}
                      className="min-h-11 min-w-[7rem] flex-1 border-b-[3px] border-dashed border-brand bg-transparent px-1 font-bold text-brand-ink outline-none placeholder:text-ink-3 focus:border-solid"
                    />
                  )}
                </Fragment>
              ))}
            </div>
            {parts.length > 1 && (
              <div className="mt-4">
                <CyrillicKeyboard fieldRef={tailRef} value={tails[tailIdx] ?? ''} onChange={(v) => setTail(tailIdx, v)} />
              </div>
            )}
            <label htmlFor="uz" className="mb-1 mt-5 block text-sm font-bold text-ink-3">
              O‘zbekcha ma’nosi (ixtiyoriy)
            </label>
            <input
              id="uz"
              value={uz}
              onChange={(e) => setUz(e.target.value)}
              placeholder="Masalan: Men bugun charchadim."
              className="min-h-12 w-full rounded-[12px] border-2 border-line bg-surface px-3 font-semibold outline-none focus:border-sky"
            />
          </Card>
        </div>

        <div className="min-w-0">
          <Card className="sticky top-6 flex flex-col gap-4 p-5 lg:p-6">
            <p className="text-sm font-bold text-ink-3">Sizning gapingiz</p>
            <div className="flex items-start gap-3">
              <p className={cn('min-w-0 flex-1 font-display text-2xl font-extrabold leading-snug', !ready && 'text-ink-3')} lang="ru" data-testid="studio-sentence"><Ru>{sentence || '…'}</Ru></p>
              {ready && <AudioButton text={sentence} withSlow />}
            </div>
            {ready && (
              <p className={cn('flex items-start gap-2 rounded-[14px] p-3 text-sm font-semibold', ok ? 'bg-leaf-soft text-leaf-ink' : 'bg-sun-soft text-sun-ink')}>
                {ok ? <CheckCircle2 className="size-5 shrink-0" aria-hidden /> : <CircleAlert className="size-5 shrink-0" aria-hidden />}
                {ok ? 'Andozaga mos — zo‘r gap!' : 'Andoza qismi o‘zgarib ketganga o‘xshaydi. Baribir saqlashingiz mumkin.'}
              </p>
            )}
            {!ready && <p className="text-sm text-ink-3">{hasSlot && !word ? 'So‘z tanlang va bo‘sh joyni to‘ldiring.' : 'Bo‘sh joyni to‘ldiring (kamida 3 so‘z).'}</p>}
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <Button variant="secondary" disabled={!ready} icon={<Mic />} onClick={() => setSpeakOpen(true)}>
                Ovoz chiqarib aytish
              </Button>
              <Button disabled={!ready || savedText === sentence} icon={<BookmarkPlus />} onClick={save} data-testid="studio-save">
                {savedText === sentence ? 'Saqlandi ✓' : 'Saqlash'}
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <Sheet open={speakOpen} onClose={() => setSpeakOpen(false)} title="Ovoz chiqarib ayting">
        <p className="mb-2 text-center font-display text-xl font-extrabold" lang="ru"><Ru>{sentence}</Ru></p>
        <SpeakPanel
          target={sentence}
          onDone={() => {
            addActivity({ spoken: 1, xp: XP.spoken })
            setSpeakOpen(false)
            toast('Barakalla! Gapingizni aytdingiz.', 'success')
          }}
        />
      </Sheet>
    </Page>
  )
}
