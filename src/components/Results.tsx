import { CATEGORIES } from '../domain/categories'
import { joinNames, plural } from '../domain/format'
import { winnersOf, wonOnStones } from '../domain/scoring'
import { CATEGORY_IDS, type CategoryId, type GameInputs, type PlayerResult, type ScoredGame } from '../domain/types'
import { useApp } from '../state/context'
import { Avatar } from './Avatar'
import { Icon } from './icons'
import { Members } from './Members'
import { t } from '../i18n'

interface Props {
  playerIds: string[]
  inputs: GameInputs
  results: PlayerResult[]
}

export function Results({ playerIds, inputs, results }: Props) {
  const { playerById } = useApp()
  const winners = winnersOf(results)
  const best = results[0]
  const shared = winners.length > 1
  let detail = plural(best.total, 'point')
  if (shared) detail += ` ${t('and {n:stone} each', { n: best.stones })}`
  else if (wonOnStones(results)) detail += `. ${t('The tie was broken by stones ({stones}).', { stones: best.stones })}`
  return (
    <div className="space-y-4">
      <Winner winnerIds={winners} detail={detail} />
      <Ranking results={results} />

      <section className="slab overflow-x-auto">
        <table className="w-full border-collapse text-right">
          <caption className="p-3 pb-1 text-left font-display text-xl font-bold">{t('Score breakdown')}</caption>
          <thead>
            <tr className="border-b border-line align-bottom text-sm">
              <th scope="col" className="p-2 pl-3 text-left font-normal text-ink-soft">{t('Stars × value')}</th>
              {playerIds.map((id) => (
                <th key={id} scope="col" className="max-w-24 p-2 font-semibold">
                  {playerById(id).name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CATEGORY_IDS.map((category) => (
              <tr key={category} className={`cat-${category} border-b border-line bg-(--cat)/12`}>
                <RowHead id={category} name={CATEGORIES[category].name} />
                {playerIds.map((id) => {
                  const input = inputs[id].categories[category]
                  return (
                    <td key={id} className="p-2">
                      <div className="num text-xl leading-none">{resultOf(results, id).categories[category]}</div>
                      <div className="whitespace-nowrap text-xs text-ink-soft">
                        {input.stars ?? 0} × {input.value ?? 0}
                      </div>
                    </td>
                  )
                })}
              </tr>
            ))}
            <tr className="cat-stones border-b border-line bg-(--cat)/12">
              <RowHead id="stones" name={t('Stones')} />
              {playerIds.map((id) => (
                <td key={id} className="num p-2 text-xl">
                  {resultOf(results, id).stones}
                </td>
              ))}
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="p-2 pl-3 text-left">{t('Total')}</th>
              {playerIds.map((id) => (
                <td key={id} className="num p-2 text-2xl">
                  {resultOf(results, id).total}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </section>
    </div>
  )
}

export function Winner({ winnerIds, detail }: { winnerIds: string[]; detail: string }) {
  const { playerById } = useApp()
  const names = joinNames(winnerIds.map((id) => playerById(id).name))
  return (
    <section className="slab flex items-center gap-3 p-4">
      <Icon name="results" className="size-12" />
      <div>
        <p className="text-2xl font-bold leading-tight" data-testid="winner">
          {winnerIds.length > 1 ? t('{names} share the win', { names }) : t('{names} wins', { names })}
        </p>
        {winnerIds.map((id) => (
          <Members key={id} id={id} />
        ))}
        <p className="text-ink-soft">{detail}</p>
      </div>
    </section>
  )
}

export function Ranking({ results }: { results: ScoredGame['results'] }) {
  const { playerById } = useApp()
  return (
    <ol className="slab divide-y divide-line" aria-label={t('Rankings')}>
      {results.map((r) => {
        const player = playerById(r.playerId)
        return (
          <li key={r.playerId} className="flex items-center gap-3 px-4 py-2">
            <span className="num w-6 text-2xl">{r.rank}</span>
            <Avatar player={player} />
            <span className="min-w-0 flex-1 text-lg leading-snug font-semibold">
              {player.name}
              <Members id={r.playerId} />
            </span>
            <span className="num text-3xl">{r.total}</span>
          </li>
        )
      })}
    </ol>
  )
}

const resultOf = (results: PlayerResult[], id: string) => results.find((r) => r.playerId === id)!

function RowHead({ id, name }: { id: CategoryId | 'stones'; name: string }) {
  return (
    <th scope="row" className="bg-(--cat) p-2 pl-3 text-left font-semibold text-(--on-cat)">
      <span className="flex items-center gap-2">
        <Icon name={id} className="size-5" />
        {name}
      </span>
    </th>
  )
}
