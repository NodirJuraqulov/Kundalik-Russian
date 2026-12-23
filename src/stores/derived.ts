import { useEffect, useMemo, useState } from 'react'
import { derive, type Derived } from '../core/derive'
import { dayKey } from '../core/dates'
import { course } from './content'
import { useProgress } from './progress'

/** Kun almashganda (yarim tun) qayta hisoblash uchun. */
function useToday(): string {
  const [today, setToday] = useState(() => dayKey())
  useEffect(() => {
    const id = setInterval(() => {
      const d = dayKey()
      setToday((prev) => (prev === d ? prev : d))
    }, 60_000)
    const onVis = () => document.visibilityState === 'visible' && setToday(dayKey())
    document.addEventListener('visibilitychange', onVis)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])
  return today
}

export function useDerived(): Derived {
  const items = useProgress((s) => s.items)
  const rev = useProgress((s) => s.rev)
  const today = useToday()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => derive(items, course, today, Date.now()), [rev, today])
}
