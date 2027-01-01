import { pointsWon } from '../domain/format'
import { GROUP_NAMES, scoreGaudi, TRACK_NAMES, TRACKS, type Counted } from '../domain/gaudi'
import { winnersOf } from '../domain/scoring'
import type { GaudiGame } from '../domain/types'
import { useApp } from '../state/context'
import { Ranking, Winner } from './Results'
import { t } from '../i18n'

export function GaudiResults({
  playerIds,
  inputs,
  expert,
  results,
}: Pick<GaudiGame, 'playerIds' | 'inputs' | 'expert' | 'results'>) {
  const { playerById } = useApp()
  const winners = winnersOf(results)
  const [best] = results
  const byTrack = results.some((r) => r.rank > 1 && r.total === best.total)
  const scores = playerIds.map((id) => scoreGaudi(inputs[id], expert))
  const row = (name: string, cells: Counted[]) => (
    <tr key={name} className="border-b border-line">
      <th scope="row" className="sticky left-0 bg-slab p-2 pl-3 text-left font-normal whitespace-nowrap">
        {name}
      </th>
      {cells.map(({ value, weight }, index) => (
        <td key={index} className="p-2 whitespace-nowrap">
          {weight === 0 ? (
            <s className="num text-xl text-ink-soft">{value}</s>
          ) : (
            <>
              {weight > 1 && <span className="text-sm text-ink-soft">{weight} × </span>}
              <span className="num text-xl">{value}</span>
            </>
          )}
        </td>
      ))}
    </tr>
  )
  return (
    <div className="space-y-4">
      <Winner
        winnerIds={winners}
        detail={`${pointsWon(best.total, winners.length)}.${
          byTrack ? ` ${t('The tie was broken by the most advanced track ({furthest}).', { furthest: best.furthest })}` : ''
        }`}
      />
      <Ranking results={results} />
      <section className="slab overflow-x-auto">
        <table className="w-full border-collapse text-right">
          <caption className="p-3 pb-1 text-left font-display text-xl font-bold">{t('Score breakdown')}</caption>
          <thead>
            <tr className="border-b border-line align-bottom text-sm">
              <th scope="col" className="sticky left-0 bg-slab p-2 pl-3 text-left font-normal whitespace-nowrap text-ink-soft">
                {expert ? t('Expert rules') : t('Casual rules')}
              </th>
              {playerIds.map((id) => (
                <th key={id} scope="col" className="max-w-24 p-2 font-semibold">
                  {playerById(id).name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {TRACKS.map((track) => row(TRACK_NAMES[track], scores.map((s) => s.tracks[track])))}
            {GROUP_NAMES.map((name, index) => row(name, scores.map((s) => s.groups[index])))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="sticky left-0 bg-slab p-2 pl-3 text-left whitespace-nowrap">{t('Total')}</th>
              {scores.map(({ total }, index) => (
                <td key={index} className="num p-2 text-2xl">
                  {total}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </section>
      <p className="text-sm text-ink-soft">{t('Crossed out numbers don\'t count towards the total.')}</p>
    </div>
  )
}
