import { weekDays, type DayKey } from '../core/dates'
import type { DayStats } from '../core/items'
import { cn } from './cn'

const LABELS = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya']
const FULL = ['dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba', 'yakshanba']

/** Haftalik XP grafigi (dushanbadan yakshanbagacha). Ma'lumot jadval sifatida ham o'qiladi. */
export function WeeklyChart({ days, today, goalXp = 40 }: { days: Record<DayKey, DayStats>; today: DayKey; goalXp?: number }) {
  const week = weekDays(today)
  const values = week.map((d) => days[d]?.xp ?? 0)
  const max = Math.max(goalXp, ...values)
  const total = values.reduce((a, b) => a + b, 0)
  return (
    <figure>
      <div className="flex h-32 items-end gap-2" aria-hidden>
        {week.map((d, i) => {
          const v = values[i] as number
          const h = v ? Math.max(8, Math.round((v / max) * 100)) : 4
          const isToday = d === today
          const future = d > today
          return (
            <div key={d} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
              <span className={cn('text-[0.6875rem] font-bold tabular', v ? 'text-ink-2' : 'text-transparent')}>{v}</span>
              <div
                className={cn('w-full max-w-9 rounded-t-[8px] rounded-b-[4px] transition-[height] duration-700', v ? (isToday ? 'bg-brand' : 'bg-white/65') : future ? 'bg-surface-2' : 'bg-surface-3')}
                style={{ height: `${h}%` }}
              />
              <span className={cn('text-xs font-bold', isToday ? 'text-brand-ink' : 'text-ink-3')}>{LABELS[i]}</span>
            </div>
          )
        })}
      </div>
      <figcaption className="mt-3 text-sm font-semibold text-ink-2">
        Bu hafta: <span className="tabular font-extrabold text-ink">{total} XP</span>
      </figcaption>
      <table className="sr-only">
        <caption>Haftalik XP</caption>
        <tbody>
          {week.map((d, i) => (
            <tr key={d}>
              <th scope="row">{FULL[i]}</th>
              <td>{values[i]} XP</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
