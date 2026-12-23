import { Snail, Volume2 } from 'lucide-react'
import { useRu } from '../hooks/useRu'
import { useSpeak, useVoiceStatus } from '../hooks/useSpeak'
import { stripStress } from '../core/text'
import { toast } from '../stores/ui'
import { cn } from './cn'

export const NO_VOICE_MESSAGE = 'Bu qurilmada ruscha ovoz topilmadi. iPhone: Sozlamalar → Maxsus imkoniyatlar → Jonli nutq → Ovozlar; Mac: Tizim sozlamalari → Maxsus imkoniyatlar → Nutq → Tizim ovozi; Android: Sozlamalar → Matnni ovozga aylantirish orqali rus ovozini yuklab oling.'

export function AudioButton({
  text,
  size = 'md',
  withSlow = false,
  label,
  className,
  alt,
}: {
  text: string
  size?: 'sm' | 'md' | 'lg'
  withSlow?: boolean
  label?: string
  className?: string
  alt?: boolean
}) {
  const { say, speakingText } = useSpeak()
  const status = useVoiceStatus()
  const spoken = stripStress(useRu()(text))
  const play = (slow: boolean) => {
    if (status === 'unsupported' || status === 'no-voice') {
      toast(NO_VOICE_MESSAGE, 'error')
      return
    }
    say(text, { slow, alt })
  }
  const active = speakingText === text
  const dims = size === 'lg' ? 'size-14 [&>svg]:size-7' : size === 'sm' ? 'size-11 [&>svg]:size-[1.15rem]' : 'size-12 [&>svg]:size-6'
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-1.5', className)}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          play(false)
        }}
        aria-label={label ?? `Tinglash: ${spoken}`}
        title="Tinglash (R)"
        className={cn('grid place-items-center rounded-full bg-sky-soft text-sky-ink transition-transform hover:brightness-95 active:scale-95 dark:hover:brightness-110', dims, active && 'ring-4 ring-sky/25')}
      >
        <Volume2 aria-hidden />
      </button>
      {withSlow && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            play(true)
          }}
          aria-label={`Sekin tinglash: ${spoken}`}
          title="Sekin (S)"
          className={cn('grid place-items-center rounded-full bg-surface-2 text-ink-2 transition-transform hover:bg-surface-3 active:scale-95', size === 'lg' ? 'size-12 [&>svg]:size-6' : 'size-11 [&>svg]:size-5')}
        >
          <Snail aria-hidden />
        </button>
      )}
    </span>
  )
}
