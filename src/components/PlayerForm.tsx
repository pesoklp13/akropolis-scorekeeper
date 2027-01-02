import { useState, type FormEvent } from 'react'
import { aboutPlayer, groupIdsOf, viewOf, type GroupView, FAVORITES } from '../domain/groups'
import { nameProblem, nextColor, PLAYER_COLORS, PLAYER_SYMBOLS, textOn } from '../domain/players'
import { MAX_NAME_LENGTH, type Player } from '../domain/types'
import { useApp } from '../state/context'
import { useRemovePlayer } from '../state/useRemovePlayer'
import { useSavePlayer } from '../state/useSavePlayer'
import { CardFace } from './CardFace'
import { Dialog } from './Dialog'
import { ColorField, FormButtons, ring } from './FormParts'
import { Icon } from './icons'
import { Tile } from './Tile'
import { t } from '../i18n'

interface Props {
  /** Without one, a player is added. */
  player?: Player
  /** The group that is open, which a new player joins. */
  view?: GroupView
  onSaved?: (id: string) => void
  onClose: () => void
  /** Adds a button that removes the player. */
  removable?: boolean
}

export function PlayerForm({ player, view, onSaved, onClose, removable = false }: Props) {
  const { data } = useApp()
  const { players, groups } = data
  const savePlayer = useSavePlayer()
  const removePlayer = useRemovePlayer()
  const [name, setName] = useState(player?.name ?? '')
  const [color, setColor] = useState(player?.color ?? nextColor(players))
  const [symbol, setSymbol] = useState(player?.symbol ?? null)
  const [favorite, setFavorite] = useState(player?.favorite ?? view?.id === FAVORITES)
  const [groupIds, setGroupIds] = useState(() =>
    player ? groupIdsOf(player.id, groups) : groups.filter((g) => g.id === view?.id).map((g) => g.id),
  )
  const [error, setError] = useState<string | null>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const problem = nameProblem(name, players, player?.id)
    if (problem) return setError(problem)
    const id = savePlayer(player?.id ?? null, { name: name.trim(), color, symbol, favorite }, groupIds)
    onClose()
    onSaved?.(id)
  }

  return (
    <Dialog title={player ? t('Edit player') : t('New player')} dismissible="button" onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <div className="flex items-center gap-3.5 rounded-2xl p-3" style={{ backgroundColor: color, color: textOn(color) }}>
          <CardFace
            name={name.trim() || t('New player')}
            about={player && aboutPlayer(data, player.id)}
            people={[{ name, color, symbol }]}
          />
        </div>
        <div>
          <label className="mb-1 block font-semibold" htmlFor="player-name">{t('Name')}</label>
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
          {error && (
            <p id="player-name-error" role="alert" className="mt-1 text-danger">
              {error}
            </p>
          )}
        </div>
        <button
          type="button"
          aria-pressed={favorite}
          className="flex min-h-13 w-full items-center gap-3 rounded-md bg-button px-3.5 text-left font-semibold"
          onClick={() => setFavorite(!favorite)}
        >
          <Icon name="star" filled={favorite} className={`size-6 ${favorite ? 'text-star' : 'text-ink-soft'}`} />
          {t('Favorite|player')}
        </button>
        {groups.length > 0 && (
          <fieldset>
            <legend className="mb-2 font-semibold">{t('Groups')}</legend>
            <ul className="grid grid-cols-2 gap-2">
              {groups.map((g) => {
                const on = groupIds.includes(g.id)
                return (
                  <li key={g.id}>
                    <Tile
                      name={g.name}
                      color={g.color}
                      people={viewOf(data, g.id).members}
                      on={on}
                      onClick={() => setGroupIds(on ? groupIds.filter((id) => id !== g.id) : [...groupIds, g.id])}
                    />
                  </li>
                )
              })}
            </ul>
          </fieldset>
        )}
        <ColorField colors={PLAYER_COLORS} value={color} onChange={setColor} />
        <fieldset>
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
        <FormButtons>
          {player && removable && (
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                onClose()
                void removePlayer(player)
              }}
            >
              {t('Remove player')}
            </button>
          )}
          <button className="btn btn-primary">{player ? t('Save player') : t('Add player')}</button>
        </FormButtons>
      </form>
    </Dialog>
  )
}
