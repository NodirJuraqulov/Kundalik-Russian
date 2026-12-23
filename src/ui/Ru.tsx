import { useRu } from '../hooks/useRu'

/** Ruscha matn: to'g'ri talaffuz uchun lang="ru", urg'u va jins sozlamaga qarab. */
export function Ru({ children, className }: { children: string | undefined; className?: string }) {
  const ru = useRu()
  return (
    <span lang="ru" className={className}>
      {children === undefined ? null : ru(children)}
    </span>
  )
}
