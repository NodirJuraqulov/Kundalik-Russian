import type { HTMLAttributes } from 'react'
import { cn } from './cn'

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-[20px] border border-line bg-surface shadow-sm', className)} {...rest} />
}

export function SectionTitle({ children, action, id }: { children: React.ReactNode; action?: React.ReactNode; id?: string }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <h2 id={id} className="text-[1.0625rem] font-bold sm:text-lg">
        {children}
      </h2>
      {action}
    </div>
  )
}

export function Pill({ children, tone = 'neutral', className }: { children: React.ReactNode; tone?: 'neutral' | 'brand' | 'leaf' | 'sun' | 'sky' | 'berry' | 'plum'; className?: string }) {
  const tones = {
    neutral: 'bg-surface-2 text-ink-2',
    brand: 'bg-brand-soft text-brand-ink',
    leaf: 'bg-leaf-soft text-leaf-ink',
    sun: 'bg-sun-soft text-sun-ink',
    sky: 'bg-sky-soft text-sky-ink',
    berry: 'bg-berry-soft text-berry-ink',
    plum: 'bg-plum-soft text-plum-ink',
  }
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.8125rem] font-bold leading-none', tones[tone], className)}>{children}</span>
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex min-w-6 items-center justify-center rounded-md border border-line-strong bg-surface px-1.5 py-0.5 font-sans text-xs font-bold text-ink-2 shadow-[0_1px_0_0_var(--line-strong)]">
      {children}
    </kbd>
  )
}
