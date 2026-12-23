import type { ReactNode } from 'react'
import { cn } from '../../../ui/cn'

/** Mashq sarlavhasi: nima qilish kerakligi. */
export function Instruction({ children, icon }: { children: ReactNode; icon?: string }) {
  return (
    <p className="mb-4 flex items-center gap-2 text-[0.9375rem] font-bold uppercase tracking-[0.06em] text-ink-3 sm:mb-6">
      {icon && <span aria-hidden className="text-lg normal-case">{icon}</span>}
      {children}
    </p>
  )
}

/** Pastki harakat paneli — telefonda bosh barmoq zonasida. */
export function ActionBar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('sticky bottom-0 z-10 -mx-4 mt-6 border-t border-line bg-bg/95 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-0 sm:backdrop-blur-none', className)}>
      {children}
    </div>
  )
}


/** Inglizcha matn — to'g'ri talaffuz va ekran o'quvchilar uchun lang="en". */
export function En({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span lang="en" className={className}>
      {children}
    </span>
  )
}
