import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { IconButton } from './Button'
import { cn } from './cn'

export function Page({ children, className, width = 'wide' }: { children: ReactNode; className?: string; width?: 'wide' | 'narrow' | 'reading' }) {
  return (
    <div
      className={cn(
        'mx-auto w-full px-4 pb-10 pt-4 sm:px-8 sm:pt-8 lg:px-10',
        width === 'wide' && 'max-w-[1180px]',
        width === 'narrow' && 'max-w-[880px]',
        width === 'reading' && 'max-w-[760px]',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function PageHeader({ title, subtitle, actions, back, eyebrow }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; back?: string | boolean; eyebrow?: ReactNode }) {
  const navigate = useNavigate()
  return (
    <header className="mb-5 flex items-start gap-3 sm:mb-8">
      {back && (
        <IconButton label="Orqaga" tone="soft" className="mt-0.5 shrink-0" onClick={() => (typeof back === 'string' ? navigate(back) : navigate(-1))}>
          <ArrowLeft />
        </IconButton>
      )}
      <div className="min-w-0 flex-1">
        {eyebrow && <p className="mb-1 text-sm font-bold text-ink-3">{eyebrow}</p>}
        <h1 className="text-[1.75rem] font-extrabold leading-tight sm:text-[2.125rem] lg:text-[2.375rem]">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-ink-2 sm:text-[1.0625rem]">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  )
}

export function EmptyState({ emoji, title, text, action }: { emoji: string; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-[20px] border border-dashed border-line-strong bg-surface/60 px-6 py-10 text-center">
      <div className="mb-3 text-5xl" aria-hidden>
        {emoji}
      </div>
      <h3 className="text-lg font-bold">{title}</h3>
      <p className="mt-1 max-w-sm text-ink-2">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
