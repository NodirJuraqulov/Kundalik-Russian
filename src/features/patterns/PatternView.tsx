import { CircleAlert, MessageCircleQuestion } from 'lucide-react'
import type { Pattern } from '../../content/types'
import { AudioButton } from '../../ui/AudioButton'
import { Pill } from '../../ui/Card'
import { Ru } from '../../ui/Ru'

/** Andozani o'qish uchun to'liq ko'rinish: formula, tushuntirish, misollar, xatolar. */
export function PatternView({ pattern, compact = false, showPrompts = true }: { pattern: Pattern; compact?: boolean; showPrompts?: boolean }) {
  const examples = compact ? pattern.examples.slice(0, 4) : pattern.examples
  return (
    <div className="space-y-6">
      <div className="rounded-[20px] bg-gradient-to-br from-brand-soft to-sun-soft p-5 sm:p-6">
        <p className="mb-1 text-xs font-extrabold uppercase tracking-[0.08em] text-brand-ink">Formula</p>
        <p className="font-display text-2xl font-extrabold leading-snug sm:text-[1.75rem]" lang="ru"><Ru>{pattern.formula}</Ru></p>
        <p className="mt-3 text-[1.0625rem] leading-relaxed text-ink">{pattern.explanation}</p>
      </div>

      <section aria-label="Misollar">
        <h3 className="mb-3 text-lg font-bold">Misollar</h3>
        <ul className="divide-y divide-line overflow-hidden rounded-[20px] border border-line bg-surface">
          {examples.map((e) => (
            <li key={e.ru} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-bold" lang="ru"><Ru>{e.ru}</Ru></p>
                <p className="text-[0.9375rem] text-ink-2">{e.uz}</p>
              </div>
              <AudioButton text={e.ru} size="sm" />
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Ko‘p uchraydigan xatolar">
        <h3 className="mb-3 flex items-center gap-2 text-lg font-bold">
          <CircleAlert className="size-5 text-berry" aria-hidden /> O‘zbeklar ko‘p qiladigan xatolar
        </h3>
        <ul className="grid gap-3 lg:grid-cols-3">
          {pattern.mistakes.map((m) => (
            <li key={m.wrong} className="rounded-[18px] border border-line bg-surface p-4">
              <p className="font-semibold text-berry-ink line-through decoration-2" lang="ru"><Ru>{m.wrong}</Ru></p>
              <p className="mt-1 font-extrabold text-leaf-ink" lang="ru">
                ✓ {m.right}
              </p>
              <p className="mt-2 text-sm text-ink-2">{m.why}</p>
            </li>
          ))}
        </ul>
      </section>

      {showPrompts && (
        <section aria-label="O‘zingiz ayting">
          <h3 className="mb-3 flex items-center gap-2 text-lg font-bold">
            <MessageCircleQuestion className="size-5 text-plum" aria-hidden /> O‘zingiz haqingizda ayting
          </h3>
          <div className="flex flex-wrap gap-2">
            {pattern.prompts.map((p) => (
              <Pill key={p} tone="plum" className="py-2 text-[0.9375rem]">
                {p}
              </Pill>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
