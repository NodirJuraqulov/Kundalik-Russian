export function Splash() {
  return (
    <div className="grid min-h-dvh-full place-items-center bg-bg" aria-busy="true" aria-label="Yuklanmoqda">
      <div className="flex flex-col items-center gap-4">
        <img src="/favicon.svg" alt="" width={72} height={72} className="animate-pop rounded-[20px] shadow-md" />
        <p className="font-display text-lg font-bold text-ink-2">Kundalik Ingliz</p>
      </div>
    </div>
  )
}

export function RouteFallback() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-5 sm:p-8" aria-busy="true" aria-label="Yuklanmoqda">
      <div className="h-8 w-48 animate-pulse rounded-lg bg-surface-3" />
      <div className="h-40 animate-pulse rounded-[20px] bg-surface-2" />
      <div className="h-24 animate-pulse rounded-[20px] bg-surface-2" />
    </div>
  )
}
