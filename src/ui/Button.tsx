import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cn } from './cn'
import { buttonClass, type Size, type Variant } from './buttonStyles'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  block?: boolean
  icon?: ReactNode
  trailing?: ReactNode
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', block, icon, trailing, className, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={buttonClass(variant, size, block, className)}
      {...rest}
    >
      {icon && <span className="shrink-0 [&>svg]:size-5" aria-hidden>{icon}</span>}
      {children}
      {trailing && <span className="shrink-0 [&>svg]:size-5" aria-hidden>{trailing}</span>}
    </button>
  )
})

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  tone?: 'plain' | 'soft' | 'brand'
  size?: 'md' | 'lg'
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, tone = 'plain', size = 'md', className, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full transition-colors duration-150 disabled:opacity-40',
        size === 'lg' ? 'size-14 [&>svg]:size-7' : 'size-11 [&>svg]:size-5',
        tone === 'plain' && 'text-ink-2 hover:bg-surface-2 hover:text-ink',
        tone === 'soft' && 'bg-surface-2 text-ink hover:bg-surface-3',
        tone === 'brand' && 'bg-brand-soft text-brand-ink hover:brightness-95 dark:hover:brightness-110',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
})
