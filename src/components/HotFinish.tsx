import {
  BET_NAMES,
  betName,
  betsOf,
  betSummary,
  hasResult,
  hotMoney,
  isSideBet,
  isWon,
  payout,
  PLACE_NAMES,
  placeOf,
  togglePlace,
} from '../domain/hot'
import { MASCOTS, type HotMode, type HotRace } from '../domain/types'
import { useApp } from '../state/context'
import { Avatar } from './Avatar'
import { Chip } from './HotBets'
import { NumberField } from './NumberField'
import { t } from '../i18n'

const formatChange = (amount: number) => (amount < 0 ? `−$${-amount}` : `+$${amount}`)

/** The result of one race, and what everyone's bets pay. */
export function HotFinish({
  playerIds,
  mode,
  races,
  index,
  onChange,
}: {
  playerIds: string[]
  mode: HotMode
  races: HotRace[]
  index: number
  onChange: (race: HotRace) => void
}) {
  const { playerById } = useApp()
  const race = races[index]
  const ready = hasResult(race)
  return (
    <>
      <section className="slab space-y-2 px-3 py-2.5" aria-label={t('Race result')}>
        <div className="grid grid-cols-4 gap-1.5">
          {MASCOTS.map((mascot) => {
            const place = placeOf(race.order, mascot)
            return (
              <Chip
                key={mascot}
                on={race.order.includes(mascot)}
                className="min-h-15"
                aria-label={`${BET_NAMES[mascot]}, ${place === null ? t('not placed') : PLACE_NAMES[place]}`}
                onClick={() => onChange({ ...race, order: togglePlace(race.order, mascot) })}
              >
                <span className="num block text-xl leading-tight">{place === null ? '–' : PLACE_NAMES[place]}</span>
                {BET_NAMES[mascot]}
              </Chip>
            )
          })}
        </div>
        <div className="grid grid-cols-[2fr_1fr_1fr] items-center gap-1.5" role="group" aria-label={t('Side bet came true?')}>
          <span className="font-semibold">{t('Side bet came true?')}</span>
          {(['yes', 'no'] as const).map((side) => (
            <Chip key={side} on={race.side === side} onClick={() => onChange({ ...race, side })}>
              {BET_NAMES[side]}
            </Chip>
          ))}
        </div>
      </section>
      <ul className="slab divide-y divide-line px-3" aria-label={t('Payouts')}>
        {playerIds.map((id) => {
          const player = playerById(id)
          const bets = betsOf(race, id)
          const { total, changes } = hotMoney(mode, races.slice(0, index + 1), id)
          return (
            <li key={id} className="py-2">
              <div className="flex items-center gap-2.5">
                <Avatar player={player} className="size-8" />
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block font-semibold">{player.name}</span>
                  <span className="block text-sm text-ink-soft">
                    {ready && mode === 'pots'
                      ? bets.picks
                          .flatMap((bet, slot) => (bet ? [`${betName(bet)} $${payout(mode, race, id, slot)}`] : []))
                          .join(', ') || t('No bets')
                      : betSummary(bets) || t('No bets')}
                  </span>
                </span>
                {ready && <span className="num text-xl text-hot">{formatChange(changes[index])}</span>}
                <output className="num min-w-11 text-right text-2xl" aria-label={t('{name} money', { name: player.name })}>
                  ${total}
                </output>
              </div>
              {ready && mode === 'tickets' && (
                <div className="grid grid-cols-2 gap-x-3 gap-y-2 pt-1.5">
                  {bets.picks.map((bet, slot) => {
                    if (!bet) return null
                    const won = isWon(race, bet)
                    const outcome = won ? t('pays $') : isSideBet(bet) ? t('loses $') : t('pays nothing')
                    return (
                      <div key={slot} className="flex items-center gap-1.5 text-sm">
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="block font-semibold">
                            {isSideBet(bet) ? t('Side: {bet}', { bet: BET_NAMES[bet] }) : BET_NAMES[bet]}
                            {bets.double === slot && ' ×2'}
                          </span>
                          {outcome}
                        </span>
                        {(won || isSideBet(bet)) && (
                          <span className="w-14 shrink-0">
                            <NumberField
                              label={t('{name} ticket {n} {outcome}', { name: player.name, n: slot + 1, outcome })}
                              value={bets.paid[slot]}
                              onChange={(amount) =>
                                onChange({
                                  ...race,
                                  bets: { ...race.bets, [id]: { ...bets, paid: bets.paid.with(slot, amount) } },
                                })
                              }
                            />
                          </span>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}
