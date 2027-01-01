import { hotMoney, START_MONEY } from '../domain/hot'
import { winnersOf } from '../domain/scoring'
import type { HotGame } from '../domain/types'
import { useApp } from '../state/context'
import { Avatar } from './Avatar'
import { Winner } from './Results'
import { t } from '../i18n'

export function HotResults({ mode, races, results }: Pick<HotGame, 'mode' | 'races' | 'results'>) {
  const { playerById } = useApp()
  const winners = winnersOf(results)
  const start = START_MONEY[mode]
  return (
    <div className="space-y-4">
      <Winner
        winnerIds={winners}
        detail={[
          winners.length > 1
            ? t('${total} each after three races.', { total: results[0].total })
            : t('${total} after three races.', { total: results[0].total }),
          start > 0 ? t('Everyone started with ${start}.', { start }) : '',
        ]
          .join(' ')
          .trim()}
      />
      <section className="slab overflow-x-auto">
        <table className="w-full border-collapse text-right">
          <caption className="sr-only">{t('Money won in each race')}</caption>
          <thead>
            <tr className="align-bottom text-sm text-ink-soft">
              <th scope="col" className="py-2 pr-1 pl-3 text-left font-normal">{t('Player')}</th>
              {races.map((_, index) => (
                <th key={index} scope="col" className="w-11 px-1 py-2 font-normal sm:w-24">{t('Race {n}', { n: index + 1 })}</th>
              ))}
              <th scope="col" className="w-15 py-2 pr-3 pl-1 text-ink">{t('Total')}</th>
            </tr>
          </thead>
          <tbody>
            {results.map(({ playerId, rank, total }) => {
              const player = playerById(playerId)
              return (
                <tr key={playerId} className="border-t border-line">
                  <th scope="row" className="py-2 pr-1 pl-3 text-left leading-tight font-semibold">
                    <span className="flex items-center gap-2">
                      <span className="num w-6 shrink-0 text-xl whitespace-nowrap">{rank}</span>
                      <span className="hidden shrink-0 min-[360px]:flex">
                        <Avatar player={player} className="size-7 text-sm" />
                      </span>
                      <span className="min-w-0">{player.name}</span>
                    </span>
                  </th>
                  {hotMoney(mode, races, playerId).changes.map((change, index) => (
                    <td key={index} className="px-1 tabular-nums">
                      {change < 0 ? `−${-change}` : change}
                    </td>
                  ))}
                  <td className="num pr-3 pl-1 text-xl">${total}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>
    </div>
  )
}
