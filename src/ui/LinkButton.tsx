import type { ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { buttonClass, type Size, type Variant } from './buttonStyles'

/** Havola, tugma ko'rinishida (ichma-ich interaktiv elementlarsiz). */
export function LinkButton({ variant, size, block, icon, children, className, ...rest }: LinkProps & { variant?: Variant; size?: Size; block?: boolean; icon?: ReactNode }) {
  return (
    <Link className={buttonClass(variant, size, block, className)} {...rest}>
      {icon && <span className="shrink-0 [&>svg]:size-5" aria-hidden>{icon}</span>}
      {children}
    </Link>
  )
}
