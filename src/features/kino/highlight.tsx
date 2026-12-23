import type { ReactNode } from 'react'
import { STRESS, stripStress } from '../../core/text'

/** Iborani urg'u belgisidan qat'i nazar topadigan regex bo'lagi. */
function stressless(p: string): string {
  return Array.from(stripStress(p))
    .map((c) => (c === ' ' ? '\\s+' : `${c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${STRESS}?`))
    .join('')
}

/** Gapdagi muhim iboralarni <mark> bilan ajratish (katta-kichik harf farqsiz). */
export function highlightPhrases(text: string, phrases: readonly string[]): ReactNode {
  const clean = phrases.map((p) => p.replace(/[.!?]+$/, '').trim()).filter(Boolean)
  if (!clean.length) return text
  const escaped = clean.sort((a, b) => b.length - a.length).map(stressless)
  const re = new RegExp(`(${escaped.join('|')})`, 'gi')
  const parts = text.split(re)
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="rounded-[6px] bg-sun-soft px-0.5 font-extrabold text-ink decoration-sun decoration-2 underline-offset-4 [box-decoration-break:clone] underline">
        {part}
      </mark>
    ) : (
      part
    ),
  )
}
