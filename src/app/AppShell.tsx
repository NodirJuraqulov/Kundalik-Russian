import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { BookOpen, Clapperboard, Flame, House, MessageSquareText, Snowflake, UserRound } from 'lucide-react'
import { useEffect, type ComponentType } from 'react'
import { useDerived } from '../stores/derived'
import { cn } from '../ui/cn'

interface NavItem {
  to: string
  label: string
  icon: ComponentType<{ className?: string; strokeWidth?: number }>
  match: (path: string) => boolean
}

const NAV: NavItem[] = [
  { to: '/', label: 'Bugun', icon: House, match: (p) => p === '/' },
  { to: '/learn', label: 'O‘rganish', icon: BookOpen, match: (p) => p.startsWith('/learn') },
  { to: '/patterns', label: 'Gaplar', icon: MessageSquareText, match: (p) => p.startsWith('/patterns') || p.startsWith('/studio') || p.startsWith('/notebook') },
  { to: '/kino', label: 'Kino', icon: Clapperboard, match: (p) => p.startsWith('/kino') },
  { to: '/me', label: 'Men', icon: UserRound, match: (p) => p.startsWith('/me') || p.startsWith('/settings') },
]

/**
 * Ilova qobig'i: to'q yashil ramka (body) + yuqori navigatsiya + oq kontent kanvasi.
 * Telefonda navigatsiya pastda (bosh barmoq zonasi), planshet va kompyuterda — yuqorida.
 */
export function AppShell() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])

  return (
    <div className="min-h-dvh-full bg-frame">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:rounded-lg focus:bg-surface focus:px-4 focus:py-3 focus:shadow-lg">
        Asosiy qismga o‘tish
      </a>
      <TopBar pathname={pathname} />
      <main
        id="main"
        className="min-h-[calc(100dvh-4rem)] pb-[calc(4.75rem+env(safe-area-inset-bottom))] sm:pb-6"
      >
        <Outlet />
      </main>
      <BottomBar pathname={pathname} />
    </div>
  )
}

function TopBar({ pathname }: { pathname: string }) {
  const d = useDerived()
  return (
    <header className="border-b border-white/10 pt-safe text-frame-ink">
      <div className="mx-auto flex h-16 w-full max-w-[1180px] items-center gap-3 px-4 sm:h-[4.75rem] sm:px-8 lg:px-10">
        <NavLink to="/" className="flex shrink-0 items-center gap-2.5 rounded-[14px]" aria-label="Kundalik Ingliz — bosh sahifa">
          <img src="/favicon.svg" alt="" width={40} height={40} className="rounded-[12px] ring-2 ring-white/15" />
          <span className="hidden font-display text-lg font-extrabold leading-none lg:inline">Kundalik Ingliz</span>
        </NavLink>

        <nav aria-label="Asosiy navigatsiya" className="mx-auto hidden sm:block">
          <ul className="flex items-center gap-1 rounded-[22px] bg-white/[0.08] p-1 lg:rounded-full">
            {NAV.map((item) => {
              const active = item.match(pathname)
              const Icon = item.icon
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-[18px] px-3 text-xs font-bold transition-colors md:px-4 lg:min-h-11 lg:flex-row lg:gap-2 lg:rounded-full lg:px-5 lg:text-[0.9375rem]',
                      active ? 'bg-cta text-cta-ink shadow-sm' : 'text-frame-ink-2 hover:bg-white/10 hover:text-frame-ink',
                    )}
                  >
                    <Icon className="size-5" strokeWidth={active ? 2.4 : 2} />
                    {item.label}
                  </NavLink>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2 sm:ml-0">
          <NavLink
            to="/me"
            className="flex min-h-11 items-center gap-1.5 rounded-full bg-white/10 px-3 font-extrabold tabular hover:bg-white/15"
            aria-label={`Streak: ${d.streak.current} kun${d.streak.freezes ? `, ${d.streak.freezes} ta muzlatish` : ''}`}
          >
            <Flame className={cn('size-5', d.streak.status === 'done-today' ? 'animate-flame text-sun' : 'text-frame-ink-2')} aria-hidden />
            {d.streak.current}
            {d.streak.freezes > 0 && (
              <span className="flex items-center gap-0.5 text-sm text-frame-ink-2">
                <Snowflake className="size-4" aria-hidden />
                {d.streak.freezes}
              </span>
            )}
          </NavLink>
          <NavLink
            to="/me"
            className="hidden min-h-11 items-center gap-2 rounded-full bg-white px-3.5 text-sm font-extrabold text-[#14532d] lg:flex"
            aria-label={`${d.level.level}-daraja, ${d.level.title}`}
          >
            ⭐ {d.level.level}-daraja
          </NavLink>
        </div>
      </div>
    </header>
  )
}

function BottomBar({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Asosiy navigatsiya" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/95 pb-safe backdrop-blur-md sm:hidden">
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {NAV.map((item) => {
          const active = item.match(pathname)
          const Icon = item.icon
          return (
            <li key={item.to}>
              <NavLink
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={cn('flex min-h-[3.75rem] flex-col items-center justify-center gap-0.5 text-[0.75rem] font-bold transition-colors', active ? 'text-brand-ink' : 'text-ink-3')}
              >
                <span className={cn('grid h-8 w-14 place-items-center rounded-full transition-colors', active && 'bg-brand-soft')}>
                  <Icon className="size-[1.35rem]" strokeWidth={active ? 2.4 : 2} />
                </span>
                {item.label}
              </NavLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
