import type { Word } from '../../content/types'
import { Ru } from '../../ui/Ru'

/** Karta orqasi: fe'l jufti va tuslanishi, otning noodatiy shakllari. */
export function WordGrammar({ w }: { w: Word }) {
  const rows: Array<[string, string]> = []
  if (w.pair) rows.push([w.aspect === 'pf' ? 'Davomli jufti' : 'Natijali jufti', w.pair])
  if (w.forms?.length === 3) rows.push([w.aspect === 'pf' ? 'Kelasi' : 'Hozirgi', `я ${w.forms[0]} · ты ${w.forms[1]} · они ${w.forms[2]}`])
  if (w.genitive) rows.push(['Чего? Кого?', w.genitive])
  if (w.plural) rows.push(['Ko‘plik', w.plural])
  if (w.indeclinable) rows.push(['Turlanmaydi', w.ru])
  if (!rows.length) return null
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-[14px] border border-line px-4 py-2.5 text-left text-[0.9375rem]">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-ink-3">{k}</dt>
          <dd className="font-bold"><Ru>{v}</Ru></dd>
        </div>
      ))}
    </dl>
  )
}
