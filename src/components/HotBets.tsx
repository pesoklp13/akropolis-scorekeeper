import { useState } from 'react'
import { BET_NAMES, betName, betsOf, betState, betSummary, hotMoney, isLastRace, isSideBet, setPick } from '../domain/hot'
import { MASCOTS, type HotBet, type HotBets as Bets, type HotMode, type HotRace } from '../domain/types'
import { useApp } from '../state/context'
import { Avatar } from './Avatar'
import { t } from '../i18n'

const SIDES = ['yes', 'no'] as const

/** Which bets one place takes. With tickets, any mix of tickets is allowed. */
function betChoices(mode: HotMode, slot: number): { label: string; bets: readonly HotBet[]; columns: string } {
  if (mode === 'tickets') return { label: t('Ticket {n}', { n: slot + 1 }), bets: [...MASCOTS, ...SIDES], columns: 'grid-cols-3' }
  return slot === 0
    ? { label: t('Mascot'), bets: MASCOTS, columns: 'grid-cols-4' }
    : { label: t('Side bet'), bets: SIDES, columns: 'grid-cols-2' }
}

/** Everyone's bets for one race. One player is open at a time, so many players still fit. */
export function HotBets({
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
  const last = isLastRace(index)
  const stillToBet = (current: HotRace) => playerIds.find((id) => betState(betsOf(current, id), last) !== 'full')
  const [open, setOpen] = useState(() => stillToBet(race) ?? null)

  const change = (id: string, bets: Bets) => {
    const next = { ...race, bets: { ...race.bets, [id]: bets } }
    onChange(next)
    // Moves on to the next player once these bets are complete.
    if (betState(bets, last) === 'full' && betState(betsOf(race, id), last) !== 'full') setOpen(stillToBet(next) ?? null)
  }

  return (
    <ul className="slab divide-y divide-line px-3" aria-label={t('Bets')}>
      {playerIds.map((id) => {
        const player = playerById(id)
        const bets = betsOf(race, id)
        const isOpen = open === id
        return (
          <li key={id} className="py-1">
            <button
              aria-expanded={isOpen}
              className="flex min-h-12 w-full items-center gap-2.5 text-left"
              onClick={() => setOpen(isOpen ? null : id)}
            >
              <Avatar player={player} className="size-8" />
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block font-semibold">{player.name}</span>
                <span className="block text-sm text-ink-soft">{betSummary(bets) || t('No bets yet')}</span>
              </span>
              <span className="num text-2xl">${hotMoney(mode, races.slice(0, index), id).total}</span>
            </button>
            {isOpen && (
              <div className="space-y-2 pt-1 pb-2.5">
                {bets.picks.map((pick, slot) => {
                  const choices = betChoices(mode, slot)
                  return (
                    <div key={slot} role="group" aria-label={`${player.name}: ${choices.label}`}>
                      <div className="text-sm text-ink-soft">{choices.label}</div>
                      <div className={`grid gap-1.5 ${choices.columns}`}>
                        {choices.bets.map((bet) => (
                          <Chip key={bet} on={pick === bet} onClick={() => change(id, setPick(bets, slot, bet))}>
                            {mode === 'tickets' && isSideBet(bet) ? t('Side: {bet}', { bet: BET_NAMES[bet] }) : BET_NAMES[bet]}
                          </Chip>
                        ))}
                      </div>
                    </div>
                  )
                })}
                {last && (
                  <div role="group" aria-label={t('{name}: Pays double', { name: player.name })}>
                    <div className="text-sm text-ink-soft">{t('Pays double in the last race')}</div>
                    <div className="grid auto-cols-fr grid-flow-col gap-1.5">
                      {bets.picks.map((pick, slot) => (
                        <Chip
                          key={slot}
                          disabled={pick === null}
                          on={bets.double === slot}
                          onClick={() => change(id, { ...bets, double: slot })}
                        >
                          {pick ? betName(pick) : betChoices(mode, slot).label}
                        </Chip>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export function Chip({
  on,
  className = 'min-h-11',
  ...props
}: { on: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-pressed={on}
      className={`rounded-md bg-slab px-0.5 text-sm font-semibold ${className} ${
        on ? 'border-2 border-ink' : 'border border-field-line'
      }`}
      {...props}
    />
  )
}
