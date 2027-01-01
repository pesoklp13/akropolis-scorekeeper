import { useState } from 'react'
import { bereTotal } from '../domain/bere'
import { MAX_POINTS, type BereRound, type Entry } from '../domain/types'
import { useApp } from '../state/context'
import { Avatar } from './Avatar'
import { Members } from './Members'
import { t } from '../i18n'

/** Everyone's points for one round of any game, with totals that include it. */
export function PointsEntry({
  playerIds,
  otherRounds,
  round,
  number,
  part,
  onChange,
}: {
  playerIds: string[]
  otherRounds: BereRound[]
  round: BereRound
  number: number
  /** The part of the score being entered, instead of a round. */
  part?: string
  onChange: (playerId: string, points: Entry) => void
}) {
  const { playerById } = useApp()
  return (
    <section className="slab divide-y divide-line px-3" aria-label={part ? t('{part} points', { part }) : t('Round {number} points', { number })}>
      {playerIds.map((id) => {
        const player = playerById(id)
        return (
          <div key={id} className="flex items-center gap-2.5 py-2">
            <Avatar player={player} />
            <div className="min-w-0 flex-1 leading-tight">
              <div className="text-lg leading-snug font-semibold">
                {player.name}
                <Members id={id} />
              </div>
              <div className="text-ink-soft">{t('Total')}{' '}<output className="num text-xl text-ink" aria-label={t('{name} total', { name: player.name })}>
                  {bereTotal(id, [...otherRounds, round])}
                </output>
              </div>
            </div>
            <SignedField
              label={part ? t('{name} points for {part}', { name: player.name, part }) : t('{name} points in round {number}', { name: player.name, number })}
              value={round[id] ?? null}
              onChange={(points) => onChange(id, points)}
            />
          </div>
        )
      })}
    </section>
  )
}

/** Whole-number input with a button for the sign, because number keypads often have no minus. */
function SignedField({ label, value, onChange }: { label: string; value: Entry; onChange: (value: Entry) => void }) {
  // Remembers a minus that was chosen before any digits.
  const [minus, setMinus] = useState(false)
  const negative = value ? value < 0 : minus
  const toNumber = (digits: string, below: boolean): Entry => {
    if (digits === '') return null
    const points = Math.min(MAX_POINTS, Number(digits))
    return below && points > 0 ? -points : points
  }
  return (
    <div className="flex shrink-0">
      <button
        type="button"
        className={`h-12 w-9 rounded-l-md border border-r-0 border-field-line text-xl leading-none ${
          negative ? 'bg-action text-on-action' : 'bg-slab'
        }`}
        aria-label={t('{label}: below zero', { label })}
        aria-pressed={negative}
        onClick={() => {
          setMinus(!negative)
          if (value) onChange(-value)
        }}
      >
        −
      </button>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        enterKeyHint="next"
        aria-label={label}
        placeholder="0"
        value={value === null ? '' : Math.abs(value)}
        onFocus={(event) => event.target.select()}
        onChange={(event) => {
          // A minus from a full keyboard works too.
          const typedMinus = /[-−]/.test(event.target.value)
          const digits = event.target.value.replace(/\D/g, '')
          const below = typedMinus || negative
          setMinus(below && (typedMinus || digits !== ''))
          onChange(toNumber(digits, below))
        }}
        className="num h-12 w-18 min-w-0 rounded-r-md border border-field-line bg-field text-center text-2xl text-ink placeholder:text-ink-soft/50"
      />
    </div>
  )
}
