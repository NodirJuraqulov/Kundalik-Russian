import type { ReactNode } from 'react'
import { Check, X } from 'lucide-react'
import { useIsDesktop } from '../hooks/useMediaQuery'
import { useSettings } from '../stores/settings'
import { Kbd } from './Card'
import { cn } from './cn'
import { Ru } from './Ru'
import type { OptionState } from './optionState'

/** Javob varianti tugmasi (ko'p tanlovli savollar). Desktopda raqamli yorliq ko'rsatiladi. */
export function OptionButton({
  index,
  state,
  onClick,
  children,
  disabled,
  lang,
}: {
  index: number
  state: OptionState
  onClick: () => void
  children: ReactNode
  disabled?: boolean
  lang?: string
}) {
  const desktop = useIsDesktop()
  const showKeys = useSettings((s) => s.showShortcuts) && desktop
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      lang={lang}
      aria-pressed={state === 'selected'}
      className={cn(
        'group flex min-h-14 w-full items-center gap-3 rounded-[16px] border-2 px-4 py-3 text-left text-[1.0625rem] font-bold transition-[transform,background-color,border-color] duration-150',
        'active:scale-[0.99] disabled:cursor-default',
        state === 'idle' && 'border-line-strong bg-surface shadow-[0_2px_0_0_var(--line-strong)] hover:border-ink-3 hover:bg-surface-2',
        state === 'selected' && 'border-sky bg-sky-soft text-sky-ink',
        state === 'correct' && 'animate-pop border-leaf bg-leaf-soft text-leaf-ink',
        state === 'wrong' && 'animate-shake border-berry bg-berry-soft text-berry-ink',
        state === 'dim' && 'border-line bg-surface text-ink-3 opacity-70',
      )}
    >
      {showKeys && (
        <span className="hidden lg:inline-flex" aria-hidden>
          <Kbd>{index + 1}</Kbd>
        </span>
      )}
      <span className="min-w-0 flex-1">{lang === 'ru' && typeof children === 'string' ? <Ru>{children}</Ru> : children}</span>
      {state === 'correct' && <Check className="size-5 shrink-0" aria-label="To‘g‘ri" />}
      {state === 'wrong' && <X className="size-5 shrink-0" aria-label="Noto‘g‘ri" />}
    </button>
  )
}
