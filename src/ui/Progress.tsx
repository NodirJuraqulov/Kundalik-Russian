import { cn } from './cn'

export function ProgressBar({ value, label, className, tone = 'brand' }: { value: number; label: string; className?: string; tone?: 'brand' | 'leaf' | 'sun' }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100)
  const fill = { brand: 'bg-brand', leaf: 'bg-leaf', sun: 'bg-sun' }[tone]
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className={cn('h-2.5 overflow-hidden rounded-full bg-surface-3', className)}>
      <div className={cn('h-full rounded-full transition-[width] duration-500 ease-out', fill)} style={{ width: `${pct}%` }} />
    </div>
  )
}

const ringTone = {
  brand: 'var(--brand)',
  leaf: 'var(--leaf)',
  sun: 'var(--sun)',
  sky: 'var(--sky)',
  berry: 'var(--berry)',
  plum: 'var(--plum)',
} as const

export function Ring({
  value,
  size = 56,
  stroke = 6,
  tone = 'leaf',
  children,
  label,
}: {
  value: number
  size?: number
  stroke?: number
  tone?: keyof typeof ringTone
  children?: React.ReactNode
  label?: string
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const v = Math.min(1, Math.max(0, value))
  return (
    <div className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }} role={label ? 'img' : undefined} aria-label={label}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={ringTone[tone]}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          style={{ transition: 'stroke-dashoffset 700ms cubic-bezier(.22,1,.36,1)' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}
