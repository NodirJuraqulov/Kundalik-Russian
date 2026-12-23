import { NavLink } from 'react-router-dom'
import { cn } from '../../ui/cn'

const LINKS = [
  { to: '/patterns', label: 'Andozalar', end: false },
  { to: '/studio', label: 'Studiya', end: true },
  { to: '/notebook', label: 'Mening gaplarim', end: true },
]

/** "Gaplar" bo'limi ichidagi navigatsiya. */
export function GaplarNav() {
  return (
    <nav aria-label="Gaplar bo‘limi" className="mb-6 grid grid-cols-3 gap-1 rounded-[16px] bg-surface-2 p-1 sm:inline-grid sm:min-w-[30rem]">
      {LINKS.map((l) => (
        <NavLink
          key={l.to}
          to={l.to}
          end={l.end}
          className={({ isActive }) =>
            cn('flex min-h-11 items-center justify-center rounded-[12px] px-2 text-center text-sm font-bold transition-colors sm:text-[0.9375rem]', isActive ? 'bg-white text-[#0c3a22] shadow-sm' : 'text-ink-3 hover:text-ink')
          }
        >
          {l.label}
        </NavLink>
      ))}
    </nav>
  )
}
