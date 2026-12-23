import { cn } from './cn'

export type Variant = 'primary' | 'secondary' | 'soft' | 'ghost' | 'success' | 'danger'
export type Size = 'md' | 'lg' | 'sm'

const variants: Record<Variant, string> = {
  primary:
    'bg-cta text-cta-ink shadow-[0_3px_0_0_var(--cta-edge)] hover:bg-cta-hover active:translate-y-[2px] active:shadow-[0_1px_0_0_var(--cta-edge)]',
  success:
    'bg-leaf text-white dark:text-[#0f1d15] shadow-[0_3px_0_0_var(--leaf-ink)] hover:brightness-105 active:translate-y-[2px] active:shadow-[0_1px_0_0_var(--leaf-ink)]',
  secondary:
    'bg-surface text-ink border-2 border-line-strong shadow-[0_3px_0_0_var(--line-strong)] hover:bg-surface-2 active:translate-y-[2px] active:shadow-[0_1px_0_0_var(--line-strong)]',
  soft: 'bg-brand-soft text-brand-ink hover:brightness-[0.97] dark:hover:brightness-110',
  ghost: 'bg-transparent text-ink-2 hover:bg-surface-2 hover:text-ink',
  danger: 'bg-berry text-white dark:text-[#2a0d13] hover:brightness-105',
}

const sizes: Record<Size, string> = {
  sm: 'min-h-11 px-3.5 text-[0.9375rem] rounded-[12px] gap-1.5',
  md: 'min-h-12 px-5 text-base rounded-[14px] gap-2',
  lg: 'min-h-14 px-6 text-[1.0625rem] rounded-[16px] gap-2.5',
}

export function buttonClass(variant: Variant = 'primary', size: Size = 'md', block = false, className?: string): string {
  return cn(
    'inline-flex select-none items-center justify-center font-extrabold tracking-[0.01em] transition-[transform,box-shadow,background-color,filter] duration-150 ease-out',
    'disabled:pointer-events-none disabled:opacity-45 disabled:shadow-none',
    variants[variant],
    sizes[size],
    block && 'w-full',
    className,
  )
}
