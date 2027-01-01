import { bereTotal } from '../domain/bere'
import { roundName } from '../domain/points'
import type { BereRound, Entry } from '../domain/types'
import { useApp } from '../state/context'
import { Avatar } from './Avatar'
import { NumberField } from './NumberField'
import { t } from '../i18n'

/** Everyone's points for one round, with totals that include it. */
export function RoundEntry({
  playerIds,
  otherRounds,
  round,
  number,
  limit,
  onChange,
}: {
  playerIds: string[]
  otherRounds: BereRound[]
  round: BereRound
  number: number
  limit: number
  onChange: (playerId: string, points: Entry) => void
}) {
  const { playerById } = useApp()
  const row = 'grid grid-cols-[2.25rem_minmax(0,1fr)_4.5rem_3rem] items-center gap-2 sm:gap-3'
  return (
    <section className="slab divide-y divide-line px-3" aria-label={t('Round {number} points', { number })}>
      <div className={`${row} py-1 text-sm text-ink-soft`} aria-hidden="true">
        <span className="col-start-3 text-center">{t('Points')}</span>
        <span className="text-right">{t('Total')}</span>
      </div>
      {playerIds.map((id) => {
        const player = playerById(id)
        const total = bereTotal(id, [...otherRounds, round])
        return (
          <div key={id} className={`${row} py-2`}>
            <Avatar player={player} />
            <div className="min-w-0">
              <div className="text-lg leading-snug font-semibold">{player.name}</div>
              <div className="mt-1 h-1.5 bg-line" aria-hidden="true">
                <div className="h-full bg-bere" style={{ width: `${Math.min(100, (total / limit) * 100)}%` }} />
              </div>
            </div>
            <NumberField
              label={t('{name} points in round {number}', { name: player.name, number })}
              value={round[id] ?? null}
              onChange={(points) => onChange(id, points)}
            />
            <output className="num text-right text-3xl leading-none" aria-label={t('{name} total', { name: player.name })}>
              {total}
            </output>
          </div>
        )
      })}
    </section>
  )
}

/** All rounds so far. With `onSelect`, a round's number is a button that opens it. */
export function RoundTable({
  title,
  playerIds,
  rounds,
  parts = null,
  selected,
  onSelect,
}: {
  title: string
  playerIds: string[]
  rounds: BereRound[]
  /** Names shown instead of the round numbers. */
  parts?: string[] | null
  selected?: number
  onSelect?: (index: number) => void
}) {
  const { playerById } = useApp()
  return (
    <section className="slab overflow-x-auto">
      <table className="w-full border-collapse text-right">
        <caption className="px-3 pt-2 text-left font-display text-xl font-bold">{title}</caption>
        <thead>
          <tr className="align-bottom text-sm">
            <th scope="col" className="sticky left-0 bg-slab px-3 py-1 text-left font-normal whitespace-nowrap text-ink-soft">
              {parts ? t('Part') : t('Round')}
            </th>
            {playerIds.map((id) => (
              <th key={id} scope="col" className="max-w-24 min-w-14 py-1 pr-3 pl-1 font-semibold">
                {playerById(id).name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rounds.map((round, index) => (
            <tr key={index} className={`border-t border-line ${selected === index ? 'bg-marble' : ''}`}>
              <th
                scope="row"
                className={`sticky left-0 text-left leading-snug font-semibold ${parts ? 'max-w-32 min-w-28 [overflow-wrap:anywhere]' : ''} ${selected === index ? 'bg-marble' : 'bg-slab'}`}
              >
                {onSelect ? (
                  <button
                    className="min-h-11 w-full px-3 text-left underline underline-offset-4"
                    aria-label={parts ? t('Edit {name}', { name: roundName(parts, index) }) : t('Edit round {n}', { n: index + 1 })}
                    aria-current={selected === index ? 'true' : undefined}
                    onClick={() => onSelect(index)}
                  >
                    {parts ? roundName(parts, index) : index + 1}
                  </button>
                ) : (
                  <span className="block px-3 py-2">{parts ? roundName(parts, index) : index + 1}</span>
                )}
              </th>
              {playerIds.map((id) => (
                <td key={id} className="num pr-3 pl-1 text-xl">
                  {round[id] ?? 0}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
