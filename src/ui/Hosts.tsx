import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { CheckCircle2, Info, XCircle } from 'lucide-react'
import { useUi } from '../stores/ui'
import { useReducedMotion } from '../hooks/useMediaQuery'
import { Button } from './Button'
import { cn } from './cn'
import { Sheet } from './Sheet'

/** Toast xabarlar: telefonda pastda (tab bar ustida), desktopda o'ng pastda. */
export function Toaster() {
  const toasts = useUi((s) => s.toasts)
  const dismiss = useUi((s) => s.dismiss)
  return createPortal(
    <div
      aria-live="polite"
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[60] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:items-end sm:pr-6"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            'pointer-events-auto flex w-full max-w-sm animate-rise items-center gap-3 rounded-[16px] border px-4 py-3 shadow-lg',
            'border-line bg-surface text-ink',
          )}
        >
          <span className={cn('shrink-0 [&>svg]:size-5', t.tone === 'success' ? 'text-leaf' : t.tone === 'error' ? 'text-berry' : 'text-sky')} aria-hidden>
            {t.tone === 'success' ? <CheckCircle2 /> : t.tone === 'error' ? <XCircle /> : <Info />}
          </span>
          <p className="min-w-0 flex-1 text-[0.9375rem] font-semibold">{t.text}</p>
          {t.action && (
            <button
              type="button"
              className="min-h-11 shrink-0 rounded-[10px] px-3 text-sm font-extrabold text-brand-ink hover:bg-brand-soft"
              onClick={() => {
                t.action?.run()
                dismiss(t.id)
              }}
            >
              {t.action.label}
            </button>
          )}
        </div>
      ))}
    </div>,
    document.body,
  )
}

const COLORS = ['#166534', '#F28C28', '#FFFFFF', '#3FBF73', '#FFB15C', '#0B3B1E']

/** Yengil canvas konfetti — kutubxonasiz; harakat kamaytirilgan bo'lsa ko'rsatilmaydi. */
export function ConfettiHost() {
  const n = useUi((s) => s.confetti)
  const reduced = useReducedMotion()
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!n || reduced) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const w = window.innerWidth
    const h = window.innerHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.scale(dpr, dpr)
    const parts = Array.from({ length: 140 }, () => ({
      x: w / 2 + (Math.random() - 0.5) * w * 0.3,
      y: h * 0.35,
      vx: (Math.random() - 0.5) * 12,
      vy: -Math.random() * 13 - 4,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      s: 6 + Math.random() * 6,
      c: COLORS[Math.floor(Math.random() * COLORS.length)] as string,
    }))
    let raf = 0
    const start = performance.now()
    const tick = (t: number) => {
      const el = t - start
      ctx.clearRect(0, 0, w, h)
      for (const p of parts) {
        p.vy += 0.32
        p.vx *= 0.99
        p.x += p.vx
        p.y += p.vy
        p.r += p.vr
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.r)
        ctx.globalAlpha = Math.max(0, 1 - el / 2600)
        ctx.fillStyle = p.c
        ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2)
        ctx.restore()
      }
      if (el < 2600) raf = requestAnimationFrame(tick)
      else ctx.clearRect(0, 0, w, h)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [n, reduced])

  return createPortal(<canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-[70] h-full w-full" />, document.body)
}

/** Badge / daraja tabriklari — navbat bilan ko'rsatiladi. */
export function CelebrationHost() {
  const current = useUi((s) => s.celebrations[0])
  const shift = useUi((s) => s.shiftCelebration)
  return (
    <Sheet open={!!current} onClose={shift} title={current?.title ?? ''} footer={<Button block size="lg" onClick={shift}>Zo‘r!</Button>}>
      {current && (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <div className="grid size-24 animate-pop place-items-center rounded-full bg-sun-soft text-5xl" aria-hidden>
            {current.emoji}
          </div>
          <p className="max-w-xs text-ink-2">{current.text}</p>
        </div>
      )}
    </Sheet>
  )
}
