import type { Player } from '../domain/types'
import { Avatar } from './Avatar'
import { t, type Key } from '../i18n'

export interface Sort<K extends string> {
  key: K
  descending: boolean
}

/** Players in rows. Tapping a heading sorts by that column. */
export function Leaderboard<K extends string>({
  columns,
  rows,
  sort,
  onSort,
  hrefOf,
}: {
  /** The first column holds the players. */
  columns: { key: K; label: Key }[]
  rows: { player: Player; cells: string[] }[]
  sort: Sort<K>
  onSort: (key: K) => void
  hrefOf: (player: Player) => string
}) {
  return (
    <div className="slab overflow-x-auto">
      <table className="w-full border-collapse text-right">
        <caption className="sr-only">{t('Leaderboard')}</caption>
        <thead>
          <tr className="border-b border-line">
            {columns.map(({ key, label }, index) => (
              <th
                key={key}
                scope="col"
                aria-sort={sort.key === key ? (sort.descending ? 'descending' : 'ascending') : 'none'}
                className={index === 0 ? 'sticky left-0 bg-slab text-left' : ''}
              >
                <button
                  className={`min-h-12 whitespace-nowrap ${index === 0 ? 'pl-3' : 'px-2'} ${sort.key === key ? 'font-bold' : 'font-normal text-ink-soft'}`}
                  onClick={() => onSort(key)}
                >
                  {t(label)}
                  <span aria-hidden="true">{sort.key === key ? (sort.descending ? ' ▾' : ' ▴') : ''}</span>
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ player, cells }) => (
            <tr key={player.id} className="border-b border-line last:border-0">
              <th scope="row" className="sticky left-0 bg-slab text-left font-semibold">
                <a href={hrefOf(player)} className="flex min-h-12 min-w-32 items-center gap-2 pr-1 pl-3">
                  <Avatar player={player} className="size-7 text-sm" />
                  <span className="underline underline-offset-4">{player.name}</span>
                </a>
              </th>
              {cells.map((cell, index) => (
                <td key={index} className="px-2 tabular-nums">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
