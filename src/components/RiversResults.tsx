import { plural, pointsWon } from '../domain/format'
import { inputOf, scoreRivers } from '../domain/rivers'
import { winnersOf } from '../domain/scoring'
import type { RiversGame } from '../domain/types'
import { useApp } from '../state/context'
import { Avatar } from './Avatar'
import { Ranking, Winner } from './Results'
import { VillagerSummary } from './RiversTiles'
import { t } from '../i18n'

export function RiversResults({ playerIds, tribes, goals, results }: Pick<RiversGame, 'playerIds' | 'tribes' | 'goals' | 'results'>) {
  const { playerById } = useApp()
  const winners = winnersOf(results)
  const state = { playerIds, tribes, goals }
  const scores = playerIds.map((id) => scoreRivers(id, state))
  const head = 'sticky left-0 bg-slab p-2 pl-3 text-left whitespace-nowrap'
  return (
    <div className="space-y-4">
      <Winner winnerIds={winners} detail={`${pointsWon(results[0].total, winners.length)}.`} />
      <Ranking results={results} />
      <section className="slab overflow-x-auto">
        <table className="w-full border-collapse text-right">
          <caption className="p-3 pb-1 text-left font-display text-xl font-bold">{t('Score breakdown')}</caption>
          <thead>
            <tr className="border-b border-line align-bottom text-sm">
              <td className={head} />
              {playerIds.map((id) => (
                <th key={id} scope="col" className="max-w-24 p-2 font-semibold">
                  {playerById(id).name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(
              [
                [t('Pearls'), 'pearls'],
                [t('Villager rewards'), 'rewards'],
                [t('Goal cards'), 'goals'],
              ] as const
            ).map(([name, part]) => (
              <tr key={part} className="border-b border-line">
                <th scope="row" className={`${head} font-normal`}>
                  {name}
                </th>
                {scores.map((score, index) => (
                  <td key={index} className="num p-2 text-xl">
                    {score[part]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className={head}>{t('Total')}</th>
              {scores.map(({ total }, index) => (
                <td key={index} className="num p-2 text-2xl">
                  {total}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </section>
      <section className="space-y-2">
        <h2>{t('Villagers')}</h2>
        <div className="grid items-start gap-2 sm:grid-cols-2">
          {playerIds.map((id, index) => (
            <details key={id} className="slab">
              <summary className="flex min-h-12 items-center gap-2.5 p-3">
                <Avatar player={playerById(id)} className="size-7 text-base" />
                <span className="min-w-0 flex-1 font-semibold">{playerById(id).name}</span>
                <span className="text-sm text-ink-soft">{plural(inputOf(tribes, id).villagers.length, 'villager')}</span>
              </summary>
              <ol className="divide-y divide-line border-t border-line">
                {inputOf(tribes, id).villagers.map((villager, v) => (
                  <li key={v} className="p-3">
                    <VillagerSummary villager={villager} playerId={id} state={state} score={scores[index].villagers[v]} />
                  </li>
                ))}
              </ol>
            </details>
          ))}
        </div>
      </section>
    </div>
  )
}
