import { useMemo, useRef, useState } from 'react'
import { Delete, Keyboard, LayoutGrid } from 'lucide-react'
import { createRng, hashString, shuffle } from '../../../core/rng'
import { sameSentence, tokenize } from '../../../core/text'
import { useHotkeys } from '../../../hooks/useHotkeys'
import { cue } from '../../../services/feedback'
import { Button } from '../../../ui/Button'
import { useCyrInputMode } from '../../../hooks/useCyrInputMode'
import { CyrillicKeyboard } from '../../../ui/CyrillicKeyboard'
import { Ru } from '../../../ui/Ru'
import { cn } from '../../../ui/cn'
import { ActionBar } from './parts'
import type { Submission } from './types'

const strip = (t: string) => t.replace(/^[«"]+|[.,!?;:»"…]+$/g, '')

/**
 * So'z chiplaridan gap yig'ish (word order / UZ→RU).
 * allowTyping — klaviatura bilan yozish rejimi ham bor.
 */
export function ChipBuilder({
  id,
  target,
  uz,
  extra,
  submit,
  locked,
  allowTyping = false,
  onCorrectSay,
}: {
  id: string
  target: string
  uz: string
  extra: string[]
  submit: (s: Submission) => void
  locked: boolean
  allowTyping?: boolean
  onCorrectSay?: boolean
}) {
  const chips = useMemo(() => {
    const toks = tokenize(target).map(strip)
    const all = [...toks, ...extra].map((text, i) => ({ key: `${i}-${text}`, text }))
    return shuffle(all, createRng(hashString(id)))
  }, [id, target, extra])
  const [picked, setPicked] = useState<string[]>([])
  const [typing, setTyping] = useState(false)
  const [typed, setTyped] = useState('')
  const [result, setResult] = useState<boolean | null>(null)
  const area = useRef<HTMLTextAreaElement>(null)
  const inputMode = useCyrInputMode()

  const sentence = typing ? typed : picked.map((k) => chips.find((c) => c.key === k)?.text ?? '').join(' ')
  const check = () => {
    if (locked || result !== null || !sentence.trim()) return
    const ok = sameSentence(sentence, target)
    setResult(ok)
    cue(ok ? 'correct' : 'wrong')
    submit({ correct: ok, canSay: ok && onCorrectSay ? target : undefined, feedback: { correct: ok, answer: target, uz, audio: target } })
  }
  useHotkeys({ Backspace: () => !typing && setPicked((p) => p.slice(0, -1)) }, !locked && !typing)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        check()
      }}
    >
      <div
        className={cn(
          'mb-5 flex min-h-[5.5rem] flex-wrap content-start items-start gap-2 rounded-[18px] border-2 border-dashed p-3 transition-colors',
          result === null && 'border-line-strong bg-surface/60',
          result === true && 'border-leaf bg-leaf-soft',
          result === false && 'animate-shake border-berry bg-berry-soft',
        )}
        aria-label="Sizning gapingiz"
        aria-live="polite"
      >
        {typing ? (
          <textarea
            ref={area}
            lang="ru"
            inputMode={inputMode}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                check()
              }
            }}
            disabled={locked}
            autoFocus
            rows={2}
            autoCapitalize="sentences"
            spellCheck={false}
            placeholder="Ruscha yozing…"
            aria-label="Ruscha tarjima"
            className="w-full resize-none bg-transparent text-xl font-bold outline-none placeholder:text-ink-3"
          />
        ) : picked.length === 0 ? (
          <span className="px-2 py-2 font-semibold text-ink-3">So‘zlarni tartib bilan bosing…</span>
        ) : (
          picked.map((k) => {
            const c = chips.find((x) => x.key === k)
            return (
              <button
                key={k}
                type="button"
                lang="ru"
                disabled={locked}
                onClick={() => setPicked((p) => p.filter((x) => x !== k))}
                className="min-h-11 animate-pop rounded-[12px] border-2 border-sky/50 bg-surface px-3 text-[1.0625rem] font-bold shadow-[0_2px_0_0_var(--line-strong)]"
              >
                <Ru>{c?.text}</Ru>
              </button>
            )
          })
        )}
      </div>
      {!typing && (
        <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="So‘z chiplari">
          {chips.map((c) => {
            const used = picked.includes(c.key)
            return (
              <button
                key={c.key}
                type="button"
                lang="ru"
                disabled={used || locked}
                onClick={() => {
                  cue('tap')
                  setPicked((p) => [...p, c.key])
                }}
                className={cn(
                  'min-h-12 rounded-[12px] border-2 px-3.5 text-[1.0625rem] font-bold transition-all',
                  used ? 'border-line bg-surface-2 text-transparent shadow-none' : 'border-line-strong bg-surface shadow-[0_2px_0_0_var(--line-strong)] hover:bg-surface-2 active:translate-y-[1px]',
                )}
              >
                <Ru>{c.text}</Ru>
              </button>
            )
          })}
        </div>
      )}
      <div className="mt-4 flex justify-center gap-2">
        {!typing && picked.length > 0 && (
          <button type="button" disabled={locked} onClick={() => setPicked((p) => p.slice(0, -1))} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-ink-2 hover:bg-surface-2">
            <Delete className="size-4" aria-hidden /> O‘chirish
          </button>
        )}
        {allowTyping && (
          <button type="button" disabled={locked} onClick={() => setTyping((t) => !t)} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-ink-2 hover:bg-surface-2">
            {typing ? <LayoutGrid className="size-4" aria-hidden /> : <Keyboard className="size-4" aria-hidden />}
            {typing ? 'Chiplar bilan' : 'Klaviatura bilan'}
          </button>
        )}
      </div>
      <ActionBar>
        {typing && !locked && (
          <div className="mb-3">
            <CyrillicKeyboard fieldRef={area} value={typed} onChange={setTyped} sentence />
          </div>
        )}
        <Button type="submit" block size="lg" disabled={locked || !sentence.trim()}>
          Tekshirish
        </Button>
      </ActionBar>
    </form>
  )
}
