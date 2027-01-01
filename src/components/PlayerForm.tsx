import { useState, type FormEvent } from 'react'
import { nameProblem, nextColor, PLAYER_COLORS, PLAYER_SYMBOLS } from '../domain/players'
import { MAX_NAME_LENGTH, type Player } from '../domain/types'
import { useApp } from '../state/context'
import { Avatar } from './Avatar'
import { Dialog } from './Dialog'
import { t } from '../i18n'

export type PlayerDetails = Pick<Player, 'name' | 'color' | 'symbol'>

interface Props {
  player?: Player
  onSave: (details: PlayerDetails) => void
  onClose: () => void
  /** Adds a button that removes the player. */
  onRemove?: () => void
}

export function PlayerForm({ player, onSave, onClose, onRemove }: Props) {
  const { players } = useApp().data
  const [name, setName] = useState(player?.name ?? '')
  const [color, setColor] = useState(player?.color ?? nextColor(players))
  const [symbol, setSymbol] = useState(player?.symbol ?? null)
  const [error, setError] = useState<string | null>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const problem = nameProblem(name, players, player?.id)
    if (problem) setError(problem)
    else onSave({ name: name.trim(), color, symbol })
  }

  const ring = (selected: boolean) => (selected ? 'outline-3 outline-offset-2 outline-ink' : '')
  return (
    <Dialog title={player ? t('Edit player') : t('New player')} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <label className="block font-semibold" htmlFor="player-name">{t('Name')}</label>
        <div className="mt-1 flex items-center gap-3">
          <Avatar player={{ name, color, symbol }} className="size-12 text-2xl" />
          <input
            id="player-name"
            className="field"
            maxLength={MAX_NAME_LENGTH}
            autoComplete="off"
            autoFocus
            value={name}
            aria-invalid={error !== null}
            aria-describedby={error ? 'player-name-error' : undefined}
            onChange={(event) => {
              setName(event.target.value)
              setError(null)
            }}
          />
        </div>
        {error && (
          <p id="player-name-error" role="alert" className="mt-1 text-danger">
            {error}
          </p>
        )}
        <fieldset className="mt-4">
          <legend className="mb-2 font-semibold">{t('Color')}</legend>
          <div className="grid grid-cols-6 gap-2">
            {PLAYER_COLORS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-label={option.name}
                aria-pressed={option.value === color}
                className={`h-11 rounded-md ${ring(option.value === color)}`}
                style={{ backgroundColor: option.value }}
                onClick={() => setColor(option.value)}
              />
            ))}
          </div>
        </fieldset>
        <fieldset className="mt-4">
          <legend className="mb-2 font-semibold">{t('Symbol')}</legend>
          <div className="grid grid-cols-6 gap-2">
            {[null, ...PLAYER_SYMBOLS].map((option) => (
              <button
                key={option ?? 'initial'}
                type="button"
                aria-label={option ? t('Symbol {option}', { option }) : t('Use initial')}
                aria-pressed={option === symbol}
                className={`h-11 rounded-md border border-field-line font-display text-lg font-bold ${ring(option === symbol)}`}
                onClick={() => setSymbol(option)}
              >
                {option ?? 'Abc'}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row-reverse">
          <button className="btn btn-primary">{player ? t('Save player') : t('Add player')}</button>
          <button type="button" className="btn" onClick={onClose}>{t('Cancel')}</button>
        </div>
        {onRemove && (
          <button type="button" className="btn btn-danger mt-2 w-full" onClick={onRemove}>{t('Remove player')}</button>
        )}
      </form>
    </Dialog>
  )
}
