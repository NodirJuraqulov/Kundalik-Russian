import { useEffect, useMemo, useRef, useState } from 'react'
import { Mic, Pencil, Play, Search, Star, Trash2 } from 'lucide-react'
import type { Sentence } from '../../core/items'
import { normalize, stripStress } from '../../core/text'
import { XP } from '../../core/xp'
import { deleteAudio, getAudio, putAudio } from '../../data/db'
import { playBlob } from '../../services/recorder'
import { useContent } from '../../stores/content'
import { useDerived } from '../../stores/derived'
import { addActivity, deleteSentence, restoreSentence, updateSentence } from '../../stores/progress'
import { toast } from '../../stores/ui'
import { AudioButton } from '../../ui/AudioButton'
import { Button, IconButton } from '../../ui/Button'
import { LinkButton } from '../../ui/LinkButton'
import { useCyrInputMode } from '../../hooks/useCyrInputMode'
import { CyrillicKeyboard } from '../../ui/CyrillicKeyboard'
import { cn } from '../../ui/cn'
import { EmptyState, Page, PageHeader } from '../../ui/Page'
import { Sheet } from '../../ui/Sheet'
import { SpeakPanel } from '../../ui/SpeakPanel'
import { Segmented } from '../../ui/Switch'
import { GaplarNav } from './GaplarNav'
import { Ru } from '../../ui/Ru'

type Filter = 'all' | 'fav'

export default function NotebookPage() {
  const d = useDerived()
  const patterns = useContent((s) => s.patterns)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [editing, setEditing] = useState<Sentence | null>(null)
  const [practice, setPractice] = useState<Sentence | null>(null)

  useEffect(() => {
    void useContent.getState().ensurePatterns()
  }, [])

  const list = useMemo(() => {
    const n = normalize(q)
    return d.sentences.filter((s) => (filter === 'all' || s.favorite) && (!n || normalize(`${s.text} ${s.uz ?? ''}`).includes(n)))
  }, [d.sentences, q, filter])

  const remove = (s: Sentence) => {
    deleteSentence(s.id)
    toast('Gap o‘chirildi.', 'info', { label: 'Qaytarish', run: () => restoreSentence(s) })
    if (s.hasAudio) setTimeout(() => void deleteAudio(s.id), 9000)
  }
  const patternTitle = (id?: string) => (id ? patterns?.find((p) => p.id === id)?.title : undefined)

  return (
    <Page width="narrow">
      <PageHeader title="Mening gaplarim" subtitle="O‘zingiz tuzgan gaplar — eng yaxshi takrorlash materiali. Tinglang, ovoz chiqarib ayting, tahrirlang." />
      <GaplarNav />
      {d.sentences.length === 0 ? (
        <EmptyState
          emoji="📓"
          title="Hali gap yo‘q"
          text="Studiyada birinchi gapingizni tuzing — u shu yerda saqlanadi va siz uni istalgan vaqtda takrorlaysiz."
          action={<LinkButton to="/studio">Studiyaga o‘tish</LinkButton>}
        />
      ) : (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_16rem]">
            <label className="relative block">
              <span className="sr-only">Gaplardan qidirish</span>
              <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-3" aria-hidden />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Qidirish…"
                className="min-h-12 w-full rounded-[14px] border-2 border-line bg-surface pl-12 pr-4 font-semibold outline-none focus:border-sky"
              />
            </label>
            <Segmented
              label="Filtr"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: `Hammasi (${d.sentences.length})` },
                { value: 'fav', label: '★ Sevimli' },
              ]}
            />
          </div>
          {list.length === 0 && <EmptyState emoji="🔍" title="Topilmadi" text="Filtrni o‘zgartirib ko‘ring." />}
          <ul className="space-y-3" data-testid="notebook-list">
            {list.map((s) => (
              <li key={s.id} className="rounded-[20px] border border-line bg-surface p-4 shadow-sm">
                <div className="flex items-start gap-3">
                  <AudioButton text={s.text} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-lg font-extrabold leading-snug" lang="ru"><Ru>{s.text}</Ru></p>
                    {s.uz && <p className="text-ink-2">{s.uz}</p>}
                    <p className="mt-1 text-xs font-semibold text-ink-3">
                      {patternTitle(s.patternId) ?? 'Erkin gap'} · {new Date(s.createdAt).toLocaleDateString('uz-UZ')}
                    </p>
                  </div>
                  <IconButton label={s.favorite ? 'Sevimlidan olish' : 'Sevimliga qo‘shish'} onClick={() => updateSentence(s.id, { favorite: !s.favorite })}>
                    <Star className={cn(s.favorite && 'fill-sun text-sun')} />
                  </IconButton>
                </div>
                <div className="mt-3 flex flex-wrap gap-1 border-t border-line pt-2">
                  <Button size="sm" variant="ghost" icon={<Mic />} onClick={() => setPractice(s)}>
                    Aytish
                  </Button>
                  {s.hasAudio && (
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Play />}
                      onClick={() =>
                        void getAudio(s.id).then((b) => {
                          if (b) playBlob(b)
                          else toast('Ovoz yozuvi bu qurilmada topilmadi.', 'info')
                        })
                      }
                    >
                      Ovozim
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" icon={<Pencil />} onClick={() => setEditing(s)}>
                    Tahrirlash
                  </Button>
                  <Button size="sm" variant="ghost" icon={<Trash2 />} onClick={() => remove(s)} className="ml-auto text-berry-ink hover:bg-berry-soft">
                    O‘chirish
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <EditSheet sentence={editing} onClose={() => setEditing(null)} />
      <Sheet open={!!practice} onClose={() => setPractice(null)} title="Ovoz chiqarib ayting">
        {practice && (
          <>
            <p className="mb-1 text-center font-display text-xl font-extrabold" lang="ru"><Ru>{practice.text}</Ru></p>
            {practice.uz && <p className="text-center text-ink-2">{practice.uz}</p>}
            <SpeakPanel
              target={practice.text}
              onRecorded={(b) => {
                void putAudio(practice.id, b).then(() => updateSentence(practice.id, { hasAudio: true }))
              }}
              onDone={() => {
                addActivity({ spoken: 1, xp: XP.spoken })
                setPractice(null)
                toast('Zo‘r! Gapingizni aytdingiz.', 'success')
              }}
            />
          </>
        )}
      </Sheet>
    </Page>
  )
}

function EditSheet({ sentence, onClose }: { sentence: Sentence | null; onClose: () => void }) {
  const [text, setText] = useState('')
  const [uz, setUz] = useState('')
  const area = useRef<HTMLTextAreaElement>(null)
  const inputMode = useCyrInputMode()
  useEffect(() => {
    // Tahrirda urg'u belgilari xalaqit bermasin; matn o'zgarmasa, asl urg'ulari qoladi
    setText(stripStress(sentence?.text ?? ''))
    setUz(sentence?.uz ?? '')
  }, [sentence])
  const save = () => {
    if (!sentence || !text.trim()) return
    updateSentence(sentence.id, { text: text.trim() === stripStress(sentence.text) ? sentence.text : text.trim(), uz: uz.trim() || undefined })
    toast('Saqlandi.', 'success')
    onClose()
  }
  return (
    <Sheet
      open={!!sentence}
      onClose={onClose}
      title="Gapni tahrirlash"
      footer={
        <Button block size="lg" onClick={save} disabled={!text.trim()}>
          Saqlash
        </Button>
      }
    >
      <label htmlFor="edit-ru" className="mb-1 block text-sm font-bold text-ink-3">
        Ruscha
      </label>
      <textarea
        id="edit-ru"
        ref={area}
        inputMode={inputMode}
        lang="ru"
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="w-full resize-none rounded-[14px] border-2 border-line bg-surface p-3 text-lg font-bold outline-none focus:border-sky"
      />
      <div className="mt-3">
        <CyrillicKeyboard fieldRef={area} value={text} onChange={setText} sentence />
      </div>
      <label htmlFor="edit-uz" className="mb-1 mt-4 block text-sm font-bold text-ink-3">
        O‘zbekcha
      </label>
      <input
        id="edit-uz"
        value={uz}
        onChange={(e) => setUz(e.target.value)}
        className="min-h-12 w-full rounded-[14px] border-2 border-line bg-surface px-3 font-semibold outline-none focus:border-sky"
      />
    </Sheet>
  )
}
